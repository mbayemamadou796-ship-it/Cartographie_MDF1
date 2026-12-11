import React, { useState, useEffect, useMemo } from 'react';
import { AppUser, Mandat, MandatBureau, MandatStatus } from '../../types';
import {
  buildResponsablesFromBureau,
  COMMISSIONS,
  normalizeMandatBureau,
  resolveMandatBureau
} from './commissionConfig';
import { X, Landmark, Check, History, Plus, Users, Trash2 } from 'lucide-react';

interface MandatFormModalProps {
  isOpen: boolean;
  mandatToEdit: Mandat | null;
  availableMandats?: Mandat[];
  users?: AppUser[];
  onClose: () => void;
  onSave: (mandat: Omit<Mandat, 'id' | 'createdAt' | 'realisations' | 'documents'> & { id?: string }) => void;
}

type AdjointFieldKey = 'secretaireGeneraleAdjoints' | 'socialeFinanceAdjoints' | 'da3waAdjoints';

const EMPTY_BUREAU: MandatBureau = {
  amir: '',
  viceAmir: '',
  secretaireGenerale: '',
  secretaireGeneraleAdjoints: [],
  amirSocialeFinance: '',
  socialeFinanceAdjoints: [],
  amirDa3wa: '',
  da3waAdjoints: []
};

