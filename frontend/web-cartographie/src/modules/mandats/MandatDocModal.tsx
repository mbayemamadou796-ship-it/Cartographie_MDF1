import React, { useState, useEffect, useMemo } from 'react';
import { CommissionId, MandatDocument, MandatRealisation } from '../../types';
import { COMMISSIONS, inferDocumentType } from './commissionConfig';
import { formatFileSize, saveAttachmentToDB } from '../../utils/attachmentStorage';
import { X, FileText, Check, Upload, RefreshCw, Trash2, Link2 } from 'lucide-react';

interface StagedFile {
  id: string;
  title: string;
  fileName: string;
  size: number;
  type: string;
  dataUrl: string;
}

interface MandatDocModalProps {
  isOpen: boolean;
  mandatIntitule: string;
  defaultCommission?: CommissionId;
  commissionCategories: Record<CommissionId, string[]>;
  realisations?: MandatRealisation[];
  docToEdit?: MandatDocument | null;
  onClose: () => void;
  onSaveMultiple: (docs: Array<Omit<MandatDocument, 'id' | 'dateAjout'> & { id?: string }>) => void;
  onUpdateDoc?: (docId: string, updates: Partial<MandatDocument>) => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export const MandatDocModal: React.FC<MandatDocModalProps> = ({
  isOpen,
  mandatIntitule,
  defaultCommission = 'SECRETARIAT_COMMUNICATION',
  commissionCategories,
  realisations = [],
  docToEdit = null,
  onClose,
  onSaveMultiple,
  onUpdateDoc
}) => {
  const [commission, setCommission] = useState<CommissionId>(defaultCommission);
  const [category, setCategory] = useState<string>('');
  const [dateDocument, setDateDocument] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [realisationId, setRealisationId] = useState<string>('');

  // Create mode state (multi-file)
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [manualTitle, setManualTitle] = useState<string>('');

  // Edit mode state
  const [editName, setEditName] = useState<string>('');
  const [replacementFile, setReplacementFile] = useState<{
    fileName: string;
    size: number;
    type: string;
    dataUrl: string;
  } | null>(null);
  const [isReading, setIsReading] = useState(false);

  const availableCategories = useMemo(
    () => commissionCategories[commission] || [],
    [commissionCategories, commission]
  );

  const commissionRealisations = useMemo(
    () => realisations.filter((r) => (r.commission || 'SECRETARIAT_COMMUNICATION') === commission),
    [realisations, commission]
  );

  useEffect(() => {
    if (!isOpen) return;

    if (docToEdit) {
      const docComm = docToEdit.commission || defaultCommission;
      setCommission(docComm);
      const cats = commissionCategories[docComm] || [];
      setCategory(docToEdit.category && cats.includes(docToEdit.category) ? docToEdit.category : cats[0] || 'Comptes rendus');
      setDateDocument(docToEdit.dateDocument || new Date().toISOString().split('T')[0]);
      setDescription(docToEdit.description || '');
      setRealisationId(docToEdit.realisationId || '');
      setEditName(docToEdit.name);
      setReplacementFile(null);
      setStagedFiles([]);
      setManualTitle('');
    } else {
      const cats = commissionCategories[defaultCommission] || [];
      setCommission(defaultCommission);
      setCategory(cats[0] || 'Comptes rendus');
      setDateDocument(new Date().toISOString().split('T')[0]);
      setDescription('');
      setRealisationId('');
      setStagedFiles([]);
      setManualTitle('');
      setEditName('');
      setReplacementFile(null);
    }
  }, [isOpen, docToEdit, defaultCommission, commissionCategories]);

  // Keep category synced when user switches commission in modal
  const handleCommissionChange = (nextComm: CommissionId) => {
    setCommission(nextComm);
    const cats = commissionCategories[nextComm] || [];
    if (!cats.includes(category)) {
      setCategory(cats[0] || 'Comptes rendus');
    }
    setRealisationId('');
  };

  if (!isOpen) return null;

  const handleMultiFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;

    setIsReading(true);
    try {
      const loaded: StagedFile[] = await Promise.all(
        files.map(async (file: File, idx) => {
          const dataUrl = await readFileAsDataUrl(file);
          return {
            id: `doc-m-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`,
            title: file.name,
            fileName: file.name,
            size: file.size,
            type: file.type || 'application/octet-stream',
            dataUrl
          };
        })
      );
      setStagedFiles((prev) => [...prev, ...loaded]);
    } finally {
      setIsReading(false);
      e.target.value = '';
    }
  };

