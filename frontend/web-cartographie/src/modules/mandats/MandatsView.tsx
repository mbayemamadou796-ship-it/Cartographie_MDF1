import React, { useState, useMemo, useEffect } from 'react';
import {
  AppUser,
  CommissionId,
  Mandat,
  MandatBilan,
  MandatCloture,
  MandatDocument,
  MandatRealisation,
  MandatStatus,
  RealisationStatus,
  UserRole
} from '../../types';
import { MandatService } from '../../services/mandatService';
import {
  COMMISSIONS,
  formatDocumentDateDisplay,
  hasMandatBureauContent,
  resolveMandatBureau
} from './commissionConfig';
import {
  downloadAttachment,
  getAttachmentUrlFromDB
} from '../../utils/attachmentStorage';
import {
  AlertTriangle,
  Archive,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  FileCheck,
  FileText,
  FolderArchive,
  Landmark,
  Layers,
  LayoutDashboard,
  Plus,
  Trash2,
  Users
} from 'lucide-react';
import { MandatFormModal } from './MandatFormModal';
import { RealisationFormModal } from './RealisationFormModal';
import { MandatBilanModal } from './MandatBilanModal';
import { MandatDocModal } from './MandatDocModal';
import { CommissionCategoriesModal } from './CommissionCategoriesModal';
import { MandatDocPreviewModal } from './MandatDocPreviewModal';
import { MandatOverviewSection } from './MandatOverviewSection';
import { CommissionWorkspaceSection } from './CommissionWorkspaceSection';
import { MandatTransmissionSection } from './MandatTransmissionSection';

interface MandatsViewProps {
  userRole: UserRole;
  users?: AppUser[];
  onShowToast?: (msg: string) => void;
  onLogAudit?: (category: any, action: string, details: string, severity?: any) => void;
}

type MandatSectionKey = 'OVERVIEW' | CommissionId | 'TRANSMISSION';

