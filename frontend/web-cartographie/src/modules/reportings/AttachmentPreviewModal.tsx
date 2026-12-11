import React, { useEffect, useState } from 'react';
import { ReportAttachment } from '@shared/types';
import {
  X,
  Download,
  ExternalLink,
  FileText,
  FileSpreadsheet,
  FileCode,
  Archive,
  Image as ImageIcon,
  File,
  Printer,
  Maximize2,
  Minimize2,
  RotateCw,
  ZoomIn,
  ZoomOut,
  AlertCircle
} from 'lucide-react';
import {
  downloadAttachment,
  openAttachmentInNewTab,
  formatFileSize,
  getFileTypeCategory,
  getFileTypeBadge,
  getAttachmentUrlFromDB
} from '../../utils/attachmentStorage';
import {
  ExtractedFilePreview,
  extractPreviewFromDataUrl
} from '../../utils/fileContentPreview';

interface AttachmentPreviewModalProps {
  isOpen: boolean;
  attachment: ReportAttachment | null;
  onClose: () => void;
}

export const AttachmentPreviewModal: React.FC<AttachmentPreviewModalProps> = ({
  isOpen,
  attachment,
  onClose
}) => {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [resolvedUrl, setResolvedUrl] = useState<string | undefined>(undefined);
  const [preview, setPreview] = useState<ExtractedFilePreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);

  useEffect(() => {
    if (!isOpen || !attachment) {
      setResolvedUrl(undefined);
      setPreview(null);
      return;
    }

    let createdBlobUrl: string | undefined;
    let active = true;

    const load = async () => {
      setLoading(true);
      setZoomLevel(1);
      setRotation(0);
      setActiveSheetIdx(0);
      try {
        const storedUrl =
          attachment.url || (attachment.id ? await getAttachmentUrlFromDB(attachment.id) : undefined);
        if (!active) return;
        setResolvedUrl(storedUrl);
        if (storedUrl) {
          const extracted = await extractPreviewFromDataUrl(
            storedUrl,
            attachment.name,
            attachment.type
          );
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
  }, [isOpen, attachment]);

  if (!isOpen || !attachment) return null;

  const category = getFileTypeCategory(attachment.name, attachment.type);
  const badge = getFileTypeBadge(attachment.name, attachment.type);
  const formattedSize = formatFileSize(attachment.size);
  const attachmentWithUrl: ReportAttachment = { ...attachment, url: resolvedUrl || attachment.url };

  const handleDownload = () => {
    downloadAttachment(attachmentWithUrl);
  };

  const handleOpenInNewTab = () => {
    openAttachmentInNewTab(attachmentWithUrl);
  };

  const handlePrint = () => {
    if (preview?.kind === 'image' && (preview.blobUrl || resolvedUrl)) {
      const imgSrc = preview.blobUrl || resolvedUrl;
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head><title>${attachment.name}</title></head>
            <body style="margin:0;display:flex;align-items:center;justify-content:center;height:100vh;">
              <img src="${imgSrc}" style="max-width:100%;max-height:100%;" onload="window.print();window.close();" />
            </body>
          </html>
        `);
        printWindow.document.close();
      }
    } else {
      openAttachmentInNewTab(attachmentWithUrl);
    }
  };

  const renderIcon = (cat: string, className = 'w-5 h-5') => {
    switch (cat) {
      case 'pdf':
        return <FileText className={`${className} text-red-600`} />;
      case 'image':
        return <ImageIcon className={`${className} text-purple-600`} />;
      case 'excel':
        return <FileSpreadsheet className={`${className} text-emerald-600`} />;
      case 'word':
        return <FileText className={`${className} text-blue-600`} />;
      case 'text':
        return <FileCode className={`${className} text-slate-700`} />;
      case 'archive':
        return <Archive className={`${className} text-amber-600`} />;
      default:
        return <File className={`${className} text-slate-500`} />;
    }
  };

  const activeSheet = preview?.sheets?.[activeSheetIdx];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className={`bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col transition-all ${
          isFullScreen ? 'w-full h-full rounded-none' : 'max-w-4xl w-full max-h-[92vh]'
        }`}
      >
        {/* Top Header Bar */}
        <div className="bg-slate-900 text-white p-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-white/10 shrink-0">
              {renderIcon(category, 'w-5 h-5')}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase border ${badge.bgColor} ${badge.color}`}>
                  {badge.label}
                </span>
                <span className="text-xs text-slate-400 font-medium">{formattedSize}</span>
              </div>
              <h2 className="text-sm sm:text-base font-bold text-white truncate font-['Outfit'] mt-0.5" title={attachment.name}>
                {attachment.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {preview?.blobUrl ? (
              <a
                href={preview.blobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition flex items-center gap-1.5 text-xs font-semibold"
                title="Ouvrir dans un nouvel onglet"
              >
                <ExternalLink className="w-4 h-4" />
                <span className="hidden sm:inline">Nouvel onglet</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleOpenInNewTab}
                className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                title="Ouvrir dans un nouvel onglet"
              >
                <ExternalLink className="w-4 h-4" />
                <span className="hidden sm:inline">Nouvel onglet</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownload}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
              title="Télécharger le fichier"
            >
              <Download className="w-4 h-4" />
              <span>Télécharger</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer hidden md:flex"
              title={isFullScreen ? 'Réduire' : 'Plein écran'}
            >
              {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer ml-1"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Viewer Sub-toolbar for zoom/rotate if image */}
        {preview?.kind === 'image' && (preview.blobUrl || resolvedUrl) && (
          <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 flex items-center justify-between text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
                className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                title="Zoom arrière"
              >
                <ZoomOut className="w-3.5 h-3.5 text-slate-700" />
              </button>
              <span className="font-mono text-[11px] font-bold w-12 text-center">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(3, z + 0.25))}
                className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                title="Zoom avant"
              >
                <ZoomIn className="w-3.5 h-3.5 text-slate-700" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel(1)}
                className="px-2 py-1 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer text-[11px] font-medium"
              >
                Ajuster
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer flex items-center gap-1 text-[11px]"
                title="Pivoter à 90°"
              >
                <RotateCw className="w-3.5 h-3.5 text-slate-700" />
                <span>Pivoter</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="p-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer flex items-center gap-1 text-[11px]"
                title="Imprimer l'image"
              >
                <Printer className="w-3.5 h-3.5 text-slate-700" />
                <span>Imprimer</span>
              </button>
            </div>
          </div>
        )}

        {/* Viewer Content Area */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 bg-slate-100 flex items-center justify-center min-h-[360px]">
          {loading ? (
            <div className="text-xs text-slate-500">Chargement et lecture du fichier...</div>
          ) : preview?.kind === 'image' && (preview.blobUrl || resolvedUrl) ? (
            <div className="w-full h-full flex items-center justify-center overflow-auto">
              <div
                className="transition-transform duration-150 flex items-center justify-center"
                style={{
                  transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                  transformOrigin: 'center center'
                }}
              >
                <img
                  src={preview.blobUrl || resolvedUrl}
                  alt={attachment.name}
                  className="max-h-[68vh] max-w-full object-contain rounded-xl shadow-lg border border-slate-200 bg-white"
                />
              </div>
            </div>
          ) : preview?.kind === 'pdf' && preview.blobUrl ? (
            <div className="w-full h-[68vh] bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <object data={preview.blobUrl} type="application/pdf" className="w-full h-full">
                <iframe src={preview.blobUrl} className="w-full h-full border-0" title={attachment.name} />
              </object>
            </div>
          ) : preview?.kind === 'excel' && preview.sheets && preview.sheets.length > 0 ? (
            <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden self-start">
              {preview.sheets.length > 1 && (
                <div className="flex items-center gap-1.5 p-2.5 bg-slate-50 border-b border-slate-200 overflow-x-auto">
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
                <div className="overflow-auto max-h-[60vh]">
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
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-500">Feuille vide.</div>
              )}
            </div>
          ) : preview?.kind === 'word' && preview.text ? (
            <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-h-[65vh] overflow-y-auto self-start">
              <div className="text-[11px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md inline-block mb-3">
                Contenu du document Word
              </div>
              <div className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                {preview.text}
              </div>
            </div>
          ) : preview?.kind === 'powerpoint' && preview.slides && preview.slides.length > 0 ? (
            <div className="w-full space-y-3 max-h-[65vh] overflow-y-auto self-start">
              {preview.slides.map((slide) => (
                <div key={slide.index} className="rounded-xl border border-slate-200 bg-white p-4 space-y-1">
                  <div className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md inline-block">
                    Diapositive {slide.index}
                  </div>
                  <div className="text-xs text-slate-800 space-y-1 pt-1">
                    {slide.lines.map((line, i) => (
                      <p key={i} className={i === 0 ? 'font-semibold text-slate-900' : ''}>
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : preview?.kind === 'text' && preview.text !== undefined ? (
            <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-5 max-h-[65vh] overflow-y-auto self-start">
              <pre className="text-xs text-slate-800 whitespace-pre-wrap font-mono leading-relaxed">
                {preview.text}
              </pre>
            </div>
          ) : (
            <div className="m-auto text-center p-8 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-3 max-w-md">
              <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
              <h3 className="font-bold text-slate-900 text-sm">{attachment.name}</h3>
              <p className="text-xs text-slate-500">
                {preview?.note ||
                  "Ce fichier n'est pas directement prévisualisable dans ce navigateur. Vous pouvez le télécharger pour le consulter."}
              </p>
              <button
                type="button"
                onClick={handleDownload}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Télécharger ({formattedSize})
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer Info */}
        <div className="p-3.5 px-6 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-2 truncate">
            <span className="font-bold text-slate-700">Pièce jointe</span>
            <span>•</span>
            <span className="truncate">{attachment.name}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDownload}
              className="text-emerald-700 font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Télécharger</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold transition cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
