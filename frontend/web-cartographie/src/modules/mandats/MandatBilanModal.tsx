import React, { useState, useEffect } from 'react';
import { BilanStatus, CommissionId, Mandat, MandatBilan } from '../../types';
import { COMMISSION_MAP, COMMISSIONS, inferCommissionForRealisation } from './commissionConfig';
import { X, FileCheck, Check, Sparkles, Wand2 } from 'lucide-react';

interface MandatBilanModalProps {
  isOpen: boolean;
  mandat: Mandat;
  commission?: CommissionId | null;
  onClose: () => void;
  onSave: (bilan: MandatBilan, commission?: CommissionId) => void;
}

export const MandatBilanModal: React.FC<MandatBilanModalProps> = ({
  isOpen,
  mandat,
  commission = null,
  onClose,
  onSave
}) => {
  const [statut, setStatut] = useState<BilanStatus>('BROUILLON');
  const [objectifsInitiaux, setObjectifsInitiaux] = useState('');
  const [objectifsRealises, setObjectifsRealises] = useState('');
  const [objectifsNonRealises, setObjectifsNonRealises] = useState('');
  const [difficultes, setDifficultes] = useState('');
  const [resultats, setResultats] = useState('');
  const [recommandationsSuivant, setRecommandationsSuivant] = useState('');
  const [redigePar, setRedigePar] = useState('');
  const [dateBilan, setDateBilan] = useState('');

  const activeCommissionInfo = commission ? COMMISSION_MAP[commission] : null;

  useEffect(() => {
    if (!isOpen) return;
    const existing: MandatBilan | undefined = commission
      ? mandat.bilanParCommission?.[commission]
      : mandat.bilan;

    if (existing) {
      setStatut(existing.statut || 'BROUILLON');
      setObjectifsInitiaux(existing.objectifsInitiaux || '');
      setObjectifsRealises(existing.objectifsRealises || '');
      setObjectifsNonRealises(existing.objectifsNonRealises || '');
      setDifficultes(existing.difficultes || '');
      setResultats(existing.resultats || '');
      setRecommandationsSuivant(existing.recommandationsSuivant || '');
      setRedigePar(
        existing.redigePar ||
          (activeCommissionInfo ? `Commission ${activeCommissionInfo.label}` : 'Bureau Exécutif National')
      );
      setDateBilan(existing.dateBilan || new Date().toISOString().split('T')[0]);
    } else {
      setStatut('BROUILLON');
      setObjectifsInitiaux('');
      setObjectifsRealises('');
      setObjectifsNonRealises('');
      setDifficultes('');
      setResultats('');
      setRecommandationsSuivant('');
      setRedigePar(
        activeCommissionInfo ? `Commission ${activeCommissionInfo.label}` : 'Bureau Exécutif National'
      );
      setDateBilan(new Date().toISOString().split('T')[0]);
    }
  }, [mandat, commission, isOpen, activeCommissionInfo]);

  if (!isOpen) return null;

  const handleAutoPrefill = () => {
    if (commission) {
      const reals = (mandat.realisations || []).filter(
        (r) => inferCommissionForRealisation(r) === commission
      );
      const done = reals.filter((r) => r.statut === 'TERMINE' || r.statut === 'ARCHIVE');
      const pending = reals.filter((r) => r.statut !== 'TERMINE' && r.statut !== 'ARCHIVE');

      if (!objectifsInitiaux.trim() && reals.length > 0) {
        setObjectifsInitiaux(
          reals.map((r) => `• ${r.titre}${r.resultatsAttendus ? ` — ${r.resultatsAttendus}` : ''}`).join('\n')
        );
      }
      if (done.length > 0) {
        setObjectifsRealises(done.map((r) => `• ${r.titre}`).join('\n'));
      }
      if (pending.length > 0) {
        setObjectifsNonRealises(
          pending
            .map((r) => `• ${r.titre} (${r.statut === 'EN_COURS' ? 'En cours' : 'À faire'})`)
            .join('\n')
        );
      }
      const indicators = reals
        .filter((r) => r.indicateurs)
        .map((r) => `• ${r.titre} : ${r.indicateurs}`);
      if (indicators.length > 0) {
        setResultats(indicators.join('\n'));
      }
    } else {
      // Global synthesis from the 3 commission bilans
      const commBilans = COMMISSIONS.map((c) => ({
        comm: c,
        bilan: mandat.bilanParCommission?.[c.id]
      })).filter((x) => x.bilan);

      if (commBilans.length > 0) {
        setObjectifsInitiaux(
          commBilans
            .filter((x) => x.bilan?.objectifsInitiaux)
            .map((x) => `[${x.comm.label}]\n${x.bilan?.objectifsInitiaux}`)
            .join('\n\n')
        );
        setObjectifsRealises(
          commBilans
            .filter((x) => x.bilan?.objectifsRealises)
            .map((x) => `[${x.comm.label}]\n${x.bilan?.objectifsRealises}`)
            .join('\n\n')
        );
        setObjectifsNonRealises(
          commBilans
            .filter((x) => x.bilan?.objectifsNonRealises)
            .map((x) => `[${x.comm.label}]\n${x.bilan?.objectifsNonRealises}`)
            .join('\n\n')
        );
        setDifficultes(
          commBilans
            .filter((x) => x.bilan?.difficultes)
            .map((x) => `[${x.comm.label}]\n${x.bilan?.difficultes}`)
            .join('\n\n')
        );
        setResultats(
          commBilans
            .filter((x) => x.bilan?.resultats)
            .map((x) => `[${x.comm.label}]\n${x.bilan?.resultats}`)
            .join('\n\n')
        );
        setRecommandationsSuivant(
          commBilans
            .filter((x) => x.bilan?.recommandationsSuivant)
            .map((x) => `[${x.comm.label}]\n${x.bilan?.recommandationsSuivant}`)
            .join('\n\n')
        );
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(
      {
        commission: commission || undefined,
        statut,
        objectifsInitiaux,
        objectifsRealises,
        objectifsNonRealises,
        difficultes,
        resultats,
        recommandationsSuivant,
        redigePar,
        dateBilan
      },
      commission || undefined
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto relative">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <FileCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {activeCommissionInfo
                  ? `Bilan de la commission — ${activeCommissionInfo.label}`
                  : `Bilan global du mandat — ${mandat.intitule}`}
              </h3>
              <p className="text-xs text-slate-500">
                {activeCommissionInfo
                  ? `${mandat.intitule} · Synthèse pour la transmission au prochain mandat`
                  : 'Synthèse consolidée des trois commissions pour le passage de relais'}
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
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3">
            <span className="text-xs text-slate-600">
              {commission
                ? 'Pré-remplir automatiquement à partir des actions enregistrées de la commission.'
                : 'Consolider automatiquement à partir des bilans des trois commissions.'}
            </span>
            <button
              type="button"
              onClick={handleAutoPrefill}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold hover:bg-emerald-50 whitespace-nowrap"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Pré-remplir
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rédigé par
              </label>
              <input
                type="text"
                value={redigePar}
                onChange={(e) => setRedigePar(e.target.value)}
                placeholder="Responsable / Bureau"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date du bilan
              </label>
              <input
                type="date"
                value={dateBilan}
                onChange={(e) => setDateBilan(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                État de préparation
              </label>
              <select
                value={statut}
                onChange={(e) => setStatut(e.target.value as BilanStatus)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              >
                <option value="BROUILLON">Brouillon</option>
                <option value="PRET">Prêt pour validation</option>
                <option value="VALIDE">Validé par le bureau</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              1. Objectifs initiaux
            </label>
            <textarea
              rows={3}
              value={objectifsInitiaux}
              onChange={(e) => setObjectifsInitiaux(e.target.value)}
              placeholder="Quels étaient les objectifs fixés en début de mandat ?"
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-emerald-800 mb-1">
                2. Actions réalisées
              </label>
              <textarea
                rows={4}
                value={objectifsRealises}
                onChange={(e) => setObjectifsRealises(e.target.value)}
                placeholder="Projets menés à terme, événements, livrables..."
                className="w-full px-3.5 py-2 bg-emerald-50/40 border border-emerald-300 rounded-xl text-xs text-emerald-950 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-amber-800 mb-1">
                3. Actions non réalisées / reportées
              </label>
              <textarea
                rows={4}
                value={objectifsNonRealises}
                onChange={(e) => setObjectifsNonRealises(e.target.value)}
                placeholder="Actions restées en attente ou reportées au mandat suivant..."
                className="w-full px-3.5 py-2 bg-amber-50/40 border border-amber-300 rounded-xl text-xs text-amber-950 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              4. Difficultés rencontrées
            </label>
            <textarea
              rows={2}
              value={difficultes}
              onChange={(e) => setDifficultes(e.target.value)}
              placeholder="Freins organisationnels, logistiques, financiers ou humains..."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              5. Résultats obtenus & indicateurs
            </label>
            <textarea
              rows={2}
              value={resultats}
              onChange={(e) => setResultats(e.target.value)}
              placeholder="Chiffres clés, impact constaté, retours des membres..."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 mb-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>6. Recommandations pour le prochain mandat</span>
            </label>
            <textarea
              rows={3}
              value={recommandationsSuivant}
              onChange={(e) => setRecommandationsSuivant(e.target.value)}
              placeholder="Points de vigilance, chantiers prioritaires à reprendre et bonnes pratiques..."
              className="w-full px-3.5 py-2 bg-white border border-emerald-300 rounded-xl text-xs text-emerald-950 focus:ring-2 focus:ring-emerald-500 outline-hidden"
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
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 shadow-xs transition-colors"
            >
              <Check className="w-4 h-4" />
              Enregistrer le bilan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
