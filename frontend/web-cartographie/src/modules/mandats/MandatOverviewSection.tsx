import React, { useMemo, useState } from 'react';
import {
  CommissionId,
  Mandat,
  MandatDocument,
  MandatDocumentType,
  UserRole
} from '../../types';
import {
  COMMISSION_MAP,
  COMMISSIONS,
  formatDocumentDateDisplay,
  getDocumentYear,
  inferCommissionForDocument,
  inferCommissionForRealisation,
  inferDocumentType
} from './commissionConfig';
import { formatFileSize } from '../../utils/attachmentStorage';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderCog,
  Plus,
  Search,
  Trash2
} from 'lucide-react';

interface MandatOverviewSectionProps {
  mandat: Mandat;
  userRole: UserRole;
  commissionCategories: Record<CommissionId, string[]>;
  onSelectCommission: (commission: CommissionId, subTab?: 'realisations' | 'documents' | 'bilan') => void;
  onOpenTransmission: () => void;
  onAddDocument: () => void;
  onConfigureCategories: () => void;
  onPreviewDoc: (doc: MandatDocument) => void;
  onDownloadDoc: (doc: MandatDocument) => void;
  onEditDoc: (doc: MandatDocument) => void;
  onDeleteDoc: (doc: MandatDocument) => void;
}

const DOC_TYPE_OPTIONS: Array<{ value: 'ALL' | MandatDocumentType; label: string }> = [
  { value: 'ALL', label: 'Tous les types' },
  { value: 'PDF', label: 'PDF' },
  { value: 'WORD', label: 'Word' },
  { value: 'EXCEL', label: 'Tableur / Excel' },
  { value: 'PRESENTATION', label: 'Présentation' },
  { value: 'IMAGE', label: 'Image' },
  { value: 'AUTRE', label: 'Autre' }
];

