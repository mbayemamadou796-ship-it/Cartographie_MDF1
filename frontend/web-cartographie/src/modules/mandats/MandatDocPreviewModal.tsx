import React, { useEffect, useState } from 'react';
import { MandatDocument } from '../../types';
import { COMMISSION_MAP, formatDocumentDateDisplay } from './commissionConfig';
import {
  downloadAttachment,
  formatFileSize,
  getAttachmentUrlFromDB
} from '../../utils/attachmentStorage';
import {
  ExtractedFilePreview,
  extractPreviewFromDataUrl
} from '../../utils/fileContentPreview';
import {
  X,
  FileText,
  Download,
  Calendar,
  Tag,
  Layers,
  ExternalLink,
  Maximize2,
  Minimize2
} from 'lucide-react';

interface MandatDocPreviewModalProps {
  doc: MandatDocument | null;
  linkedRealisationTitle?: string;
  onClose: () => void;
}

export const MandatDocPreviewModal: React.FC<MandatDocPreviewModalProps> = ({
  doc,
  linkedRealisationTitle,
  onClose
}) => {
  const [preview, setPreview] = useState<ExtractedFilePreview | null>(null);
  const [rawUrl, setRawUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [isFullScreen, setIsFullScreen] = useState(false);

  useEffect(() => {
    if (!doc) {
      setPreview(null);
      setRawUrl(null);
      setActiveSheetIdx(0);
      return;
    }

    let createdBlobUrl: string | undefined;
    let active = true;

    const load = async () => {
      setLoading(true);
      setActiveSheetIdx(0);
      try {
        const stored = doc.url || (await getAttachmentUrlFromDB(doc.id));
        if (!active) return;
        setRawUrl(stored || null);
        if (stored) {
          const extracted = await extractPreviewFromDataUrl(stored, doc.name, doc.type);
          if (!active) {
            if (extracted.blobUrl) URL.revokeObjectURL(extracted.blobUrl);
            return;
          }
          createdBlobUrl = extracted.blobUrl;
          setPreview(extracted);
        } else {
          setPreview(null);
        }
      } catch {
        if (active) setPreview(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [doc]);

  if (!doc) return null;

  const commInfo = doc.commission ? COMMISSION_MAP[doc.commission] : null;

  const handleDownload = async () => {
    const stored = rawUrl || (await getAttachmentUrlFromDB(doc.id));
    downloadAttachment({
      id: doc.id,
      name: doc.name,
      size: doc.size,
      type: doc.type,
      url: stored,
      uploadedAt: formatDocumentDateDisplay(doc)
    });
  };

  const activeSheet = preview?.sheets?.[activeSheetIdx];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className={`bg-white shadow-2xl border border-slate-200 flex flex-col transition-all ${
          isFullScreen ? 'w-full h-full rounded-none' : 'rounded-2xl max-w-4xl w-full max-h-[92vh]'
        } p-5 sm:p-6`}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 truncate">{doc.name}</h3>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                {commInfo && <span className="font-medium text-slate-700">{commInfo.label}</span>}
                {doc.category && (
                  <span className="inline-flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    {doc.category}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDocumentDateDisplay(doc)}
                </span>
                {doc.size && <span className="tabular-nums">{formatFileSize(doc.size)}</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsFullScreen((v) => !v)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              title={isFullScreen ? 'Réduire' : 'Plein écran'}
            >
              {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="py-4 space-y-4 overflow-y-auto flex-1">
          {(doc.description || linkedRealisationTitle) && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs text-slate-700">
              {doc.description && <p className="leading-relaxed">{doc.description}</p>}
              {linkedRealisationTitle && (
                <div className="flex items-center gap-1.5 text-emerald-800 font-medium pt-1 border-t border-slate-200/70">
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>Réalisation associée : {linkedRealisationTitle}</span>
                </div>
              )}
            </div>
          )}

          {loading ? (
            <div className="h-64 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-xs text-slate-500">
              Chargement et lecture du document...
            </div>
          ) : preview?.kind === 'image' && preview.blobUrl ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-center">
              <img
                src={preview.blobUrl}
                alt={doc.name}
                className="max-h-[520px] rounded-lg object-contain"
              />
            </div>
          ) : preview?.kind === 'pdf' && preview.blobUrl ? (
            <div className="space-y-2">
              <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-100 h-[480px]">
                <object data={preview.blobUrl} type="application/pdf" className="w-full h-full">
                  <iframe title={doc.name} src={preview.blobUrl} className="w-full h-full border-0" />
                </object>
              </div>
              <p className="text-[11px] text-slate-500 text-center">
                Si l'aperçu PDF intégré ne s'affiche pas dans votre navigateur, utilisez « Ouvrir dans un onglet » ou « Télécharger » ci-dessous.
              </p>
            </div>
          ) : preview?.kind === 'excel' && preview.sheets && preview.sheets.length > 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              {preview.sheets.length > 1 && (
                <div className="flex items-center gap-1.5 p-2 bg-slate-50 border-b border-slate-200 overflow-x-auto">
                  {preview.sheets.map((s, idx) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => setActiveSheetIdx(idx)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        idx === activeSheetIdx
                          ? 'bg-emerald-800 text-white'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              )}

              {activeSheet && activeSheet.rows.length > 0 ? (
                <div className="overflow-auto max-h-[440px]">
                  <table className="min-w-full text-xs text-left border-collapse">
                    <tbody>
                      {activeSheet.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={
                            rIdx === 0
                              ? 'bg-slate-100 font-semibold text-slate-900 sticky top-0'
                              : 'border-t border-slate-200 hover:bg-slate-50'
                          }
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-3 py-2 border-r border-slate-200/70 whitespace-nowrap max-w-[260px] truncate"
                              title={cell}
                            >
                              {cell || '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {activeSheet.truncated && (
                    <div className="p-2.5 text-[11px] text-slate-500 bg-slate-50 border-t border-slate-200 text-center">
                      Aperçu limité aux 200 premières lignes. Téléchargez le fichier pour voir l'intégralité du classeur.
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-500">Feuille vide.</div>
              )}
            </div>
          ) : preview?.kind === 'word' && preview.text ? (
            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 max-h-[480px] overflow-y-auto">
              <div className="text-[11px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md inline-block mb-3">
                Contenu extrait du document Word
              </div>
              <div className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed font-sans">
                {preview.text}
              </div>
            </div>
          ) : preview?.kind === 'powerpoint' && preview.slides && preview.slides.length > 0 ? (
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {preview.slides.map((slide) => (
                <div key={slide.index} className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
                  <div className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md inline-block">
                    Diapositive {slide.index}
                  </div>
                  {slide.lines.length > 0 ? (
                    <div className="text-xs text-slate-800 space-y-1 pt-1">
                      {slide.lines.map((line, i) => (
                        <p key={i} className={i === 0 ? 'font-semibold text-slate-900' : ''}>
                          {line}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">Diapositive sans texte</p>
                  )}
                </div>
              ))}
            </div>
          ) : preview?.kind === 'text' && preview.text !== undefined ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 max-h-[480px] overflow-y-auto">
              <pre className="text-xs text-slate-800 whitespace-pre-wrap font-mono leading-relaxed">
                {preview.text}
              </pre>
            </div>
          ) : preview?.blobUrl ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-2">
              <p className="text-xs font-semibold text-slate-800">
                {preview.note || `Ce format de fichier (${doc.docType || 'Document'}) est prêt au téléchargement.`}
              </p>
              <p className="text-xs text-slate-500">
                Cliquez sur Télécharger pour l'ouvrir avec votre application locale.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-2">
              <FileText className="w-10 h-10 text-slate-400 mx-auto" />
              <p className="text-xs font-semibold text-slate-800">
                Fiche documentaire archivée
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Ce document de référence ne contient pas encore de fichier binaire téléversé. Vous pouvez utiliser « Modifier / Remplacer » pour y joindre le fichier original.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-slate-200 shrink-0">
          {preview?.blobUrl && (
            <a
              href={preview.blobUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Ouvrir dans un onglet
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Fermer
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
          >
            <Download className="w-4 h-4" />
            Télécharger
          </button>
        </div>
      </div>
    </div>
  );
};
