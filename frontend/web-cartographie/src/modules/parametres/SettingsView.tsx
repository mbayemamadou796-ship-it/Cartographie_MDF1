import React, { useState, useEffect, useRef } from 'react';
import { AppSettings, UserRole } from '../../types';
import {
  Settings,
  Save,
  RefreshCw,
  CheckCircle2,
  Shield,
  Info,
  Map,
  Camera,
  Upload,
  Trash2,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { BrandAppName, LogoMbok } from './LogoMbok';

interface SettingsViewProps {
  settings: AppSettings;
  userRole: UserRole;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onResetToInitialMembers: () => void;
  onOpenEditLogoModal?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  userRole,
  onUpdateSettings,
  onResetToInitialMembers,
  onOpenEditLogoModal
}) => {
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const saveTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showSavedFeedback = (msg: string) => {
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    setJustSaved(true);
    setSavedMsg(msg);
    feedbackTimerRef.current = window.setTimeout(() => {
      setJustSaved(false);
      setSavedMsg('');
    }, 4000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    setErrorMsg('');
    setSavedMsg('');
    setJustSaved(false);
    setIsSaving(true);

    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      onUpdateSettings(formData);
      setIsSaving(false);
      showSavedFeedback('Paramètres enregistrés et appliqués dans toute l’application.');
    }, 750);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Veuillez choisir un fichier image valide (PNG, JPG, WebP).');
      return;
    }

    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const updated = { ...formData, logoUrl: result };
      setFormData(updated);
      onUpdateSettings({ logoUrl: result });
      showSavedFeedback('Photo de profil mise à jour avec succès !');
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    const updated = { ...formData, logoUrl: undefined };
    setFormData(updated);
    onUpdateSettings({ logoUrl: undefined });
    showSavedFeedback('Photo réinitialisée vers le logo officiel.');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
            <Settings className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-950 font-['Outfit']">
              Paramètres de <BrandAppName title={settings.appName || 'MDF Connect'} />
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Personnalisez les informations de l'association, le logo / photo de profil et la carte
            </p>
          </div>
        </div>

        {isSaving && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold shrink-0">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>Rechargement...</span>
          </div>
        )}
        {!isSaving && justSaved && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shrink-0">
            <CheckCircle2 className="w-4 h-4 text-[#10a352]" />
            <span>Enregistré</span>
          </div>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 bg-rose-50 border border-rose-200 text-rose-800 font-semibold rounded-2xl text-xs flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isSaving && (
        <div
          role="status"
          aria-live="polite"
          className="p-4 bg-emerald-50/70 border border-emerald-200 text-emerald-900 font-semibold rounded-2xl text-xs flex items-center gap-2.5 animate-in fade-in duration-150"
        >
          <Loader2 className="w-4 h-4 text-[#10a352] animate-spin shrink-0" />
          <span>Application et rechargement des paramètres en cours...</span>
        </div>
      )}

      {!isSaving && savedMsg && (
        <div
          role="status"
          aria-live="polite"
          className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-950 font-bold rounded-2xl text-xs flex items-center gap-2.5 shadow-xs animate-in fade-in duration-150"
        >
          <CheckCircle2 className="w-5 h-5 text-[#10a352] shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* Logo & Profile Photo Section */}
      <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-900 text-sm font-['Outfit'] flex items-center gap-2 border-b border-emerald-100 pb-3">
          <Camera className="w-4 h-4 text-emerald-600" />
          <span>Photo de Profil & Logo de l'Association</span>
        </h3>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100">
          <div className="flex items-center gap-4">
            <LogoMbok
              size="lg"
              showText={false}
              logoUrl={formData.logoUrl}
              editable={true}
              onEditClick={onOpenEditLogoModal}
            />

            <div>
              <div className="font-extrabold text-base font-['Outfit']">
                <BrandAppName title={formData.appName || 'MDF Connect'} />
              </div>
              <h4 className="font-semibold text-slate-800 text-xs mt-0.5">
                {formData.associationName}
              </h4>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {formData.logoUrl ? 'Photo personnalisée active' : 'Logo emblème officiel Mbok de France'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs cursor-pointer shadow-xs transition-all active:scale-95">
              <Upload className="w-3.5 h-3.5" />
              <span>Changer la photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {formData.logoUrl && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl font-bold text-xs transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Revenir au logo officiel</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Association Parameters */}
        <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-sm font-['Outfit'] flex items-center gap-2 border-b border-emerald-100 pb-3">
            <Info className="w-4 h-4 text-emerald-600" />
            <span>Informations sur l'Association MDF</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nom de l'application</label>
              <input
                type="text"
                disabled={isSaving}
                value={formData.appName}
                onChange={(e) => setFormData({ ...formData, appName: e.target.value })}
                className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-emerald-500 outline-none font-medium disabled:opacity-60"
              />
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                <span>Aperçu :</span>
                <span className="font-extrabold font-['Outfit'] text-xs">
                  <BrandAppName title={formData.appName || 'MDF Connect'} />
                </span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nom de l'Organisation</label>
              <input
                type="text"
                disabled={isSaving}
                value={formData.associationName}
                onChange={(e) => setFormData({ ...formData, associationName: e.target.value })}
                className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-emerald-500 outline-none font-medium disabled:opacity-60"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Devise / Slogan</label>
              <input
                type="text"
                disabled={isSaving}
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-emerald-500 outline-none font-medium disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        {/* Map Parameters */}
        <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-sm font-['Outfit'] flex items-center gap-2 border-b border-emerald-100 pb-3">
            <Map className="w-4 h-4 text-emerald-600" />
            <span>Paramètres de la Cartographie Interactive</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Pays par défaut</label>
              <input
                type="text"
                disabled={isSaving}
                value={formData.defaultCountry}
                onChange={(e) => setFormData({ ...formData, defaultCountry: e.target.value })}
                className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-emerald-500 outline-none font-medium disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Niveau de Zoom initial (1-18)</label>
              <input
                type="number"
                min="3"
                max="18"
                disabled={isSaving}
                value={formData.mapDefaultZoom}
                onChange={(e) => setFormData({ ...formData, mapDefaultZoom: parseInt(e.target.value) || 6 })}
                className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-emerald-500 outline-none font-medium disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        {/* Database & Reset Zone */}
        <div className="bg-white rounded-3xl p-6 border border-rose-200 shadow-sm space-y-4">
          <h3 className="font-bold text-rose-900 text-sm font-['Outfit'] flex items-center gap-2 border-b border-rose-100 pb-3">
            <Shield className="w-4 h-4 text-rose-600" />
            <span>Réinitialisation & Base de Données</span>
          </h3>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-bold text-slate-900">Restaurer les données exemple initiales Mbok de France</p>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Recharge les membres témoins pré-configurés dans l'application.
              </p>
            </div>

            {userRole === 'admin' ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Voulez-vous vraiment recharger l'annuaire de départ ?")) {
                    onResetToInitialMembers();
                    showSavedFeedback('Annuaire de départ rechargé.');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-xl font-bold text-xs transition-colors shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5 text-rose-600" />
                <span>Recharger les données par défaut</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-400 italic">Connexion Admin requise</span>
            )}
          </div>
        </div>

        {/* Submit Button with Reloading Animation & Confirmed State */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          {!isSaving && justSaved && (
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold animate-in fade-in duration-150">
              <CheckCircle2 className="w-4 h-4 text-[#10a352]" />
              <span>Modifications confirmées</span>
            </span>
          )}

          <button
            type="submit"
            disabled={isSaving}
            aria-busy={isSaving}
            className={`inline-flex items-center gap-2 px-6 py-2.5 font-bold rounded-2xl shadow-xs transition-all text-xs cursor-pointer disabled:cursor-not-allowed ${
              isSaving
                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                : justSaved
                ? 'bg-[#10a352] hover:bg-[#0d8c46] text-white'
                : 'bg-gradient-to-r from-[#2be39d] via-[#48c92a] to-[#8de02d] hover:brightness-105 text-emerald-950 active:scale-95'
            }`}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Enregistrement en cours...</span>
              </>
            ) : justSaved ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Paramètres enregistrés !</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Enregistrer les paramètres</span>
              </>
            )}
          </button>
        </div>

      </form>

    </div>
  );
};