export const MandatsView: React.FC<MandatsViewProps> = ({
  userRole,
  users = [],
  onShowToast = (_msg: string) => {},
  onLogAudit = (_category: any, _action: string, _details: string, _severity?: any) => {}
}) => {
  const [mandats, setMandats] = useState<Mandat[]>(() => MandatService.getMandats());
  const [mandatFilter, setMandatFilter] = useState<'ALL' | 'ACTIVE' | 'ARCHIVED'>('ALL');
  const [selectedMandatId, setSelectedMandatId] = useState<string>(() => {
    const list = MandatService.getMandats();
    const active = list.find((m) => m.statut === 'EN_COURS');
    return active ? active.id : list[0]?.id || '';
  });

  const [activeSection, setActiveSection] = useState<MandatSectionKey>('OVERVIEW');
  const [commissionSubTab, setCommissionSubTab] = useState<'realisations' | 'documents' | 'bilan'>('realisations');
  const [commissionCategories, setCommissionCategories] = useState<Record<CommissionId, string[]>>(() =>
    MandatService.getCommissionCategories()
  );

  // Modals state
  const [isMandatModalOpen, setIsMandatModalOpen] = useState(false);
  const [mandatToEdit, setMandatToEdit] = useState<Mandat | null>(null);

  const [isRealisationModalOpen, setIsRealisationModalOpen] = useState(false);
  const [realisationToEdit, setRealisationToEdit] = useState<MandatRealisation | null>(null);

  const [isBilanModalOpen, setIsBilanModalOpen] = useState(false);
  const [bilanCommissionTarget, setBilanCommissionTarget] = useState<CommissionId | null>(null);

  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [docToEdit, setDocToEdit] = useState<MandatDocument | null>(null);

  const [isCategoriesModalOpen, setIsCategoriesModalOpen] = useState(false);
  const [docToPreview, setDocToPreview] = useState<MandatDocument | null>(null);

  const [pendingCloseConfirm, setPendingCloseConfirm] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<{
    type: 'mandat' | 'realisation' | 'mandat_doc' | 'realisation_doc';
    id: string;
    parentId?: string;
    label: string;
  } | null>(null);

  useEffect(() => {
    const handleUpdate = () => setMandats(MandatService.getMandats());
    const handleCategoriesUpdate = () => setCommissionCategories(MandatService.getCommissionCategories());
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'mbok_de_france_mandats_v1') {
        setMandats(MandatService.getMandats());
      }
      if (e.key === 'mbok_de_france_commission_categories_v1') {
        setCommissionCategories(MandatService.getCommissionCategories());
      }
    };
    window.addEventListener('mbok_mandats_updated', handleUpdate);
    window.addEventListener('mbok_commission_categories_updated', handleCategoriesUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('mbok_mandats_updated', handleUpdate);
      window.removeEventListener('mbok_commission_categories_updated', handleCategoriesUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const visibleMandats = useMemo(() => {
    if (mandatFilter === 'ACTIVE') {
      return mandats.filter((m) => m.statut === 'EN_COURS' || m.statut === 'EN_PREPARATION');
    }
    if (mandatFilter === 'ARCHIVED') {
      return mandats.filter((m) => m.statut === 'ARCHIVE' || m.statut === 'TERMINE');
    }
    return mandats;
  }, [mandats, mandatFilter]);

  const currentMandat = useMemo(() => {
    return mandats.find((m) => m.id === selectedMandatId) || mandats[0];
  }, [mandats, selectedMandatId]);

  const activeCommission: CommissionId | null =
    activeSection === 'SECRETARIAT_COMMUNICATION' ||
    activeSection === 'SOCIALE_FINANCE' ||
    activeSection === 'DA3WA'
      ? activeSection
      : null;

  // Mandat CRUD
  const handleSaveMandat = (
    mandatData: Omit<Mandat, 'id' | 'createdAt' | 'realisations' | 'documents'> & { id?: string }
  ) => {
    if (mandatData.id) {
      const updated = MandatService.updateMandat(mandatData.id, mandatData);
      setMandats(updated);
      onShowToast(`Mandat "${mandatData.intitule}" mis à jour.`);
      onLogAudit('system', 'Mise à jour mandat', `Modification du mandat ${mandatData.intitule}`);
    } else {
      const created = MandatService.createMandat(mandatData);
      setMandats(MandatService.getMandats());
      setSelectedMandatId(created.id);
      setActiveSection('OVERVIEW');
      onShowToast(`Nouveau mandat "${created.intitule}" créé.`);
      onLogAudit('system', 'Création mandat', `Création du mandat ${created.intitule}`);
    }
    setIsMandatModalOpen(false);
    setMandatToEdit(null);
  };

  // Realisation CRUD
  const handleSaveRealisation = (
    realData: Omit<MandatRealisation, 'id' | 'mandatId' | 'createdAt'> & { id?: string }
  ) => {
    if (!currentMandat) return;
    if (realData.id) {
      const updated = MandatService.updateRealisation(currentMandat.id, realData.id, realData);
      setMandats(updated);
      onShowToast(`Réalisation "${realData.titre}" mise à jour.`);
    } else {
      const updated = MandatService.addRealisation(currentMandat.id, realData);
      setMandats(updated);
      onShowToast(`Nouvelle réalisation "${realData.titre}" ajoutée.`);
    }
    setIsRealisationModalOpen(false);
    setRealisationToEdit(null);
  };

  const handleUpdateRealisationStatus = (realId: string, newStatus: RealisationStatus) => {
    if (!currentMandat) return;
    const updated = MandatService.updateRealisation(currentMandat.id, realId, { statut: newStatus });
    setMandats(updated);
    onShowToast('Statut de la réalisation mis à jour.');
  };

  // Documents CRUD & Consultation
  const handleSaveMultipleDocs = (
    docs: Array<Omit<MandatDocument, 'id' | 'dateAjout'> & { id?: string }>
  ) => {
    if (!currentMandat) return;
    const updated = MandatService.addMultipleDocumentsToMandat(currentMandat.id, docs);
    setMandats(updated);
    onShowToast(
      docs.length > 1
        ? `${docs.length} documents archivés dans le mandat.`
        : `Document "${docs[0]?.name}" archivé dans le mandat.`
    );
    setIsDocModalOpen(false);
    setDocToEdit(null);
  };

  const handleUpdateDoc = (docId: string, updates: Partial<MandatDocument>) => {
    if (!currentMandat) return;
    const updated = MandatService.updateDocumentInMandat(currentMandat.id, docId, updates);
    setMandats(updated);
    onShowToast('Document mis à jour.');
    setIsDocModalOpen(false);
    setDocToEdit(null);
  };

  const handleDownloadDoc = async (doc: MandatDocument) => {
    const storedUrl = doc.url || (await getAttachmentUrlFromDB(doc.id));
    downloadAttachment({
      id: doc.id,
      name: doc.name,
      size: doc.size,
      type: doc.type,
      url: storedUrl,
      uploadedAt: formatDocumentDateDisplay(doc)
    });
    onShowToast(`Téléchargement de "${doc.name}" lancé.`);
  };

  // Bilans & Transmission
  const handleSaveBilan = (bilan: MandatBilan, commission?: CommissionId) => {
    if (!currentMandat) return;
    const updated = MandatService.saveBilan(currentMandat.id, bilan, commission);
    setMandats(updated);
    onShowToast(
      commission
        ? 'Bilan de la commission enregistré.'
        : 'Bilan global du mandat enregistré.'
    );
    setIsBilanModalOpen(false);
  };

  const handleToggleClotureChecklist = (updates: Partial<MandatCloture>) => {
    if (!currentMandat) return;
    const updated = MandatService.updateCloture(currentMandat.id, updates);
    setMandats(updated);
    onShowToast('Avancement de clôture mis à jour.');
  };

  const confirmCloseAndArchiveMandat = () => {
    if (!currentMandat) return;
    const updated = MandatService.closeAndArchiveMandat(currentMandat.id);
    setMandats(updated);
    setPendingCloseConfirm(false);
    onShowToast(`Le mandat "${currentMandat.intitule}" a été clôturé et archivé.`);
    onLogAudit('system', 'Clôture mandat', `Clôture et archivage de ${currentMandat.intitule}`, 'info');
  };

  // Permanent Deletion
  const confirmPendingDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.type === 'mandat') {
      const updated = MandatService.deleteMandat(pendingDelete.id);
      setMandats(updated);
      if (selectedMandatId === pendingDelete.id) {
        setSelectedMandatId(updated[0]?.id || '');
      }
      onShowToast('Mandat supprimé définitivement.');
      onLogAudit('system', 'Suppression mandat', `Suppression de ${pendingDelete.label}`, 'warning');
    } else if (pendingDelete.type === 'realisation' && currentMandat) {
      const updated = MandatService.deleteRealisation(currentMandat.id, pendingDelete.id);
      setMandats(updated);
      onShowToast('Réalisation supprimée définitivement.');
    } else if (pendingDelete.type === 'mandat_doc' && currentMandat) {
      const updated = MandatService.deleteDocumentFromMandat(currentMandat.id, pendingDelete.id);
      setMandats(updated);
      onShowToast('Document supprimé définitivement.');
      onLogAudit('system', 'Suppression document mandat', `Suppression de ${pendingDelete.label}`, 'warning');
    } else if (pendingDelete.type === 'realisation_doc' && currentMandat && pendingDelete.parentId) {
      const updated = MandatService.deleteDocumentFromRealisation(
        currentMandat.id,
        pendingDelete.parentId,
        pendingDelete.id
      );
      setMandats(updated);
      onShowToast('Pièce jointe supprimée définitivement.');
    }
    setPendingDelete(null);
  };

  const getStatusBadge = (status: MandatStatus) => {
    switch (status) {
      case 'EN_COURS':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            En cours (Actif)
          </span>
        );
      case 'ARCHIVE':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <Archive className="w-3.5 h-3.5 text-slate-500" />
            Archivé
          </span>
        );
      case 'TERMINE':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
            Terminé
          </span>
        );
      case 'EN_PREPARATION':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            En préparation
          </span>
        );
    }
  };

  const linkedPreviewRealisationTitle = useMemo(() => {
    if (!docToPreview?.realisationId || !currentMandat) return undefined;
    return (currentMandat.realisations || []).find((r) => r.id === docToPreview.realisationId)?.titre;
  }, [docToPreview, currentMandat]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-semibold mb-3">
              <FolderArchive className="w-3.5 h-3.5" />
              <span>Mémoire Institutionnelle & Commissions MDF</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Archives & Réalisations des Mandats
            </h1>
            <p className="text-emerald-100/90 text-sm mt-1 max-w-2xl">
              Pilotez les réalisations, archives documentaires et bilans de chaque commission et assurez la transmission entre mandats.
            </p>
          </div>

          {userRole === 'admin' && (
            <button
              type="button"
              onClick={() => {
                setMandatToEdit(null);
                setIsMandatModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#2be39d] to-[#8de02d] text-emerald-950 text-xs font-bold shadow-md hover:shadow-lg transition-all whitespace-nowrap self-start lg:self-auto"
            >
              <Plus className="w-4 h-4" />
              Nouveau Mandat
            </button>
          )}
        </div>

        {/* Mandats Selector + Active/Archived Filter */}
        <div className="mt-6 pt-5 border-t border-emerald-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-emerald-200 font-semibold mr-1">Mandats :</span>
            {visibleMandats.map((m) => {
              const isSelected = m.id === currentMandat?.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMandatId(m.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    isSelected
                      ? 'bg-white text-emerald-950 shadow-md ring-2 ring-emerald-400'
                      : 'bg-emerald-800/60 text-emerald-100 hover:bg-emerald-700/70 border border-emerald-600/50'
                  }`}
                >
                  <Landmark className="w-3.5 h-3.5" />
                  <span>{m.intitule}</span>
                  {m.statut === 'ARCHIVE' && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-200">
                      Archivé
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 bg-emerald-950/40 p-1 rounded-xl border border-emerald-700/50 self-start sm:self-auto">
            {(
              [
                { id: 'ALL', label: 'Tous' },
                { id: 'ACTIVE', label: 'Actifs' },
                { id: 'ARCHIVED', label: 'Archivés' }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMandatFilter(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  mandatFilter === opt.id
                    ? 'bg-white text-emerald-950'
                    : 'text-emerald-100 hover:bg-emerald-800/60'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {currentMandat ? (
        <>
          {/* Selected Mandat Compact Identity Strip */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                  <h2 className="text-lg font-bold text-slate-900">{currentMandat.intitule}</h2>
                  {getStatusBadge(currentMandat.statut)}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                    {currentMandat.dateDebut} au {currentMandat.dateFin}
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Layers className="w-3.5 h-3.5 text-emerald-700" />
                    {(currentMandat.realisations || []).length} réalisation(s)
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <FileText className="w-3.5 h-3.5 text-emerald-700" />
                    {(currentMandat.documents || []).length} document(s)
                  </span>
                  {currentMandat.cloture?.mandatSourceIntitule && (
                    <span className="text-emerald-800 font-medium">
                      · Suite de : {currentMandat.cloture.mandatSourceIntitule}
                    </span>
                  )}
                </div>
              </div>

              {userRole === 'admin' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setMandatToEdit(currentMandat);
                      setIsMandatModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Modifier Mandat
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDelete({
                        type: 'mandat',
                        id: currentMandat.id,
                        label: `le mandat "${currentMandat.intitule}" et l'ensemble de ses données`
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Supprimer
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-3 border-t border-slate-100">
              <div className="lg:col-span-5 text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="text-xs font-bold text-slate-800 mb-1.5">Orientations du mandat</div>
                <p className="whitespace-pre-line">
                  {currentMandat.description || 'Aucune description renseignée.'}
                </p>
              </div>

              <div className="lg:col-span-7 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Users className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>Bureau & Responsables</span>
                  </div>
                  {userRole === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMandatToEdit(currentMandat);
                        setIsMandatModalOpen(true);
                      }}
                      className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 hover:underline whitespace-nowrap"
                    >
                      Modifier le bureau
                    </button>
                  )}
                </div>

                {(() => {
                  const bureau = resolveMandatBureau(currentMandat);
                  const hasStructured = hasMandatBureauContent(bureau);

                  if (!hasStructured && (currentMandat.responsables || []).length === 0) {
                    return (
                      <span className="text-xs text-slate-500">Aucun responsable renseigné.</span>
                    );
                  }

                  if (!hasStructured) {
                    return (
                      <div className="space-y-1">
                        {(currentMandat.responsables || []).map((resp, idx) => (
                          <div key={idx} className="text-xs text-slate-800">
                            {resp}
                          </div>
                        ))}
                      </div>
                    );
                  }

                  const adjointCountLabel = (items?: string[]) =>
                    items && items.length > 0 ? items.join(', ') : 'Non renseigné';

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
                      <div>
                        <span className="text-[11px] font-medium text-slate-500 block">Amir</span>
                        <span className="font-semibold text-slate-900">
                          {bureau.amir || 'Non renseigné'}
                        </span>
                      </div>

                      <div>
                        <span className="text-[11px] font-medium text-slate-500 block">Vice-Amir</span>
                        <span className="font-semibold text-slate-900">
                          {bureau.viceAmir || 'Non renseigné'}
                        </span>
                      </div>

                      <div className="sm:col-span-2 pt-2 border-t border-slate-200/70 grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <span className="text-[11px] font-semibold text-emerald-900 block">
                            Secrétaire générale
                          </span>
                          <span className="text-xs font-medium text-slate-900 block">
                            {bureau.secretaireGenerale || 'Non renseigné'}
                          </span>
                          <span className="text-[11px] text-slate-600 block">
                            Adjoint(s) : {adjointCountLabel(bureau.secretaireGeneraleAdjoints)}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[11px] font-semibold text-sky-900 block">
                            Amir Sociale & Finance
                          </span>
                          <span className="text-xs font-medium text-slate-900 block">
                            {bureau.amirSocialeFinance || 'Non renseigné'}
                          </span>
                          <span className="text-[11px] text-slate-600 block">
                            Adjoint(s) : {adjointCountLabel(bureau.socialeFinanceAdjoints)}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[11px] font-semibold text-amber-900 block">
                            Amir Commission Da3wa
                          </span>
                          <span className="text-xs font-medium text-slate-900 block">
                            {bureau.amirDa3wa || 'Non renseigné'}
                          </span>
                          <span className="text-[11px] text-slate-600 block">
                            Adjoint(s) : {adjointCountLabel(bureau.da3waAdjoints)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Commission Selector Strip right above the workspace (per §8) */}
          <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveSection('OVERVIEW')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeSection === 'OVERVIEW'
                  ? 'bg-emerald-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Vue d'ensemble</span>
            </button>

            {COMMISSIONS.map((comm) => {
              const isSelected = activeSection === comm.id;
              return (
                <button
                  key={comm.id}
                  type="button"
                  onClick={() => setActiveSection(comm.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    isSelected
                      ? 'bg-emerald-900 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{comm.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveSection('TRANSMISSION')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeSection === 'TRANSMISSION'
                  ? 'bg-emerald-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <FileCheck className="w-4 h-4" />
              <span>Bilan global & Transmission</span>
            </button>
          </div>

          {/* Active Section Content */}
          {activeSection === 'OVERVIEW' && (
            <MandatOverviewSection
              mandat={currentMandat}
              userRole={userRole}
              commissionCategories={commissionCategories}
              onSelectCommission={(comm, subTab = 'realisations') => {
                setActiveSection(comm);
                setCommissionSubTab(subTab);
              }}
              onOpenTransmission={() => setActiveSection('TRANSMISSION')}
              onAddDocument={() => {
                setDocToEdit(null);
                setIsDocModalOpen(true);
              }}
              onConfigureCategories={() => setIsCategoriesModalOpen(true)}
              onPreviewDoc={(doc) => setDocToPreview(doc)}
              onDownloadDoc={handleDownloadDoc}
              onEditDoc={(doc) => {
                setDocToEdit(doc);
                setIsDocModalOpen(true);
              }}
              onDeleteDoc={(doc) =>
                setPendingDelete({
                  type: 'mandat_doc',
                  id: doc.id,
                  label: `le document "${doc.name}"`
                })
              }
            />
          )}

          {activeCommission && (
            <CommissionWorkspaceSection
              mandat={currentMandat}
              commission={activeCommission}
              activeSubTab={commissionSubTab}
              onChangeSubTab={setCommissionSubTab}
              userRole={userRole}
              commissionCategories={commissionCategories[activeCommission] || []}
              onAddRealisation={() => {
                setRealisationToEdit(null);
                setIsRealisationModalOpen(true);
              }}
              onEditRealisation={(real) => {
                setRealisationToEdit(real);
                setIsRealisationModalOpen(true);
              }}
              onUpdateRealisationStatus={handleUpdateRealisationStatus}
              onDeleteRealisation={(real) =>
                setPendingDelete({
                  type: 'realisation',
                  id: real.id,
                  label: `la réalisation "${real.titre}"`
                })
              }
              onDeleteRealisationDoc={(realId, doc) =>
                setPendingDelete({
                  type: 'realisation_doc',
                  id: doc.id,
                  parentId: realId,
                  label: `la pièce jointe "${doc.name}"`
                })
              }
              onPreviewDoc={(doc) => setDocToPreview(doc)}
              onDownloadDoc={handleDownloadDoc}
              onAddDocuments={() => {
                setDocToEdit(null);
                setIsDocModalOpen(true);
              }}
              onEditDocument={(doc) => {
                setDocToEdit(doc);
                setIsDocModalOpen(true);
              }}
              onDeleteDocument={(doc) =>
                setPendingDelete({
                  type: 'mandat_doc',
                  id: doc.id,
                  label: `le document "${doc.name}"`
                })
              }
              onConfigureCategories={() => setIsCategoriesModalOpen(true)}
              onEditCommissionBilan={() => {
                setBilanCommissionTarget(activeCommission);
                setIsBilanModalOpen(true);
              }}
            />
          )}

          {activeSection === 'TRANSMISSION' && (
            <MandatTransmissionSection
              mandat={currentMandat}
              allMandats={mandats}
              userRole={userRole}
              onSelectMandat={(id) => {
                setSelectedMandatId(id);
                setActiveSection('OVERVIEW');
              }}
              onSelectCommission={(comm, subTab = 'bilan') => {
                setActiveSection(comm);
                setCommissionSubTab(subTab);
              }}
              onEditCommissionBilan={(comm) => {
                setBilanCommissionTarget(comm);
                setIsBilanModalOpen(true);
              }}
              onEditGlobalBilan={() => {
                setBilanCommissionTarget(null);
                setIsBilanModalOpen(true);
              }}
              onSyncGlobalFromCommissions={() => {
                const updated = MandatService.syncGlobalBilan(currentMandat.id);
                setMandats(updated);
                onShowToast('Synthèse globale resynchronisée avec les trois commissions.');
              }}
              onToggleChecklist={handleToggleClotureChecklist}
              onRequestCloseMandat={() => setPendingCloseConfirm(true)}
            />
          )}
        </>
      ) : (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <Landmark className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">Aucun mandat enregistré</h3>
          <p className="text-xs text-slate-500 mt-1">
            Créez votre premier mandat pour commencer à archiver les actions des trois commissions.
          </p>
        </div>
      )}

      {/* Modals */}
      <MandatFormModal
        isOpen={isMandatModalOpen}
        mandatToEdit={mandatToEdit}
        availableMandats={mandats}
        users={users}
        onClose={() => {
          setIsMandatModalOpen(false);
          setMandatToEdit(null);
        }}
        onSave={handleSaveMandat}
      />

      {currentMandat && (
        <>
          <RealisationFormModal
            isOpen={isRealisationModalOpen}
            mandatId={currentMandat.id}
            defaultCommission={activeCommission || 'SECRETARIAT_COMMUNICATION'}
            realisationToEdit={realisationToEdit}
            onClose={() => {
              setIsRealisationModalOpen(false);
              setRealisationToEdit(null);
            }}
            onSave={handleSaveRealisation}
          />

          <MandatBilanModal
            isOpen={isBilanModalOpen}
            mandat={currentMandat}
            commission={bilanCommissionTarget}
            onClose={() => setIsBilanModalOpen(false)}
            onSave={handleSaveBilan}
          />

          <MandatDocModal
            isOpen={isDocModalOpen}
            mandatIntitule={currentMandat.intitule}
            defaultCommission={activeCommission || 'SECRETARIAT_COMMUNICATION'}
            commissionCategories={commissionCategories}
            realisations={currentMandat.realisations || []}
            docToEdit={docToEdit}
            onClose={() => {
              setIsDocModalOpen(false);
              setDocToEdit(null);
            }}
            onSaveMultiple={handleSaveMultipleDocs}
            onUpdateDoc={handleUpdateDoc}
          />
        </>
      )}

      <CommissionCategoriesModal
        isOpen={isCategoriesModalOpen}
        initialCommission={activeCommission || 'SECRETARIAT_COMMUNICATION'}
        onClose={() => setIsCategoriesModalOpen(false)}
        onUpdated={(next) => setCommissionCategories(next)}
      />

      <MandatDocPreviewModal
        doc={docToPreview}
        linkedRealisationTitle={linkedPreviewRealisationTitle}
        onClose={() => setDocToPreview(null)}
      />

      {/* Closure Confirmation Modal */}
      {pendingCloseConfirm && currentMandat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800 shrink-0">
                <Archive className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Clôturer et archiver ce mandat ?
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Le mandat <strong>{currentMandat.intitule}</strong> passera au statut « Archivé ». Ses bilans et documents resteront consultables pour les prochains bureaux.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingCloseConfirm(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmCloseAndArchiveMandat}
                className="px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
              >
                Confirmer la clôture
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Deletion Confirmation Modal */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Confirmer la suppression définitive
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Voulez-vous vraiment supprimer définitivement {pendingDelete.label} ? Cette action est irréversible.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmPendingDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
              >
                Supprimer définitivement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