export const MandatFormModal: React.FC<MandatFormModalProps> = ({
  isOpen,
  mandatToEdit,
  availableMandats = [],
  users = [],
  onClose,
  onSave
}) => {
  const [intitule, setIntitule] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [description, setDescription] = useState('');
  const [bureau, setBureau] = useState<MandatBureau>(EMPTY_BUREAU);
  const [statut, setStatut] = useState<MandatStatus>('EN_COURS');
  const [mandatSourceId, setMandatSourceId] = useState<string>('');

  const transmittableMandats = useMemo(
    () =>
      availableMandats.filter(
        (m) =>
          m.id !== mandatToEdit?.id &&
          (m.statut === 'ARCHIVE' || m.statut === 'TERMINE') &&
          (Boolean(m.bilan?.recommandationsSuivant) ||
            COMMISSIONS.some((c) => Boolean(m.bilanParCommission?.[c.id]?.recommandationsSuivant)))
      ),
    [availableMandats, mandatToEdit]
  );

  const userSuggestions = useMemo(() => {
    const names = new Set<string>();
    users.forEach((u) => {
      const full = `${u.prenom || ''} ${u.nom || ''}`.trim() || u.name || '';
      if (full) names.add(full);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'fr'));
  }, [users]);

  useEffect(() => {
    if (mandatToEdit) {
      setIntitule(mandatToEdit.intitule);
      setDateDebut(mandatToEdit.dateDebut);
      setDateFin(mandatToEdit.dateFin);
      setDescription(mandatToEdit.description);
      setBureau(resolveMandatBureau(mandatToEdit));
      setStatut(mandatToEdit.statut);
      setMandatSourceId(mandatToEdit.cloture?.mandatSourceId || '');
    } else {
      setIntitule('Mandat MDF 2027 — 2028');
      setDateDebut('2027-01-01');
      setDateFin('2028-12-31');
      setDescription('');
      setBureau({
        amir: '',
        viceAmir: '',
        secretaireGenerale: '',
        secretaireGeneraleAdjoints: [''],
        amirSocialeFinance: '',
        socialeFinanceAdjoints: [''],
        amirDa3wa: '',
        da3waAdjoints: ['']
      });
      setStatut('EN_PREPARATION');
      setMandatSourceId('');
    }
  }, [mandatToEdit, isOpen]);

  if (!isOpen) return null;

  const handleAddAdjoint = (field: AdjointFieldKey) => {
    setBureau((prev) => ({
      ...prev,
      [field]: [...(prev[field] || []), '']
    }));
  };

  const handleChangeAdjoint = (field: AdjointFieldKey, idx: number, value: string) => {
    setBureau((prev) => {
      const nextList = [...(prev[field] || [])];
      nextList[idx] = value;
      return { ...prev, [field]: nextList };
    });
  };

  const handleRemoveAdjoint = (field: AdjointFieldKey, idx: number) => {
    setBureau((prev) => ({
      ...prev,
      [field]: (prev[field] || []).filter((_, i) => i !== idx)
    }));
  };

  const handleImportRecommendations = (sourceId: string) => {
    setMandatSourceId(sourceId);
    const source = availableMandats.find((m) => m.id === sourceId);
    if (!source) return;

    const lines: string[] = [];
    if (source.bilan?.recommandationsSuivant) {
      lines.push(`Recommandations générales (${source.intitule}) :`);
      lines.push(source.bilan.recommandationsSuivant);
    }
    COMMISSIONS.forEach((c) => {
      const rec = source.bilanParCommission?.[c.id]?.recommandationsSuivant;
      if (rec) {
        lines.push(`${c.label} : ${rec}`);
      }
    });

    if (lines.length > 0) {
      const inheritedBlock = lines.join('\n');
      setDescription((prev) =>
        prev.trim() ? `${prev.trim()}\n\n--- Transmission ---\n${inheritedBlock}` : inheritedBlock
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intitule.trim()) return;

    const normalizedBureau = normalizeMandatBureau(bureau);
    const responsables = buildResponsablesFromBureau(normalizedBureau);
    const sourceMandat = availableMandats.find((m) => m.id === mandatSourceId);

    onSave({
      id: mandatToEdit ? mandatToEdit.id : undefined,
      intitule: intitule.trim(),
      dateDebut,
      dateFin,
      description: description.trim(),
      bureau: normalizedBureau,
      responsables,
      statut,
      cloture: {
        ...(mandatToEdit?.cloture || {}),
        mandatSourceId: mandatSourceId || undefined,
        mandatSourceIntitule: sourceMandat?.intitule
      }
    });
  };

  const renderCommissionSection = (
    title: string,
    headLabel: string,
    headValue: string,
    onChangeHead: (val: string) => void,
    adjointsField: AdjointFieldKey,
    headPlaceholder: string
  ) => {
    const adjoints = bureau[adjointsField] || [];
    return (
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-900">{title}</span>
          <button
            type="button"
            onClick={() => handleAddAdjoint(adjointsField)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50 hover:border-emerald-300 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3 h-3" />
            Ajouter un adjoint
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              {headLabel}
            </label>
            <input
              type="text"
              list="mdf-bureau-members-list"
              placeholder={headPlaceholder}
              value={headValue}
              onChange={(e) => onChangeHead(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-semibold text-slate-600">
              Adjoint(e)s ({adjoints.length})
            </label>
            {adjoints.length === 0 ? (
              <p className="text-[11px] text-slate-400 italic py-1.5">
                Aucun adjoint renseigné. Cliquez sur « Ajouter un adjoint ».
              </p>
            ) : (
              <div className="space-y-2">
                {adjoints.map((adj, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      list="mdf-bureau-members-list"
                      placeholder={`Nom de l'adjoint(e) ${idx + 1}`}
                      value={adj}
                      onChange={(e) => handleChangeAdjoint(adjointsField, idx, e.target.value)}
                      className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveAdjoint(adjointsField, idx)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                      title="Retirer cet adjoint"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto relative">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {mandatToEdit ? 'Modifier le mandat' : 'Créer un nouveau mandat'}
              </h3>
              <p className="text-xs text-slate-500">
                Définissez la période, la composition du bureau et les orientations du mandat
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

        <datalist id="mdf-bureau-members-list">
          {userSuggestions.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Intitulé du mandat *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Mandat MDF 2027 — 2028"
                value={intitule}
                onChange={(e) => setIntitule(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Statut du mandat *
              </label>
              <select
                value={statut}
                onChange={(e) => setStatut(e.target.value as MandatStatus)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              >
                <option value="EN_PREPARATION">En préparation</option>
                <option value="EN_COURS">En cours (Actif)</option>
                <option value="TERMINE">Terminé</option>
                <option value="ARCHIVE">Archivé</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date de début *
              </label>
              <input
                type="date"
                required
                value={dateDebut}
                onChange={(e) => setDateDebut(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date de fin *
              </label>
              <input
                type="date"
                required
                value={dateFin}
                onChange={(e) => setDateFin(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>
          </div>

          {/* Structured Bureau Composition */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-800" />
              <div>
                <h4 className="text-xs font-bold text-slate-900">
                  Composition du Bureau du mandat
                </h4>
                <p className="text-[11px] text-slate-500">
                  Renseignez la direction et les responsables de chaque commission (avec un ou plusieurs adjoints)
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-emerald-950 mb-1">
                  Amir
                </label>
                <input
                  type="text"
                  list="mdf-bureau-members-list"
                  placeholder="Nom et prénom de l'Amir"
                  value={bureau.amir || ''}
                  onChange={(e) => setBureau((prev) => ({ ...prev, amir: e.target.value }))}
                  className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-emerald-950 mb-1">
                  Vice-Amir
                </label>
                <input
                  type="text"
                  list="mdf-bureau-members-list"
                  placeholder="Nom et prénom du Vice-Amir"
                  value={bureau.viceAmir || ''}
                  onChange={(e) => setBureau((prev) => ({ ...prev, viceAmir: e.target.value }))}
                  className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                />
              </div>
            </div>

            {renderCommissionSection(
              'Secrétariat général & Communication',
              'Secrétaire générale',
              bureau.secretaireGenerale || '',
              (val) => setBureau((prev) => ({ ...prev, secretaireGenerale: val })),
              'secretaireGeneraleAdjoints',
              'Nom de la Secrétaire générale'
            )}

            {renderCommissionSection(
              'Commission Sociale et Finance',
              'Amir Commission Sociale et Finance',
              bureau.amirSocialeFinance || '',
              (val) => setBureau((prev) => ({ ...prev, amirSocialeFinance: val })),
              'socialeFinanceAdjoints',
              "Nom de l'Amir Sociale & Finance"
            )}

            {renderCommissionSection(
              'Commission Da3wa',
              'Amir Commission Da3wa',
              bureau.amirDa3wa || '',
              (val) => setBureau((prev) => ({ ...prev, amirDa3wa: val })),
              'da3waAdjoints',
              "Nom de l'Amir Da3wa"
            )}
          </div>

          {transmittableMandats.length > 0 && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 mb-1.5">
                <History className="w-4 h-4 text-emerald-700" />
                <span>Reprendre les recommandations d'un mandat précédent</span>
              </label>
              <select
                value={mandatSourceId}
                onChange={(e) => handleImportRecommendations(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs font-medium text-slate-800 outline-hidden"
              >
                <option value="">Sélectionner un mandat archivé / terminé...</option>
                {transmittableMandats.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.intitule} ({m.dateDebut} — {m.dateFin})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Orientations stratégiques & feuille de route
            </label>
            <textarea
              rows={3}
              placeholder="Décrivez les priorités du mandat et les actions héritées..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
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
              {mandatToEdit ? 'Enregistrer les modifications' : 'Créer le mandat'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
