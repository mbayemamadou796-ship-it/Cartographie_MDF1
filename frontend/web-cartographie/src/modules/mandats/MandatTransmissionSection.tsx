import React from 'react';
import { CommissionId, Mandat, MandatCloture, UserRole } from '../../types';
import { COMMISSIONS, inferCommissionForDocument, inferCommissionForRealisation } from './commissionConfig';
import { MandatService } from '../../services/mandatService';
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  Circle,
  Edit3,
  FileCheck,
  History,
  Lock,
  RefreshCw,
  Sparkles
} from 'lucide-react';

interface MandatTransmissionSectionProps {
  mandat: Mandat;
  allMandats: Mandat[];
  userRole: UserRole;
  onSelectMandat: (mandatId: string) => void;
  onSelectCommission: (commission: CommissionId, subTab?: 'realisations' | 'documents' | 'bilan') => void;
  onEditCommissionBilan: (commission: CommissionId) => void;
  onEditGlobalBilan: () => void;
  onSyncGlobalFromCommissions: () => void;
  onToggleChecklist: (updates: Partial<MandatCloture>) => void;
  onRequestCloseMandat: () => void;
}

export const MandatTransmissionSection: React.FC<MandatTransmissionSectionProps> = ({
  mandat,
  allMandats,
  userRole,
  onSelectMandat,
  onSelectCommission,
  onEditCommissionBilan,
  onEditGlobalBilan,
  onSyncGlobalFromCommissions,
  onToggleChecklist,
  onRequestCloseMandat
}) => {
  const commissionSummaries = COMMISSIONS.map((comm) => {
    const reals = (mandat.realisations || []).filter((r) => inferCommissionForRealisation(r) === comm.id);
    const docs = (mandat.documents || []).filter((d) => inferCommissionForDocument(d) === comm.id);
    const doneCount = reals.filter((r) => r.statut === 'TERMINE' || r.statut === 'ARCHIVE').length;
    const pct = reals.length > 0 ? Math.round((doneCount / reals.length) * 100) : 0;
    const bilan = mandat.bilanParCommission?.[comm.id];
    const hasBilanContent = Boolean(
      bilan &&
        (bilan.objectifsInitiaux ||
          bilan.objectifsRealises ||
          bilan.resultats ||
          bilan.recommandationsSuivant)
    );
    const isReady = bilan?.statut === 'PRET' || bilan?.statut === 'VALIDE';

    return {
      comm,
      realsCount: reals.length,
      doneCount,
      pct,
      docsCount: docs.length,
      bilan,
      hasBilanContent,
      isReady
    };
  });

  const totalReals = commissionSummaries.reduce((acc, s) => acc + s.realsCount, 0);
  const totalDone = commissionSummaries.reduce((acc, s) => acc + s.doneCount, 0);
  const totalDocs = commissionSummaries.reduce((acc, s) => acc + s.docsCount, 0);
  const globalPct = totalReals > 0 ? Math.round((totalDone / totalReals) * 100) : 0;

  const liveSyncedGlobal = MandatService.buildSyncedGlobalBilan(mandat);
  const displayGlobalBilan = {
    objectifsInitiaux: mandat.bilan?.objectifsInitiaux || liveSyncedGlobal.objectifsInitiaux,
    objectifsRealises: mandat.bilan?.objectifsRealises || liveSyncedGlobal.objectifsRealises,
    objectifsNonRealises: mandat.bilan?.objectifsNonRealises || liveSyncedGlobal.objectifsNonRealises,
    difficultes: mandat.bilan?.difficultes || liveSyncedGlobal.difficultes,
    resultats: mandat.bilan?.resultats || liveSyncedGlobal.resultats,
    recommandationsSuivant: mandat.bilan?.recommandationsSuivant || liveSyncedGlobal.recommandationsSuivant,
    statut: mandat.bilan?.statut || liveSyncedGlobal.statut
  };

  const allCommBilansReady = commissionSummaries.every((s) => s.isReady);
  const cloture = mandat.cloture || {};
  const isArchived = mandat.statut === 'ARCHIVE' || Boolean(cloture.estCloture);

  const archivedHistory = allMandats.filter(
    (m) => m.id !== mandat.id && (m.statut === 'ARCHIVE' || m.statut === 'TERMINE')
  );

  const step1Done = allCommBilansReady;
  const step2Done = Boolean(cloture.realisationsVerifiees && cloture.documentsVerifies);
  const step3Done = Boolean(cloture.bilansConsultes && displayGlobalBilan.recommandationsSuivant);

  return (
    <div className="space-y-6">
      {/* Guided Closure & Transmission Workflow */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Bilan global & Transmission — {mandat.intitule}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Synchronisé en direct avec Secrétariat et Communication, Sociale et Finance et Da3wa
            </p>
          </div>

          {isArchived ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-300 whitespace-nowrap">
              <Lock className="w-3.5 h-3.5" />
              Mandat clôturé et archivé{cloture.dateCloture ? ` · ${cloture.dateCloture}` : ''}
            </span>
          ) : (
            userRole === 'admin' && (
              <button
                type="button"
                onClick={onRequestCloseMandat}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 whitespace-nowrap"
              >
                <Archive className="w-4 h-4" />
                Clôturer et archiver le mandat
              </button>
            )
          )}
        </div>

        {/* Live Synchronized Aggregated Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xl font-bold text-slate-900 tabular-nums">{totalDone} / {totalReals}</div>
            <div className="text-[11px] text-slate-600 mt-0.5">Actions réalisées ({globalPct}%)</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xl font-bold text-slate-900 tabular-nums">{totalDocs}</div>
            <div className="text-[11px] text-slate-600 mt-0.5">Documents archivés</div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              {commissionSummaries.filter((s) => s.isReady).length} / 3
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">Bilans commissions prêts</div>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <div className="text-sm font-bold text-emerald-900 mt-1">
              {displayGlobalBilan.statut === 'VALIDE'
                ? 'Validé'
                : displayGlobalBilan.statut === 'PRET'
                ? 'Prêt pour clôture'
                : 'En cours de consolidation'}
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5">Statut du bilan global</div>
          </div>
        </div>

        {/* 4 Steps Checklist */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className={`p-4 rounded-xl border ${step1Done ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-1">
              {step1Done ? <CheckCircle2 className="w-4 h-4 text-emerald-700" /> : <Circle className="w-4 h-4 text-slate-400" />}
              <span>1. Bilans des commissions</span>
            </div>
            <p className="text-[11px] text-slate-600 tabular-nums">
              {commissionSummaries.filter((s) => s.isReady).length} / 3 commissions ont un bilan prêt ou validé.
            </p>
          </div>

          <button
            type="button"
            disabled={userRole !== 'admin' || isArchived}
            onClick={() =>
              onToggleChecklist({
                realisationsVerifiees: !cloture.realisationsVerifiees,
                documentsVerifies: !cloture.documentsVerifies
              })
            }
            className={`p-4 rounded-xl border text-left transition-colors ${
              step2Done ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200 hover:border-emerald-300'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-1">
              {step2Done ? <CheckCircle2 className="w-4 h-4 text-emerald-700" /> : <Circle className="w-4 h-4 text-slate-400" />}
              <span>2. Vérification actions & docs</span>
            </div>
            <p className="text-[11px] text-slate-600">
              {step2Done ? 'Réalisations et pièces justificatives vérifiées.' : 'Cliquer pour confirmer la vérification.'}
            </p>
          </button>

          <button
            type="button"
            disabled={userRole !== 'admin' || isArchived}
            onClick={() => onToggleChecklist({ bilansConsultes: !cloture.bilansConsultes })}
            className={`p-4 rounded-xl border text-left transition-colors ${
              step3Done ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200 hover:border-emerald-300'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-1">
              {step3Done ? <CheckCircle2 className="w-4 h-4 text-emerald-700" /> : <Circle className="w-4 h-4 text-slate-400" />}
              <span>3. Synthèse du bureau</span>
            </div>
            <p className="text-[11px] text-slate-600">
              {cloture.bilansConsultes ? 'Les 3 bilans ont été examinés par le bureau.' : 'Cliquer après relecture des 3 bilans.'}
            </p>
          </button>

          <div className={`p-4 rounded-xl border ${isArchived ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 mb-1">
              {isArchived ? <CheckCircle2 className="w-4 h-4 text-emerald-700" /> : <Circle className="w-4 h-4 text-slate-400" />}
              <span>4. Clôture & Archivage</span>
            </div>
            <p className="text-[11px] text-slate-600">
              {isArchived ? 'Archivé et prêt pour transmission.' : 'Disponible dès vérification des étapes.'}
            </p>
          </div>
        </div>

        {/* 3 Commission Bilans Synthesis */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2">
          {commissionSummaries.map(({ comm, realsCount, doneCount, pct, docsCount, bilan, hasBilanContent }) => (
            <div key={comm.id} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between bg-slate-50/50">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{comm.label}</span>
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                    bilan?.statut === 'VALIDE'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : bilan?.statut === 'PRET'
                      ? 'bg-sky-50 text-sky-800 border-sky-200'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}>
                    {bilan?.statut === 'VALIDE' ? 'Validé' : bilan?.statut === 'PRET' ? 'Prêt' : hasBilanContent ? 'Brouillon' : 'À rédiger'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>{doneCount}/{realsCount} actions · {docsCount} doc(s)</span>
                    <span className="font-semibold text-slate-700">{pct}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="bg-white rounded-lg border border-slate-200 p-3 text-xs text-slate-700 space-y-2">
                  <div>
                    <span className="font-semibold text-slate-900 block mb-0.5">Actions réalisées :</span>
                    <p className="line-clamp-2 text-[11px] text-slate-600 whitespace-pre-line">
                      {bilan?.objectifsRealises || 'Aucune action clôturée'}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100">
                    <span className="font-semibold text-slate-900 block mb-0.5">Résultats :</span>
                    <p className="line-clamp-2 text-[11px] text-slate-600 whitespace-pre-line">
                      {bilan?.resultats || 'Non renseigné'}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100">
                    <span className="font-semibold text-emerald-800 block mb-0.5">Recommandations :</span>
                    <p className="line-clamp-2 text-[11px] text-emerald-950 whitespace-pre-line">
                      {bilan?.recommandationsSuivant || 'Aucune recommandation saisie'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                {userRole === 'admin' && (
                  <button
                    type="button"
                    onClick={() => onEditCommissionBilan(comm.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Éditer le bilan</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectCommission(comm.id, 'bilan')}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <span>Voir</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bureau Global Synthesis Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Synthèse globale du bureau & Recommandations transmises
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Consolidation automatique à partir des bilans des trois commissions
            </p>
          </div>
          {userRole === 'admin' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onSyncGlobalFromCommissions}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Resynchroniser
              </button>
              <button
                type="button"
                onClick={onEditGlobalBilan}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 whitespace-nowrap"
              >
                <Edit3 className="w-4 h-4" />
                Rédiger / Modifier la synthèse globale
              </button>
            </div>
          )}
        </div>

        {displayGlobalBilan.objectifsInitiaux ||
        displayGlobalBilan.objectifsRealises ||
        displayGlobalBilan.resultats ||
        displayGlobalBilan.recommandationsSuivant ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-bold text-slate-800 mb-1.5">Objectifs & Actions réalisées</div>
              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                {displayGlobalBilan.objectifsRealises || displayGlobalBilan.objectifsInitiaux || 'Non renseigné'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200">
              <div className="text-xs font-bold text-amber-900 mb-1.5">Difficultés & Points reportés</div>
              <p className="text-xs text-amber-950 whitespace-pre-line leading-relaxed">
                {[displayGlobalBilan.objectifsNonRealises, displayGlobalBilan.difficultes].filter(Boolean).join('\n\n') || 'Non renseigné'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200">
              <div className="text-xs font-bold text-sky-900 mb-1.5">Résultats & Impact</div>
              <p className="text-xs text-sky-950 whitespace-pre-line leading-relaxed">
                {displayGlobalBilan.resultats || 'Non renseigné'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 mb-1.5">
                <Sparkles className="w-4 h-4 text-emerald-700" />
                <span>Recommandations clés pour le mandat suivant</span>
              </div>
              <p className="text-xs text-emerald-950 whitespace-pre-line leading-relaxed">
                {displayGlobalBilan.recommandationsSuivant || 'Aucune recommandation saisie.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50">
            <FileCheck className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-700">
              La synthèse globale sera alimentée automatiquement dès la saisie des bilans de commission.
            </p>
          </div>
        )}
      </div>

      {/* Transmission History & Archived Mandats */}
      {archivedHistory.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-700" />
            <h3 className="text-base font-bold text-slate-900">
              Archives & Recommandations des mandats précédents
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {archivedHistory.map((arch) => (
              <div key={arch.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{arch.intitule}</h4>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {arch.dateDebut} — {arch.dateFin} · {(arch.realisations || []).length} réalisations · {(arch.documents || []).length} documents
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectMandat(arch.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                  >
                    Consulter
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                {arch.bilan?.recommandationsSuivant && (
                  <p className="text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200 leading-relaxed whitespace-pre-line">
                    <strong className="text-emerald-800">Transmission : </strong>
                    {arch.bilan.recommandationsSuivant}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