export const MandatOverviewSection: React.FC<MandatOverviewSectionProps> = ({
  mandat,
  userRole,
  commissionCategories,
  onSelectCommission,
  onOpenTransmission,
  onAddDocument,
  onConfigureCategories,
  onPreviewDoc,
  onDownloadDoc,
  onEditDoc,
  onDeleteDoc
}) => {
  const [docSearch, setDocSearch] = useState('');
  const [docCommissionFilter, setDocCommissionFilter] = useState<'ALL' | CommissionId>('ALL');
  const [docCategoryFilter, setDocCategoryFilter] = useState<string>('ALL');
  const [docYearFilter, setDocYearFilter] = useState<string>('ALL');
  const [docTypeFilter, setDocTypeFilter] = useState<'ALL' | MandatDocumentType>('ALL');

  const realisations = mandat.realisations || [];
  const mandatDocuments = mandat.documents || [];
  const documents = useMemo(() => {
    const fromReals = realisations.flatMap((r) =>
      (r.documents || []).map((d) => ({
        ...d,
        commission: d.commission || inferCommissionForRealisation(r),
        realisationId: d.realisationId || r.id,
        __fromRealisationId: r.id
      }))
    );
    const mandatDocIds = new Set(mandatDocuments.map((d) => d.id));
    const uniqueFromReals = fromReals.filter((d) => !mandatDocIds.has(d.id));
    return [...mandatDocuments.map((d) => ({ ...d, __fromRealisationId: undefined as string | undefined })), ...uniqueFromReals];
  }, [mandatDocuments, realisations]);

  const totalRealisations = realisations.length;
  const completedActions = realisations.filter(
    (r) => r.statut === 'TERMINE' || r.statut === 'ARCHIVE'
  ).length;
  const inProgressActions = realisations.filter((r) => r.statut === 'EN_COURS').length;
  const todoActions = realisations.filter((r) => r.statut === 'A_FAIRE').length;
  const globalRate = totalRealisations > 0 ? Math.round((completedActions / totalRealisations) * 100) : 0;

  const commissionStats = useMemo(() => {
    return COMMISSIONS.map((comm) => {
      const commReals = realisations.filter((r) => inferCommissionForRealisation(r) === comm.id);
      const commDocs = documents.filter((d) => inferCommissionForDocument(d) === comm.id);
      const done = commReals.filter((r) => r.statut === 'TERMINE' || r.statut === 'ARCHIVE').length;
      const inProg = commReals.filter((r) => r.statut === 'EN_COURS').length;
      const todo = commReals.filter((r) => r.statut === 'A_FAIRE').length;
      const pct = commReals.length > 0 ? Math.round((done / commReals.length) * 100) : 0;
      const bilan = mandat.bilanParCommission?.[comm.id];
      const bilanStatus = bilan?.statut || (bilan?.dateBilan ? 'PRET' : undefined);

      return {
        comm,
        totalReals: commReals.length,
        done,
        inProg,
        todo,
        pct,
        totalDocs: commDocs.length,
        bilanStatus
      };
    });
  }, [realisations, documents, mandat.bilanParCommission]);

  const readyBilansCount = commissionStats.filter(
    (s) => s.bilanStatus === 'PRET' || s.bilanStatus === 'VALIDE'
  ).length;

  // Dynamic category choices depending on selected commission filter
  const availableCategoryChoices = useMemo(() => {
    if (docCommissionFilter !== 'ALL') {
      return commissionCategories[docCommissionFilter] || [];
    }
    const set = new Set<string>();
    COMMISSIONS.forEach((c) => (commissionCategories[c.id] || []).forEach((cat) => set.add(cat)));
    documents.forEach((d) => {
      if (d.category) set.add(d.category);
    });
    return Array.from(set);
  }, [docCommissionFilter, commissionCategories, documents]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    documents.forEach((d) => years.add(getDocumentYear(d)));
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    return documents.filter((d) => {
      const comm = inferCommissionForDocument(d);
      const dType = inferDocumentType(d.name, d.type, d.docType);
      const year = getDocumentYear(d);

      if (docCommissionFilter !== 'ALL' && comm !== docCommissionFilter) return false;
      if (docCategoryFilter !== 'ALL' && d.category !== docCategoryFilter) return false;
      if (docYearFilter !== 'ALL' && year !== docYearFilter) return false;
      if (docTypeFilter !== 'ALL' && dType !== docTypeFilter) return false;

      if (docSearch.trim()) {
        const q = docSearch.toLowerCase();
        const matchName = d.name.toLowerCase().includes(q);
        const matchDesc = (d.description || '').toLowerCase().includes(q);
        const matchCat = (d.category || '').toLowerCase().includes(q);
        if (!matchName && !matchDesc && !matchCat) return false;
      }
      return true;
    });
  }, [documents, docCommissionFilter, docCategoryFilter, docYearFilter, docTypeFilter, docSearch]);

  const realisationMap = useMemo(() => {
    const map = new Map<string, string>();
    realisations.forEach((r) => map.set(r.id, r.titre));
    return map;
  }, [realisations]);

  const getBilanBadge = (status?: string) => {
    if (status === 'VALIDE') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" />
          Bilan validé
        </span>
      );
    }
    if (status === 'PRET') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sky-50 text-sky-800 border border-sky-200">
          Bilan prêt
        </span>
      );
    }
    if (status === 'BROUILLON') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          Bilan en brouillon
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
        Bilan à rédiger
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Global Dashboard Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Tableau de bord — {mandat.intitule}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Indicateurs calculés en temps réel à partir des réalisations, documents et bilans des trois commissions
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenTransmission}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <span>Bilan global & Transmission ({readyBilansCount}/3 bilans prêts)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 4 Key KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{totalRealisations}</div>
            <div className="text-xs font-medium text-slate-600 mt-1">Réalisations globales</div>
            <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
              {completedActions} terminées · {inProgressActions} en cours · {todoActions} à faire
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{documents.length}</div>
            <div className="text-xs font-medium text-slate-600 mt-1">Documents archivés</div>
            <div className="text-[11px] text-slate-500 mt-1">
              Classés par commission et catégorie
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <div className="text-2xl font-bold text-emerald-900 tabular-nums">
              {completedActions}
              <span className="text-sm font-semibold text-emerald-700 ml-1.5">({globalRate}%)</span>
            </div>
            <div className="text-xs font-medium text-emerald-800 mt-1">Actions terminées</div>
            <div className="text-[11px] text-emerald-700 mt-1">
              Taux d'avancement global du mandat
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-2xl font-bold text-slate-900 tabular-nums">3</div>
            <div className="text-xs font-medium text-slate-600 mt-1">Commissions suivies</div>
            <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
              {readyBilansCount} / 3 bilans prêts ou validés
            </div>
          </div>
        </div>

        {/* Suivi par commission */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Suivi par commission</h3>
            <span className="text-xs text-slate-500">Cliquez sur une commission pour ouvrir son espace</span>
          </div>

          <div className="space-y-3">
            {commissionStats.map(({ comm, totalReals, done, inProg, todo, pct, totalDocs, bilanStatus }) => (
              <div
                key={comm.id}
                onClick={() => onSelectCommission(comm.id, 'realisations')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCommission(comm.id, 'realisations');
                  }
                }}
                className="p-4 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/20 transition-all cursor-pointer group"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-bold text-slate-900 group-hover:text-emerald-900">
                      {comm.label}
                    </span>
                    {getBilanBadge(bilanStatus)}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
                    <span>
                      {done}/{totalReals} actions · {totalDocs} doc(s)
                    </span>
                    <span className="font-bold text-slate-900">{pct}%</span>
                  </div>
                </div>

                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 text-[11px] text-slate-500">
                  <span className="tabular-nums">
                    Terminées : {done} · En cours : {inProg} · À faire : {todo}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 group-hover:translate-x-0.5 transition-transform">
                    Ouvrir l'espace
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Global Searchable Document Archive across the 3 Commissions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Recherche documentaire transversale
            </h3>
            <p className="text-xs text-slate-500">
              Consultez, filtrez et retrouvez l'ensemble des documents du mandat sur les trois commissions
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
                Catégories
              </button>
              <button
                type="button"
                onClick={onAddDocument}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Ajouter des documents
              </button>
            </div>
          )}
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher un document..."
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <select
            value={docCommissionFilter}
            onChange={(e) => {
              setDocCommissionFilter(e.target.value as 'ALL' | CommissionId);
              setDocCategoryFilter('ALL');
            }}
            className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-700 outline-hidden"
          >
            <option value="ALL">Toutes les commissions</option>
            {COMMISSIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={docCategoryFilter}
            onChange={(e) => setDocCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-700 outline-hidden"
          >
            <option value="ALL">Toutes les catégories</option>
            {availableCategoryChoices.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={docYearFilter}
              onChange={(e) => setDocYearFilter(e.target.value)}
              className="px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-700 outline-hidden"
            >
              <option value="ALL">Année</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value as 'ALL' | MandatDocumentType)}
              className="px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-700 outline-hidden"
            >
              {DOC_TYPE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Documents Table / List */}
        {filteredDocuments.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50">
            <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-700">Aucun document trouvé pour ces critères</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {filteredDocuments.map((doc) => {
              const comm = inferCommissionForDocument(doc);
              const commDef = COMMISSION_MAP[comm];
              const dType = inferDocumentType(doc.name, doc.type, doc.docType);
              const linkedTitle = doc.realisationId ? realisationMap.get(doc.realisationId) : undefined;

              return (
                <div
                  key={doc.id}
                  className="p-3.5 bg-white hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate max-w-md">
                        {doc.name}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${commDef.accentBg} ${commDef.accentText} ${commDef.accentBorder}`}>
                        {commDef.shortLabel}
                      </span>
                      {doc.category && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                          {doc.category}
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-slate-500">
                        {dType}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>Date : {formatDocumentDateDisplay(doc)}</span>
                      {doc.size && <span className="tabular-nums">· {formatFileSize(doc.size)}</span>}
                      {linkedTitle && <span className="text-emerald-700">· Action : {linkedTitle}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPreviewDoc(doc)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Consulter
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownloadDoc(doc)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Télécharger
                    </button>
                    {userRole === 'admin' && !doc.__fromRealisationId && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditDoc(doc)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                          title="Modifier ou remplacer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDoc(doc)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                          title="Supprimer définitivement"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
