import React, { useMemo, useState } from 'react';
import {
  CommissionId,
  Mandat,
  MandatDocument,
  MandatDocumentType,
  MandatRealisation,
  RealisationCategory,
  RealisationStatus,
  UserRole
} from '../../types';
import {
  COMMISSION_MAP,
  formatDocumentDateDisplay,
  getCommissionLeadershipFromBureau,
  getDocumentYear,
  inferCommissionForDocument,
  inferCommissionForRealisation,
  inferDocumentType,
  resolveMandatBureau
} from './commissionConfig';
import { formatFileSize } from '../../utils/attachmentStorage';
import {
  AlertCircle,
  Award,
  CheckCircle,
  Download,
  Edit3,
  Eye,
  FileCheck,
  FileText,
  FolderCog,
  Layers,
  Link2,
  Paperclip,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  X
} from 'lucide-react';

interface CommissionWorkspaceSectionProps {
  mandat: Mandat;
  commission: CommissionId;
  activeSubTab: 'realisations' | 'documents' | 'bilan';
  onChangeSubTab: (tab: 'realisations' | 'documents' | 'bilan') => void;
  userRole: UserRole;
  commissionCategories: string[];
  onAddRealisation: () => void;
  onEditRealisation: (real: MandatRealisation) => void;
  onUpdateRealisationStatus: (realId: string, status: RealisationStatus) => void;
  onDeleteRealisation: (real: MandatRealisation) => void;
  onDeleteRealisationDoc: (realId: string, doc: MandatDocument) => void;
  onPreviewDoc: (doc: MandatDocument) => void;
  onDownloadDoc: (doc: MandatDocument) => void;
  onAddDocuments: () => void;
  onEditDocument: (doc: MandatDocument) => void;
  onDeleteDocument: (doc: MandatDocument) => void;
  onConfigureCategories: () => void;
  onEditCommissionBilan: () => void;
}

