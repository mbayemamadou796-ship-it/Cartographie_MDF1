import React, { useState, useEffect } from 'react';
import { CommissionId } from '../../types';
import { COMMISSIONS, DEFAULT_COMMISSION_CATEGORIES } from './commissionConfig';
import { MandatService } from '../../services/mandatService';
import { X, FolderCog, Plus, Trash2, Edit3, Check, RotateCcw } from 'lucide-react';

interface CommissionCategoriesModalProps {
  isOpen: boolean;
  initialCommission?: CommissionId;
  onClose: () => void;
  onUpdated: (categories: Record<CommissionId, string[]>) => void;
}

export const CommissionCategoriesModal: React.FC<CommissionCategoriesModalProps> = ({
  isOpen,
  initialCommission = 'SECRETARIAT_COMMUNICATION',
  onClose,
  onUpdated
}) => {
  const [selectedCommission, setSelectedCommission] = useState<CommissionId>(initialCommission);
  const [categoriesMap, setCategoriesMap] = useState<Record<CommissionId, string[]>>(() =>
    MandatService.getCommissionCategories()
  );
  const [newCategory, setNewCategory] = useState('');
  const [editingLabel, setEditingLabel] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedCommission(initialCommission);
      setCategoriesMap(MandatService.getCommissionCategories());
      setNewCategory('');
      setEditingLabel(null);
    }
  }, [isOpen, initialCommission]);

  if (!isOpen) return null;

  const currentList = categoriesMap[selectedCommission] || [];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    const next = MandatService.addCommissionCategory(selectedCommission, newCategory);
    setCategoriesMap(next);
    setNewCategory('');
    onUpdated(next);
  };

  const handleRename = (oldLabel: string) => {
    if (!editingValue.trim() || editingValue.trim() === oldLabel) {
      setEditingLabel(null);
      return;
    }
    const next = MandatService.renameCommissionCategory(selectedCommission, oldLabel, editingValue);
    setCategoriesMap(next);
    setEditingLabel(null);
    onUpdated(next);
  };

  const handleDelete = (label: string) => {
    if (currentList.length <= 1) return;
    const next = MandatService.deleteCommissionCategory(selectedCommission, label);
    setCategoriesMap(next);
    onUpdated(next);
  };

  const handleReset = () => {
    const next = MandatService.resetCommissionCategories(selectedCommission);
    setCategoriesMap(next);
    onUpdated(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <FolderCog className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Catégories documentaires par commission
              </h3>
              <p className="text-xs text-slate-500">
                Personnalisez le plan de classement propre à chaque commission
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

        {/* Commission selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-5">
          {COMMISSIONS.map((c) => {
            const active = c.id === selectedCommission;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedCommission(c.id);
                  setEditingLabel(null);
                }}
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold border text-left transition-all ${
                  active
                    ? 'bg-emerald-900 text-white border-emerald-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="block truncate">{c.label}</span>
                <span className={`text-[11px] tabular-nums ${active ? 'text-emerald-200' : 'text-slate-500'}`}>
                  {(categoriesMap[c.id] || []).length} catégories
                </span>
              </button>
            );
          })}
        </div>

        {/* Add new category */}
        <form onSubmit={handleAdd} className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="Nouvelle catégorie (ex: Notes de cadrage)"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
          />
          <button
            type="submit"
            disabled={!newCategory.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Ajouter
          </button>
        </form>

        {/* Category list */}
        <div className="space-y-2 mb-5">
          {currentList.map((cat) => {
            const isEditing = editingLabel === cat;
            const isDefault = DEFAULT_COMMISSION_CATEGORIES[selectedCommission].includes(cat);
            return (
              <div
                key={cat}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50"
              >
                {isEditing ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleRename(cat);
                        } else if (e.key === 'Escape') {
                          setEditingLabel(null);
                        }
                      }}
                      autoFocus
                      className="flex-1 px-2.5 py-1.5 bg-white border border-emerald-400 rounded-lg text-xs font-medium text-slate-900 outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => handleRename(cat)}
                      className="p-1.5 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                      title="Valider"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingLabel(null)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
                      title="Annuler"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-semibold text-slate-800 truncate">{cat}</span>
                      {isDefault && (
                        <span className="text-[10px] font-medium text-slate-500">· Par défaut</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLabel(cat);
                          setEditingValue(cat);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-800 hover:bg-white transition-colors"
                        title="Renommer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={currentList.length <= 1}
                        onClick={() => handleDelete(cat)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 disabled:opacity-30 transition-colors"
                        title="Supprimer cette catégorie"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser par défaut
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
          >
            Terminer
          </button>
        </div>
      </div>
    </div>
  );
};