  const handleReplaceFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsReading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setReplacementFile({
        fileName: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        dataUrl
      });
      if (!editName.trim() || editName === docToEdit?.name) {
        setEditName(file.name);
      }
    } finally {
      setIsReading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (docToEdit && onUpdateDoc) {
      if (!editName.trim()) return;
      if (replacementFile) {
        await saveAttachmentToDB({
          id: docToEdit.id,
          name: editName.trim(),
          size: replacementFile.size,
          type: replacementFile.type,
          url: replacementFile.dataUrl,
          uploadedAt: new Date().toISOString()
        });
      }
      onUpdateDoc(docToEdit.id, {
        name: editName.trim(),
        commission,
        category,
        dateDocument,
        description: description.trim() || undefined,
        realisationId: realisationId || undefined,
        ...(replacementFile
          ? {
              size: replacementFile.size,
              type: replacementFile.type,
              docType: inferDocumentType(replacementFile.fileName, replacementFile.type)
            }
          : {
              docType: inferDocumentType(editName.trim(), docToEdit.type)
            })
      });
      return;
    }

    // Create mode
    if (stagedFiles.length > 0) {
      for (const f of stagedFiles) {
        await saveAttachmentToDB({
          id: f.id,
          name: f.title.trim() || f.fileName,
          size: f.size,
          type: f.type,
          url: f.dataUrl,
          uploadedAt: new Date().toISOString()
        });
      }

      const docsToSave = stagedFiles.map((f) => ({
        id: f.id,
        name: f.title.trim() || f.fileName,
        commission,
        category,
        dateDocument,
        description: description.trim() || undefined,
        realisationId: realisationId || undefined,
        size: f.size,
        type: f.type,
        docType: inferDocumentType(f.fileName, f.type)
      }));
      onSaveMultiple(docsToSave);
      return;
    }

    if (manualTitle.trim()) {
      onSaveMultiple([
        {
          name: manualTitle.trim(),
          commission,
          category,
          dateDocument,
          description: description.trim() || undefined,
          realisationId: realisationId || undefined,
          type: 'application/pdf',
          docType: inferDocumentType(manualTitle.trim())
        }
      ]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto relative">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {docToEdit ? 'Modifier ou remplacer le document' : 'Ajouter un ou plusieurs documents'}
              </h3>
              <p className="text-xs text-slate-500">{mandatIntitule}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Commission & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Commission *
              </label>
              <select
                value={commission}
                onChange={(e) => handleCommissionChange(e.target.value as CommissionId)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              >
                {COMMISSIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catégorie *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Date & Link to Realisation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date du document *
              </label>
              <input
                type="date"
                required
                value={dateDocument}
                onChange={(e) => setDateDocument(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                <Link2 className="w-3.5 h-3.5 text-slate-500" />
                <span>Associer à une réalisation (optionnel)</span>
              </label>
              <select
                value={realisationId}
                onChange={(e) => setRealisationId(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              >
                <option value="">Aucune réalisation associée</option>
                {commissionRealisations.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.titre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Edit Mode vs Create Multi-Upload Mode */}
          {docToEdit ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Titre du document *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Remplacer le fichier (optionnel)
                </label>
                <label className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-3.5 flex items-center justify-between gap-3 cursor-pointer bg-slate-50 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <RefreshCw className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-slate-800 block truncate">
                        {replacementFile
                          ? `Nouveau fichier : ${replacementFile.fileName} (${formatFileSize(replacementFile.size)})`
                          : 'Cliquer pour choisir un nouveau fichier'}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        L'ancien fichier sera remplacé définitivement
                      </span>
                    </div>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
                    onChange={handleReplaceFileSelect}
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Téléverser un ou plusieurs fichiers
                </label>
                <label className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-50">
                  <Upload className="w-6 h-6 text-emerald-700 mb-1.5" />
                  <span className="text-xs font-semibold text-slate-800">
                    {isReading
                      ? 'Chargement des fichiers...'
                      : 'Cliquez pour sélectionner un ou plusieurs fichiers'}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5">
                    PDF, Word, Excel, PowerPoint, Images — sélection multiple prise en charge
                  </span>
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
                    onChange={handleMultiFileSelect}
                  />
                </label>
              </div>

              {stagedFiles.length > 0 ? (
                <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span className="tabular-nums">{stagedFiles.length} fichier(s) prêt(s)</span>
                    <button
                      type="button"
                      onClick={() => setStagedFiles([])}
                      className="text-xs text-rose-600 hover:underline"
                    >
                      Tout retirer
                    </button>
                  </div>
                  {stagedFiles.map((file, idx) => (
                    <div key={file.id} className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-200">
                      <input
                        type="text"
                        value={file.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setStagedFiles((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, title: val } : item))
                          );
                        }}
                        placeholder="Titre du document"
                        className="flex-1 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 outline-hidden focus:bg-white focus:border-emerald-500"
                      />
                      <span className="text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                        {formatFileSize(file.size)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setStagedFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded-md"
                        title="Retirer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ou saisir un titre de document de référence
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: PV_Reunion_Commission_2025.pdf"
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description / Contexte
            </label>
            <textarea
              rows={2}
              placeholder="Précisez l'objet du document, les décisions prises ou le contexte..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={
                isReading ||
                (docToEdit ? !editName.trim() : stagedFiles.length === 0 && !manualTitle.trim())
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 disabled:opacity-50 shadow-xs transition-colors"
            >
              <Check className="w-4 h-4" />
              {docToEdit
                ? 'Enregistrer les modifications'
                : stagedFiles.length > 1
                ? `Archiver ${stagedFiles.length} documents`
                : 'Archiver le document'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
