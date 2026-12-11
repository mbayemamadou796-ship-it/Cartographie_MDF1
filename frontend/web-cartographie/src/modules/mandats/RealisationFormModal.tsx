import React, { useState, useEffect } from 'react';
import {
  CommissionId,
  MandatDocument,
  MandatRealisation,
  RealisationCategory,
  RealisationStatus
} from '../../types';
import { COMMISSIONS, inferDocumentType } from './commissionConfig';
import { formatFileSize, saveAttachmentToDB } from '../../utils/attachmentStorage';
import { X, Award, Check, Paperclip, Trash2, Upload, Eye } from 'lucide-react';
import { MandatDocPreviewModal } from './MandatDocPreviewModal';

interface RealisationFormModalProps {
  isOpen: boolean;
  mandatId: string;
  defaultCommission?: CommissionId;
  realisationToEdit: MandatRealisation | null;
  onClose: () => void;
  onSave: (real: Omit<MandatRealisation, 'id' | 'mandatId' | 'createdAt'> & { id?: string }) => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export const RealisationFormModal: React.FC<RealisationFormModalProps> = ({
  isOpen,
  defaultCommission = 'SECRETARIAT_COMMUNICATION',
  realisationToEdit,
  onClose,
  onSave
}) => {
  const [commission, setCommission] = useState<CommissionId>(defaultCommission);
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [resultatsAttendus, setResultatsAttendus] = useState('');
  const [date, setDate] = useState('');
  const [categorie, setCategorie] = useState<RealisationCategory>('ORGANISATION');
  const [responsable, setResponsable] = useState('');
  const [statut, setStatut] = useState<RealisationStatus>('A_FAIRE');
  const [indicateurs, setIndicateurs] = useState('');
  const [documents, setDocuments] = useState<MandatDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<MandatDocument | null>(null);

  useEffect(() => {
    if (realisationToEdit) {
      setCommission(realisationToEdit.commission || defaultCommission);
      setTitre(realisationToEdit.titre);
      setDescription(realisationToEdit.description);
      setResultatsAttendus(realisationToEdit.resultatsAttendus || '');
      setDate(realisationToEdit.date);
      setCategorie(realisationToEdit.categorie);
      setResponsable(realisationToEdit.responsable);
      setStatut(realisationToEdit.statut);
      setIndicateurs(realisationToEdit.indicateurs || '');
      setDocuments(realisationToEdit.documents || []);
    } else {
      setCommission(defaultCommission);
      setTitre('');
      setDescription('');
      setResultatsAttendus('');
      setDate(new Date().toISOString().split('T')[0]);
      setCategorie(
        defaultCommission === 'SOCIALE_FINANCE'
          ? 'ACTIONS_SOCIALES'
          : defaultCommission === 'DA3WA'
          ? 'FORMATION'
          : 'ORGANISATION'
      );
      setResponsable('Responsable de commission');
      setStatut('EN_COURS');
      setIndicateurs('');
      setDocuments([]);
    }
  }, [realisationToEdit, defaultCommission, isOpen]);

  if (!isOpen) return null;

  const handleAttachFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      const todayFr = new Date().toLocaleDateString('fr-FR');
      const todayIso = new Date().toISOString().split('T')[0];

      const newDocs: MandatDocument[] = [];
      for (let i = 0; i < files.length; i++) {
        const file: File = files[i];
        const dataUrl = await readFileAsDataUrl(file);
        const docId = `doc-r-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`;
        await saveAttachmentToDB({
          id: docId,
          name: file.name,
          size: file.size,
          type: file.type,
          url: dataUrl,
          uploadedAt: new Date().toISOString()
        });
        newDocs.push({
          id: docId,
          name: file.name,
          commission,
          category: 'Pièce justificative',
          docType: inferDocumentType(file.name, file.type),
          size: file.size,
          type: file.type,
          dateDocument: todayIso,
          dateAjout: todayFr
        });
      }
      setDocuments((prev) => [...prev, ...newDocs]);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveDoc = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titre.trim()) return;

