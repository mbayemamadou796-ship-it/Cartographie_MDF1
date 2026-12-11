import * as XLSX from 'xlsx';
import { dataUrlToBlob } from './attachmentStorage';

export interface ParsedSheetPreview {
  name: string;
  rows: string[][];
  truncated: boolean;
}

export interface ParsedSlidePreview {
  index: number;
  lines: string[];
}

export interface ExtractedFilePreview {
  kind: 'image' | 'pdf' | 'excel' | 'word' | 'powerpoint' | 'text' | 'binary';
  blobUrl?: string;
  text?: string;
  sheets?: ParsedSheetPreview[];
  slides?: ParsedSlidePreview[];
  note?: string;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const parts = dataUrl.split(',');
  const b64 = parts[1] || '';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function decompressDeflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('DecompressionStream non disponible');
  }
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

/**
 * Minimal pure-browser ZIP reader for .docx and .pptx XML entries
 */
async function extractZipEntries(
  zipBytes: Uint8Array,
  filterFn: (name: string) => boolean
): Promise<Map<string, string>> {
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  const results = new Map<string, string>();
  const decoder = new TextDecoder('utf-8');

  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  for (let i = zipBytes.length - 22; i >= Math.max(0, zipBytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return results;

  const centralDirSize = view.getUint32(eocdOffset + 12, true);
  const centralDirOffset = view.getUint32(eocdOffset + 16, true);
  let pos = centralDirOffset;
  const endPos = Math.min(zipBytes.length, centralDirOffset + centralDirSize);

  while (pos + 46 <= endPos) {
    if (view.getUint32(pos, true) !== 0x02014b50) break;

    const method = view.getUint16(pos + 10, true);
    const compressedSize = view.getUint32(pos + 20, true);
    const fileNameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);

    const nameBytes = zipBytes.subarray(pos + 46, pos + 46 + fileNameLen);
    const entryName = decoder.decode(nameBytes);

    pos += 46 + fileNameLen + extraLen + commentLen;

    if (!filterFn(entryName)) continue;
    if (localHeaderOffset + 30 > zipBytes.length) continue;
    if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;

    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = Math.min(zipBytes.length, dataStart + compressedSize);
    const rawSlice = zipBytes.subarray(dataStart, dataEnd);

    try {
      if (method === 0) {
        results.set(entryName, decoder.decode(rawSlice));
      } else if (method === 8) {
        const inflated = await decompressDeflateRaw(rawSlice);
        results.set(entryName, decoder.decode(inflated));
      }
    } catch {
      // Skip unreadable entry
    }
  }

  return results;
}

function extractDocxParagraphs(xmlText: string): string {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
  const paragraphs = Array.from(xmlDoc.getElementsByTagName('w:p'));
  const lines: string[] = [];

  for (const p of paragraphs) {
    const runs = Array.from(p.getElementsByTagName('w:t'));
    const text = runs.map((t) => t.textContent || '').join('');
    if (text.trim()) {
      lines.push(text.trim());
    }
  }

  if (lines.length === 0) {
    const allTexts = Array.from(xmlDoc.getElementsByTagName('w:t'))
      .map((t) => t.textContent || '')
      .filter((s) => s.trim());
    return allTexts.join('\n');
  }
  return lines.join('\n\n');
}

function extractPptxSlideLines(xmlText: string): string[] {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
  const paragraphs = Array.from(xmlDoc.getElementsByTagName('a:p'));
  const lines: string[] = [];
  for (const p of paragraphs) {
    const texts = Array.from(p.getElementsByTagName('a:t'))
      .map((t) => t.textContent || '')
      .join('')
      .trim();
    if (texts) lines.push(texts);
  }
  return lines;
}

export async function extractPreviewFromDataUrl(
  dataUrl: string,
  filename: string = '',
  mimeType: string = ''
): Promise<ExtractedFilePreview> {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const mime = mimeType.toLowerCase();

  const blob = dataUrl.startsWith('data:')
    ? dataUrlToBlob(dataUrl, mimeType)
    : await fetch(dataUrl).then((r) => r.blob());
  const blobUrl = URL.createObjectURL(blob);

  // 1. Images
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp'].includes(ext) || mime.startsWith('image/')) {
    return { kind: 'image', blobUrl };
  }

  // 2. PDF
  if (ext === 'pdf' || mime.includes('pdf')) {
    return { kind: 'pdf', blobUrl };
  }

  // 3. Plain text / CSV / Markdown / JSON / Logs
  if (
    ['txt', 'md', 'json', 'log', 'xml', 'yml', 'yaml', 'ini', 'html', 'htm'].includes(ext) ||
    (mime.startsWith('text/') && ext !== 'csv')
  ) {
    try {
      const text = await blob.text();
      return { kind: 'text', blobUrl, text };
    } catch {
      return { kind: 'binary', blobUrl };
    }
  }

  // 4. Excel & CSV Spreadsheets
  if (
    ['xls', 'xlsx', 'csv', 'ods'].includes(ext) ||
    mime.includes('sheet') ||
    mime.includes('excel') ||
    mime.includes('csv')
  ) {
    try {
      const bytes = dataUrl.startsWith('data:')
        ? dataUrlToUint8Array(dataUrl)
        : new Uint8Array(await blob.arrayBuffer());
      const workbook = XLSX.read(bytes, { type: 'array' });
      const sheets: ParsedSheetPreview[] = workbook.SheetNames.slice(0, 8).map((sheetName) => {
        const ws = workbook.Sheets[sheetName];
        const rawRows = XLSX.utils.sheet_to_json<any[]>(ws, { header: 1, defval: '' });
        const maxRows = 200;
        const maxCols = 25;
        const truncated = rawRows.length > maxRows;
        const rows = rawRows.slice(0, maxRows).map((row) =>
          (Array.isArray(row) ? row.slice(0, maxCols) : [row]).map((cell) =>
            cell === null || cell === undefined ? '' : String(cell)
          )
        );
        return { name: sheetName, rows, truncated };
      });
      return { kind: 'excel', blobUrl, sheets };
    } catch {
      if (ext === 'csv') {
        const text = await blob.text();
        return { kind: 'text', blobUrl, text };
      }
      return {
        kind: 'binary',
        blobUrl,
        note: 'Impossible de lire ce classeur directement dans le navigateur. Utilisez Télécharger pour l’ouvrir.'
      };
    }
  }

  // 5. Word (.docx)
  if (ext === 'docx' || mime.includes('wordprocessingml')) {
    try {
      const bytes = dataUrl.startsWith('data:')
        ? dataUrlToUint8Array(dataUrl)
        : new Uint8Array(await blob.arrayBuffer());
      const entries = await extractZipEntries(bytes, (name) => name === 'word/document.xml');
      const docXml = entries.get('word/document.xml');
      if (docXml) {
        const text = extractDocxParagraphs(docXml);
        return {
          kind: 'word',
          blobUrl,
          text: text || '(Document Word vide)'
        };
      }
    } catch {
      // Fallback below
    }
    return {
      kind: 'word',
      blobUrl,
      note: 'Aperçu textuel indisponible pour ce document Word. Vous pouvez le télécharger pour l’ouvrir.'
    };
  }

  if (ext === 'doc' || mime.includes('msword')) {
    return {
      kind: 'word',
      blobUrl,
      note: 'Le format binaire ancien (.doc) nécessite Microsoft Word ou LibreOffice. Utilisez le bouton Télécharger.'
    };
  }

  // 6. PowerPoint (.pptx)
  if (ext === 'pptx' || mime.includes('presentationml')) {
    try {
      const bytes = dataUrl.startsWith('data:')
        ? dataUrlToUint8Array(dataUrl)
        : new Uint8Array(await blob.arrayBuffer());
      const entries = await extractZipEntries(bytes, (name) =>
        /^ppt\/slides\/slide\d+\.xml$/i.test(name)
      );
      const slideNames = Array.from(entries.keys()).sort((a, b) => {
        const numA = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
        const numB = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
        return numA - numB;
      });
      if (slideNames.length > 0) {
        const slides: ParsedSlidePreview[] = slideNames.map((name, idx) => ({
          index: idx + 1,
          lines: extractPptxSlideLines(entries.get(name) || '')
        }));
        return { kind: 'powerpoint', blobUrl, slides };
      }
    } catch {
      // Fallback below
    }
    return {
      kind: 'powerpoint',
      blobUrl,
      note: 'Aperçu indisponible pour cette présentation. Téléchargez le fichier pour le consulter.'
    };
  }

  return { kind: 'binary', blobUrl };
}