export const CommissionWorkspaceSection: React.FC<CommissionWorkspaceSectionProps> = ({
  mandat,
  commission,
  activeSubTab,
  onChangeSubTab,
  userRole,
  commissionCategories,
  onAddRealisation,
  onEditRealisation,
  onUpdateRealisationStatus,
  onDeleteRealisation,
  onDeleteRealisationDoc,
  onPreviewDoc,
  onDownloadDoc,
  onAddDocuments,
  onEditDocument,
  onDeleteDocument,
  onConfigureCategories,
  onEditCommissionBilan
}) => {
  const [realSearch, setRealSearch] = useState('');
  const [realStatusFilter, setRealStatusFilter] = useState<'ALL' | RealisationStatus>('ALL');
  const [realDomainFilter, setRealDomainFilter] = useState<'ALL' | RealisationCategory>('ALL');

  const [docSearch, setDocSearch] = useState('');
  const [docCategoryFilter, setDocCategoryFilter] = useState<string>('ALL');
  const [docYearFilter, setDocYearFilter] = useState<string>('ALL');
  const [docTypeFilter, setDocTypeFilter] = useState<'ALL' | MandatDocumentType>('ALL');

  const commDef = COMMISSION_MAP[commission];
  const commLeadership = useMemo(
    () => getCommissionLeadershipFromBureau(resolveMandatBureau(mandat), commission),
    [mandat, commission]
  );

  const commRealisations = useMemo(
    () => (mandat.realisations || []).filter((r) => inferCommissionForRealisation(r) === commission),
    [mandat.realisations, commission]
  );

  const commDocuments = useMemo(
    () => (mandat.documents || []).filter((d) => inferCommissionForDocument(d) === commission),
    [mandat.documents, commission]
  );

  const commBilan = mandat.bilanParCommission?.[commission];

  const bilanCount = commBilan && (
    commBilan.objectifsInitiaux ||
    commBilan.objectifsRealises ||
    commBilan.resultats ||
    commBilan.recommandationsSuivant
  )
    ? 1
    : 0;

  const doneCount = commRealisations.filter((r) => r.statut === 'TERMINE' || r.statut === 'ARCHIVE').length;
  const inProgressCount = commRealisations.filter((r) => r.statut === 'EN_COURS').length;
  const todoCount = commRealisations.filter((r) => r.statut === 'A_FAIRE').length;

  const filteredRealisations = useMemo(() => {
    return commRealisations.filter((r) => {
      if (realStatusFilter !== 'ALL' && r.statut !== realStatusFilter) return false;
      if (realDomainFilter !== 'ALL' && r.categorie !== realDomainFilter) return false;
      if (realSearch.trim()) {
        const q = realSearch.toLowerCase();
        const matchTitle = r.titre.toLowerCase().includes(q);
        const matchDesc = r.description.toLowerCase().includes(q);
        const matchResp = r.responsable.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchResp) return false;
      }
      return true;
    });
  }, [commRealisations, realStatusFilter, realDomainFilter, realSearch]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    commDocuments.forEach((d) => years.add(getDocumentYear(d)));
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [commDocuments]);

  const docCategoryOptions = useMemo(() => {
    const set = new Set<string>(commissionCategories);
    commDocuments.forEach((d) => {
      if (d.category) set.add(d.category);
    });
    return Array.from(set);
  }, [commissionCategories, commDocuments]);

  const filteredDocuments = useMemo(() => {
    return commDocuments.filter((d) => {
      const dType = inferDocumentType(d.name, d.type, d.docType);
      const year = getDocumentYear(d);
      if (docCategoryFilter !== 'ALL' && d.category !== docCategoryFilter) return false;
      if (docYearFilter !== 'ALL' && year !== docYearFilter) return false;
      if (docTypeFilter !== 'ALL' && dType !== docTypeFilter) return false;
      if (docSearch.trim()) {
        const q = docSearch.toLowerCase();
        const matchName = d.name.toLowerCase().includes(q);
        const matchDesc = (d.description || '').toLowerCase().includes(q);
        if (!matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [commDocuments, docCategoryFilter, docYearFilter, docTypeFilter, docSearch]);

  const realisationMap = useMemo(() => {
    const map = new Map<string, string>();
    commRealisations.forEach((r) => map.set(r.id, r.titre));
    return map;
  }, [commRealisations]);

  const getRealStatusBadge = (status: RealisationStatus) => {
    switch (status) {
      case 'TERMINE':
        return <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Terminé</span>;
      case 'EN_COURS':
        return <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">En cours</span>;
      case 'A_FAIRE':
        return <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">À faire</span>;
      case 'ARCHIVE':
        return <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">Archivé</span>;
    }
  };

  const getMandatStateLabel = () => {
    if (mandat.statut === 'EN_COURS') return 'Mandat actif';
    if (mandat.statut === 'ARCHIVE') return 'Mandat archivé';
    if (mandat.statut === 'TERMINE') return 'Mandat terminé';
    return 'En préparation';
  };

  return (
    <div className="space-y-5">
      {/* Commission Summary Card (per prompt §2 mockup) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                {getMandatStateLabel()}
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                {commDef.label}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Commission {commDef.label}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{commDef.description}</p>
            {(commLeadership.headName || commLeadership.adjoints.length > 0) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700 mt-2">
                {commLeadership.headName && (
                  <span>
                    <span className="text-slate-500">{commLeadership.headLabel} :</span>{' '}
                    <span className="font-semibold text-slate-900">{commLeadership.headName}</span>
                  </span>
                )}
                {commLeadership.adjoints.length > 0 && (
                  <span>
                    <span className="text-slate-500">
                      {commLeadership.headName ? '· ' : ''}Adjoint(e)s :
                    </span>{' '}
                    <span className="font-medium text-slate-800">
                      {commLeadership.adjoints.join(', ')}
                    </span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 3 Summary Tiles: Réalisations | Documents | Bilans */}
        <div className="grid grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onChangeSubTab('realisations')}
            className={`p-4 rounded-xl border text-center transition-all ${
              activeSubTab === 'realisations'
                ? 'bg-emerald-50 border-emerald-300'
                : 'bg-emerald-50/40 border-slate-200 hover:border-emerald-300'
            }`}
          >
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{commRealisations.length}</div>
            <div className="text-xs font-medium text-slate-600 mt-0.5">Réalisations</div>
          </button>

          <button
            type="button"
            onClick={() => onChangeSubTab('documents')}
            className={`p-4 rounded-xl border text-center transition-all ${
              activeSubTab === 'documents'
                ? 'bg-sky-50 border-sky-300'
                : 'bg-sky-50/40 border-slate-200 hover:border-sky-300'
            }`}
          >
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{commDocuments.length}</div>
            <div className="text-xs font-medium text-slate-600 mt-0.5">Documents</div>
          </button>

          <button
            type="button"
            onClick={() => onChangeSubTab('bilan')}
            className={`p-4 rounded-xl border text-center transition-all ${
              activeSubTab === 'bilan'
                ? 'bg-amber-50 border-amber-300'
                : 'bg-amber-50/40 border-slate-200 hover:border-amber-300'
            }`}
          >
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{bilanCount}</div>
            <div className="text-xs font-medium text-slate-600 mt-0.5">Bilans</div>
          </button>
        </div>

        {/* Preserved 3 Sub-Tabs inside each commission */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onChangeSubTab('realisations')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeSubTab === 'realisations'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>1. Réalisations & Actions ({commRealisations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeSubTab('documents')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeSubTab === 'documents'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>2. Comptes rendus & Documents ({commDocuments.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeSubTab('bilan')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeSubTab === 'bilan'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            <span>3. Bilan de la commission</span>
          </button>
        </div>
      </div>

      {/* TAB 1: REALISATIONS & ACTIONS */}
      {activeSubTab === 'realisations' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative min-w-[200px] flex-1 max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Rechercher une action..."
                  value={realSearch}
                  onChange={(e) => setRealSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-hidden"
                />
              </div>

              <select
                value={realStatusFilter}
                onChange={(e) => setRealStatusFilter(e.target.value as 'ALL' | RealisationStatus)}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-700 outline-hidden"
              >
                <option value="ALL">Tous statuts ({commRealisations.length})</option>
                <option value="A_FAIRE">À faire ({todoCount})</option>
                <option value="EN_COURS">En cours ({inProgressCount})</option>
                <option value="TERMINE">Terminé ({doneCount})</option>
                <option value="ARCHIVE">Archivé</option>
              </select>

              <select
                value={realDomainFilter}
                onChange={(e) => setRealDomainFilter(e.target.value as 'ALL' | RealisationCategory)}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-700 outline-hidden"
              >
                <option value="ALL">Tous domaines</option>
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

            {userRole === 'admin' && (
              <button
                type="button"
                onClick={onAddRealisation}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 transition-colors whitespace-nowrap self-start lg:self-auto"
              >
                <Plus className="w-4 h-4" />
                Ajouter une réalisation
              </button>
            )}
          </div>

          {filteredRealisations.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-dashed border-slate-300">
              <Award className="w-10 h-10 text-slate-400 mx-auto mb-2.5" />
              <h3 className="text-sm font-bold text-slate-800">Aucune réalisation enregistrée</h3>
              <p className="text-xs text-slate-500 mt-1">
                Ajoutez les actions, objectifs et indicateurs propres à la commission {commDef.label}.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRealisations.map((real) => (
                <div
                  key={real.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-emerald-300 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      {getRealStatusBadge(real.statut)}
                      <span className="text-[11px] text-slate-500 font-medium tabular-nums">
                        {real.date}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 mb-1.5">{real.titre}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-3">{real.description}</p>

                    {real.resultatsAttendus && (
                      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs text-slate-700 mb-2.5">
                        <strong className="font-semibold text-slate-800">Résultats attendus : </strong>
                        {real.resultatsAttendus}
                      </div>
                    )}

                    {real.indicateurs && (
                      <div className="bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-200 text-xs text-emerald-900 mb-3 flex items-start gap-2">
                        <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <strong className="font-semibold">Indicateurs : </strong>
                          {real.indicateurs}
                        </div>
                      </div>
                    )}

                    {real.documents && real.documents.length > 0 && (
                      <div className="space-y-1.5 mb-3">
                        <span className="text-[11px] font-semibold text-slate-500">Pièces jointes :</span>
                        <div className="flex flex-wrap gap-1.5">
                          {real.documents.map((d) => (
                            <span
                              key={d.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] bg-slate-100 text-slate-800 border border-slate-200"
                            >
                              <button
                                type="button"
                                onClick={() => onPreviewDoc(d)}
                                className="inline-flex items-center gap-1 font-medium hover:text-emerald-800"
                                title="Consulter la pièce jointe"
                              >
                                <Paperclip className="w-3 h-3 text-slate-500" />
                                <span className="truncate max-w-[140px]">{d.name}</span>
                                <Eye className="w-3 h-3 text-emerald-700 ml-0.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDownloadDoc(d)}
                                className="text-slate-500 hover:text-emerald-800"
                                title="Télécharger"
                              >
                                <Download className="w-3 h-3" />
                              </button>
                              {userRole === 'admin' && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteRealisationDoc(real.id, d)}
                                  className="text-slate-400 hover:text-rose-600"
                                  title="Supprimer définitivement ce fichier"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 mt-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        Resp : <strong className="text-slate-700">{real.responsable}</strong>
                      </span>
                    </div>

                    {userRole === 'admin' && (
                      <div className="flex items-center gap-1 shrink-0">
                        <select
                          value={real.statut}
                          onChange={(e) => onUpdateRealisationStatus(real.id, e.target.value as RealisationStatus)}
                          className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 outline-hidden"
                        >
                          <option value="A_FAIRE">À faire</option>
                          <option value="EN_COURS">En cours</option>
                          <option value="TERMINE">Terminé</option>
                          <option value="ARCHIVE">Archivé</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => onEditRealisation(real)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                          title="Modifier"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteRealisation(real)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                          title="Supprimer définitivement"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: COMPTES RENDUS & DOCUMENTS */}
      {activeSubTab === 'documents' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Archives documentaires — {commDef.label}
                </h3>
                <p className="text-xs text-slate-500">
                  Catégories adaptées à la commission : {commissionCategories.join(', ')}
                </p>
              </div>

              {userRole === 'admin' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onConfigureCategories}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <FolderCog className="w-3.5 h-3.5" />
                    Configurer les catégories
                  </button>
                  <button
                    type="button"
                    onClick={onAddDocuments}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Téléverser des documents
                  </button>
                </div>
              )}
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Rechercher un fichier..."
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>

              <select
                value={docCategoryFilter}
                onChange={(e) => setDocCategoryFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-700 outline-hidden"
              >
                <option value="ALL">Toutes les catégories</option>
                {docCategoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={docYearFilter}
                onChange={(e) => setDocYearFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-700 outline-hidden"
              >
                <option value="ALL">Toutes les années</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                value={docTypeFilter}
                onChange={(e) => setDocTypeFilter(e.target.value as 'ALL' | MandatDocumentType)}
                className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-700 outline-hidden"
              >
                <option value="ALL">Tous types de fichiers</option>
                <option value="PDF">PDF</option>
                <option value="WORD">Word</option>
                <option value="EXCEL">Excel / Tableur</option>
                <option value="PRESENTATION">Présentation</option>
                <option value="IMAGE">Image</option>
                <option value="AUTRE">Autre</option>
              </select>
            </div>
          </div>

          {filteredDocuments.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-dashed border-slate-300">
              <FileText className="w-10 h-10 text-slate-400 mx-auto mb-2.5" />
              <h3 className="text-sm font-bold text-slate-800">Aucun document archivé</h3>
              <p className="text-xs text-slate-500 mt-1">
                Téléversez vos procès-verbaux, rapports et justificatifs dans cette commission.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDocuments.map((doc) => {
                const dType = inferDocumentType(doc.name, doc.type, doc.docType);
                const linkedTitle = doc.realisationId ? realisationMap.get(doc.realisationId) : undefined;
                return (
                  <div
                    key={doc.id}
                    className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-emerald-300 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {doc.category || 'Document'}
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium tabular-nums">
                          {formatDocumentDateDisplay(doc)}
                        </span>
                      </div>

                      <div className="flex items-start gap-3 mb-3">
                        <div className="p-2.5 rounded-xl bg-slate-100 text-emerald-700 shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                            {doc.name}
                          </h4>
                          <span className="text-[11px] text-slate-500 block mt-0.5 tabular-nums">
                            {dType}{doc.size ? ` · ${formatFileSize(doc.size)}` : ''}
                          </span>
                        </div>
                      </div>

                      {doc.description && (
                        <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200 mb-3 line-clamp-3">
                          {doc.description}
                        </p>
                      )}

                      {linkedTitle && (
                        <div className="flex items-center gap-1.5 text-[11px] text-emerald-800 bg-emerald-50/70 px-2.5 py-1.5 rounded-lg border border-emerald-200 mb-3">
                          <Link2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Action : {linkedTitle}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onPreviewDoc(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Consulter
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownloadDoc(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200"
                          title="Télécharger"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {userRole === 'admin' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditDocument(doc)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                            title="Modifier ou remplacer le fichier"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteDocument(doc)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                            title="Supprimer définitivement"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BILAN DE LA COMMISSION */}
      {activeSubTab === 'bilan' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Bilan de la commission — {commDef.label}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Objectifs initiaux, actions réalisées et non réalisées, difficultés, résultats et recommandations pour la transmission
              </p>
            </div>

            {userRole === 'admin' && (
              <button
                type="button"
                onClick={onEditCommissionBilan}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 whitespace-nowrap"
              >
                <Edit3 className="w-4 h-4" />
                {commBilan ? 'Modifier le bilan' : 'Rédiger le bilan'}
              </button>
            )}
          </div>

          {commBilan ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span className="px-2.5 py-1 rounded-md font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                  État : {commBilan.statut === 'VALIDE' ? 'Validé' : commBilan.statut === 'PRET' ? 'Prêt pour validation' : 'Brouillon'}
                </span>
                {commBilan.redigePar && <span>Rédigé par : <strong>{commBilan.redigePar}</strong></span>}
                {commBilan.dateBilan && <span className="tabular-nums">Date : {commBilan.dateBilan}</span>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-2">
                    <Layers className="w-4 h-4 text-slate-600" />
                    <span>Objectifs initiaux</span>
                  </div>
                  <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                    {commBilan.objectifsInitiaux || 'Non renseigné'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 mb-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Actions réalisées</span>
                  </div>
                  <p className="text-xs text-emerald-950 whitespace-pre-line leading-relaxed">
                    {commBilan.objectifsRealises || 'Non renseigné'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-800 mb-2">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span>Actions non réalisées & Difficultés</span>
                  </div>
                  <p className="text-xs text-amber-950 whitespace-pre-line leading-relaxed">
                    {[commBilan.objectifsNonRealises, commBilan.difficultes].filter(Boolean).join('\n\n') || 'Non renseigné'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200">
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-900 mb-2">
                    <TrendingUp className="w-4 h-4 text-sky-700" />
                    <span>Résultats obtenus</span>
                  </div>
                  <p className="text-xs text-sky-950 whitespace-pre-line leading-relaxed">
                    {commBilan.resultats || 'Non renseigné'}
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 mb-2">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                  <span>Recommandations pour le prochain mandat</span>
                </div>
                <p className="text-xs text-emerald-950 whitespace-pre-line leading-relaxed">
                  {commBilan.recommandationsSuivant || 'Aucune recommandation saisie pour le moment.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50">
              <FileCheck className="w-10 h-10 text-slate-400 mx-auto mb-2.5" />
              <h4 className="text-sm font-bold text-slate-800">Aucun bilan rédigé pour cette commission</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Rédigez le bilan pour préparer la clôture du mandat et transmettre vos recommandations à la prochaine équipe.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