    onSave({
      id: realisationToEdit ? realisationToEdit.id : undefined,
      commission,
      titre: titre.trim(),
      description: description.trim(),
      resultatsAttendus: resultatsAttendus.trim() || undefined,
      date,
      categorie,
      responsable: responsable.trim() || 'Bureau National',
      statut,
      indicateurs: indicateurs.trim() || undefined,
      documents: documents.map((d) => ({ ...d, commission }))
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto relative">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {realisationToEdit ? 'Modifier la réalisation' : 'Ajouter une réalisation'}
              </h3>
              <p className="text-xs text-slate-500">
                Rattachez l'action à sa commission, définissez les objectifs et joignez vos justificatifs
              </p>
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
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Commission concernée *
            </label>
            <select
              value={commission}
              onChange={(e) => setCommission(e.target.value as CommissionId)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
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
              Titre de l'action ou réalisation *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Lancement de l'annuaire cartographique"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Domaine *
              </label>
              <select
                value={categorie}
                onChange={(e) => setCategorie(e.target.value as RealisationCategory)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              >
                <option value="EVENEMENTS">Événements</option>
                <option value="ACTIONS_SOCIALES">Actions sociales</option>
                <option value="COMMUNICATION">Communication</option>
                <option value="ORGANISATION">Organisation</option>
                <option value="PARTENARIATS">Partenariats</option>
                <option value="PROJETS_NUMERIQUES">Projets numériques</option>
                <option value="FORMATION">Formation</option>
                <option value="VIE_ASSOCIATIVE">Vie associative</option>
                <option value="AUTRE">Autre</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Statut *
              </label>
              <select
                value={statut}
                onChange={(e) => setStatut(e.target.value as RealisationStatus)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              >
                <option value="A_FAIRE">À faire</option>
                <option value="EN_COURS">En cours</option>
                <option value="TERMINE">Terminé</option>
                <option value="ARCHIVE">Archivé</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Responsable de l'action *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Amina Diop"
                value={responsable}
                onChange={(e) => setResponsable(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date cible / réalisation *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Objectifs & description de l'action
            </label>
            <textarea
              rows={2}
              placeholder="Décrivez l'objectif visé et la mise en œuvre..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Résultats attendus
            </label>
            <input
              type="text"
              placeholder="Ex: Former 12 référents et publier le guide d'accueil"
              value={resultatsAttendus}
              onChange={(e) => setResultatsAttendus(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Indicateurs et résultats constatés
            </label>
            <input
              type="text"
              placeholder="Ex: 350 membres inscrits, 12 régions couvertes"
              value={indicateurs}
              onChange={(e) => setIndicateurs(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          {/* Attachments Section */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Pièces jointes
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold cursor-pointer hover:bg-emerald-100">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploading ? 'Chargement...' : 'Joindre des fichiers'}</span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp"
                  onChange={handleAttachFiles}
                />
              </label>
            </div>

            {documents.length > 0 && (
              <div className="space-y-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                {documents.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between text-xs bg-white px-3 py-2 rounded-lg border border-slate-200"
                  >
                    <span className="flex items-center gap-1.5 font-medium text-slate-800 truncate">
                      <Paperclip className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{d.name}</span>
                      {d.size && (
                        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                          · {formatFileSize(d.size)}
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(d)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
                        title="Consulter ce fichier"
                      >
                        <Eye className="w-3 h-3" />
                        Consulter
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveDoc(d.id)}
                        className="text-rose-500 hover:text-rose-700 p-1"
                        title="Supprimer cette pièce jointe"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
              disabled={isUploading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 shadow-xs transition-colors"
            >
              <Check className="w-4 h-4" />
              {realisationToEdit ? 'Mettre à jour' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>

      <MandatDocPreviewModal
        doc={previewDoc}
        linkedRealisationTitle={titre || undefined}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
};
