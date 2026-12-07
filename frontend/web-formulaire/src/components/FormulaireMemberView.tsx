import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  getAllFormFields, 
  FormFieldSchema, 
  FRENCH_ZONES,
  getStoredCustomFieldsSchema 
} from '@shared/config/memberFields';
import { DemandeMember, CustomField } from '@shared/types';
import { 
  PROPOSED_COMMUNES, 
  getProposedCommunesForZone,
  lookupFrenchCommune, 
  normalizeCommuneName, 
  isJobSeekingStatus,
  FrenchCommuneInfo 
} from '../../../../shared/utils/frenchCommunes';
import { DemandeService } from '../../../web-cartographie/src/services/demandeService';
import { LogoMbok } from '../../../web-cartographie/src/modules/parametres/LogoMbok';
import { 
  UserPlus, 
  RefreshCw, 
  Search, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Upload, 
  Camera, 
  Trash2, 
  Plus, 
  Sliders, 
  Compass, 
  MapPin, 
  Send, 
  ShieldCheck, 
  ExternalLink,
  ArrowRight,
  FileText,
  Loader2,
  Edit3,
  Eye
} from 'lucide-react';

interface FormulaireMemberViewProps {
  onSwitchToBureau?: () => void;
  logoUrl?: string;
}

export const FormulaireMemberView: React.FC<FormulaireMemberViewProps> = ({
  onSwitchToBureau,
  logoUrl: propLogoUrl
}) => {
  const [activeTab, setActiveTab] = useState<'inscription' | 'update' | 'tracking'>('inscription');
  
  // Synchronized Logo URL state from prop or localStorage settings
  const [effectiveLogoUrl, setEffectiveLogoUrl] = useState<string | undefined>(() => {
    if (propLogoUrl) return propLogoUrl;
    try {
      const saved = localStorage.getItem('mbok_de_france_app_settings_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.logoUrl;
      }
    } catch {}
    return undefined;
  });

  useEffect(() => {
    if (propLogoUrl !== undefined) {
      setEffectiveLogoUrl(propLogoUrl);
    }
  }, [propLogoUrl]);

  useEffect(() => {
    const syncLogoSettings = () => {
      try {
        const saved = localStorage.getItem('mbok_de_france_app_settings_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          setEffectiveLogoUrl(parsed.logoUrl);
        }
      } catch {}
    };

    window.addEventListener('storage', syncLogoSettings);
    const interval = setInterval(syncLogoSettings, 1000);
    return () => {
      window.removeEventListener('storage', syncLogoSettings);
      clearInterval(interval);
    };
  }, []);

  // Dynamic fields configuration (automatically reloaded to reflect any admin field additions)
  const [fieldsSchema, setFieldsSchema] = useState<FormFieldSchema[]>(() => getAllFormFields());

  useEffect(() => {
    // Listen to local storage changes or periodically sync schema
    const updateSchema = () => {
      setFieldsSchema(getAllFormFields());
    };
    window.addEventListener('storage', updateSchema);
    return () => window.removeEventListener('storage', updateSchema);
  }, []);

  // Form State
  const [formData, setFormData] = useState<Omit<DemandeMember, 'id' | 'status' | 'createdAt' | 'type'>>({
    prenom: '',
    nom: '',
    telephone: '',
    email: '',
    photo: '',
    zone: 'Île-de-France',
    situationProfessionnelle: 'Salarié(e) / Employé(e)',
    domaineEtude: '',
    organisation: '',
    fonction: '',
    anneeArriveeFrance: '',
    ville: '',
    departement: '',
    pays: 'France',
    champsPersonnalises: []
  });

  // Hybrid City Selection State (Proposed vs Autre)
  const [selectedCityMode, setSelectedCityMode] = useState<'proposed' | 'autre'>('proposed');
  const [customCityInput, setCustomCityInput] = useState('');
  const [isGeocodingCity, setIsGeocodingCity] = useState(false);
  const [detectedCityInfo, setDetectedCityInfo] = useState<FrenchCommuneInfo | null>(null);

  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedDemande, setSubmittedDemande] = useState<DemandeMember | null>(null);
  const [isLastSubmitUpdate, setIsLastSubmitUpdate] = useState(false);

  // Edit existing submission state
  const [editingDemandeId, setEditingDemandeId] = useState<string | null>(null);
  const [editingTargetMemberId, setEditingTargetMemberId] = useState<string | undefined>(undefined);
  const [mySavedRecord, setMySavedRecord] = useState<DemandeMember | null>(() =>
    DemandeService.getMySavedDemande()
  );

  // Tracking / View & Edit Tab State
  const [trackingId, setTrackingId] = useState('');
  const [trackedDemande, setTrackedDemande] = useState<DemandeMember | null>(null);
  const [trackingSearched, setTrackingSearched] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);

  // Sync mySavedRecord and custom zones when local storage updates
  const [customZoneNames, setCustomZoneNames] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('mbok_de_france_custom_zones_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map((z: { name?: string }) => z.name?.trim() || '').filter(Boolean);
        }
      }
    } catch {}
    return [];
  });

  const allZoneOptions = useMemo(() => {
    const base = [...FRENCH_ZONES];
    customZoneNames.forEach((z) => {
      if (!base.some((b) => b.toLowerCase() === z.toLowerCase())) {
        base.push(z);
      }
    });
    return base;
  }, [customZoneNames]);

  useEffect(() => {
    const syncLocalRecords = () => {
      setMySavedRecord(DemandeService.getMySavedDemande());
      try {
        const raw = localStorage.getItem('mbok_de_france_custom_zones_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setCustomZoneNames(parsed.map((z: { name?: string }) => z.name?.trim() || '').filter(Boolean));
          }
        }
      } catch {}
    };
    window.addEventListener('storage', syncLocalRecords);
    window.addEventListener('mbok_demandes_updated', syncLocalRecords);
    window.addEventListener('mbok_members_updated', syncLocalRecords);
    return () => {
      window.removeEventListener('storage', syncLocalRecords);
      window.removeEventListener('mbok_demandes_updated', syncLocalRecords);
      window.removeEventListener('mbok_members_updated', syncLocalRecords);
    };
  }, []);

  // Helper boolean: is job seeking status
  const isJobSeeking = isJobSeekingStatus(formData.situationProfessionnelle);

  // Auto-geocoding for custom city input (with debounce)
  useEffect(() => {
    if (selectedCityMode !== 'autre') return;
    if (!customCityInput.trim()) {
      setDetectedCityInfo(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsGeocodingCity(true);
      const info = await lookupFrenchCommune(customCityInput, formData.departement);
      setIsGeocodingCity(false);

      if (info) {
        setDetectedCityInfo(info);
        setFormData((prev) => ({
          ...prev,
          ville: info.nom,
          departement: info.departement,
          zone: info.zone || prev.zone,
          codePostal: info.codePostal || prev.codePostal,
          latitude: info.latitude,
          longitude: info.longitude
        }));
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [customCityInput, selectedCityMode]);

  // Proposed Cities dynamically filtered by the selected Zone MDF Régionale
  const proposedCitiesForCurrentZone = useMemo(() => {
    return getProposedCommunesForZone(formData.zone);
  }, [formData.zone]);

  // Handle Zone MDF Region change
  const handleZoneChange = (newZone: string) => {
    setFormData((prev) => {
      const zoneCities = getProposedCommunesForZone(newZone);
      const isCustom = selectedCityMode === 'autre';
      const isCityInNewZone = isCustom || (prev.ville && zoneCities.includes(prev.ville));

      return {
        ...prev,
        zone: newZone,
        region: newZone,
        ville: isCityInNewZone ? prev.ville : ''
      };
    });
  };

  // Handle Situation Professionnelle change
  const handleSituationChange = (newSituation: string) => {
    const isSeeking = isJobSeekingStatus(newSituation);
    setFormData((prev) => ({
      ...prev,
      situationProfessionnelle: newSituation,
      organisation: isSeeking ? '' : prev.organisation
    }));
  };

  // Handle Proposed City dropdown change
  const handleProposedCityChange = async (val: string) => {
    if (val === 'AUTRE') {
      setSelectedCityMode('autre');
      setCustomCityInput('');
      setDetectedCityInfo(null);
      setFormData((prev) => ({ ...prev, ville: '' }));
    } else {
      setSelectedCityMode('proposed');
      setCustomCityInput('');
      setIsGeocodingCity(true);
      const info = await lookupFrenchCommune(val);
      setIsGeocodingCity(false);

      if (info) {
        setDetectedCityInfo(info);
        setFormData((prev) => ({
          ...prev,
          ville: info.nom,
          departement: info.departement,
          zone: info.zone || prev.zone,
          codePostal: info.codePostal,
          latitude: info.latitude,
          longitude: info.longitude
        }));
      } else {
        setFormData((prev) => ({ ...prev, ville: val }));
      }
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("La photo ne doit pas dépasser 5 Mo.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setFormData((prev) => ({ ...prev, photo: reader.result as string }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddCustomField = () => {
    const newField: CustomField = {
      id: `field-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      label: '',
      value: ''
    };
    setCustomFields((prev) => [...prev, newField]);
  };

  const handleUpdateCustomField = (id: string, key: 'label' | 'value', val: string) => {
    setCustomFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [key]: val } : f))
    );
  };

  const handleRemoveCustomField = (id: string) => {
    setCustomFields((prev) => prev.filter((f) => f.id !== id));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.prenom.trim()) errs.prenom = 'Le prénom est obligatoire';
    if (!formData.nom.trim()) errs.nom = 'Le nom est obligatoire';
    if (!formData.telephone.trim()) errs.telephone = 'Le numéro de téléphone est obligatoire';
    if (!formData.email.trim()) errs.email = 'L’adresse e-mail est obligatoire';
    else if (!formData.email.includes('@')) errs.email = 'Saisissez une adresse e-mail valide';
    
    if (selectedCityMode === 'autre' && !customCityInput.trim()) {
      errs.ville = 'Veuillez préciser votre commune de résidence';
    } else if (!formData.ville.trim()) {
      errs.ville = 'La ville de résidence est obligatoire';
    }

    if (!formData.zone) errs.zone = 'La zone MDF régionale est obligatoire';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      window.scrollTo({ top: 150, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);
    try {
      const isSeeking = isJobSeekingStatus(formData.situationProfessionnelle);
      const normalizedCity = normalizeCommuneName(
        selectedCityMode === 'autre' ? customCityInput : formData.ville
      );

      const payload = {
        ...formData,
        ville: normalizedCity || formData.ville,
        organisation: isSeeking ? undefined : (formData.organisation?.trim() || undefined),
        champsPersonnalises: customFields.filter((cf) => cf.label.trim())
      };

      let savedRecord: DemandeMember | null = null;
      let wasUpdate = false;

      if (editingDemandeId) {
        savedRecord = DemandeService.updateDemande(editingDemandeId, {
          ...payload,
          type: formData.region && editingTargetMemberId ? 'MISE_A_JOUR' : undefined
        });
        if (savedRecord) {
          wasUpdate = true;
        }
      }

      if (!savedRecord) {
        const isMemberUpdate = Boolean(editingTargetMemberId || activeTab === 'update');
        wasUpdate = isMemberUpdate || Boolean(editingDemandeId);
        savedRecord = DemandeService.submitDemande({
          type: isMemberUpdate ? 'MISE_A_JOUR' : 'INSCRIPTION',
          targetMemberId: editingTargetMemberId,
          ...payload
        });
      }

      DemandeService.saveMyDemandeSnapshot(savedRecord);
      setMySavedRecord(savedRecord);
      setSubmittedDemande(savedRecord);
      setIsLastSubmitUpdate(wasUpdate);
      setEditingDemandeId(null);
      setEditingTargetMemberId(undefined);
      setIsSubmitting(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
    }
  };

  const handleStartEditing = (record: DemandeMember) => {
    const targetZone = record.zone || record.region || 'Île-de-France';
    const zoneCities = getProposedCommunesForZone(targetZone);
    const cityName = (record.ville || '').trim();
    const isProposedCity = Boolean(cityName && zoneCities.some((c) => c.toLowerCase() === cityName.toLowerCase()));

    setFormData({
      prenom: record.prenom || '',
      nom: record.nom || '',
      telephone: record.telephone || '',
      email: record.email || '',
      photo: record.photo || '',
      zone: targetZone,
      region: targetZone,
      situationProfessionnelle: record.situationProfessionnelle || 'Salarié(e) / Employé(e)',
      domaineEtude: record.domaineEtude || '',
      organisation: record.organisation || '',
      fonction: record.fonction || '',
      anneeArriveeFrance: record.anneeArriveeFrance || '',
      ville: cityName,
      departement: record.departement || '',
      codePostal: record.codePostal || '',
      pays: record.pays || 'France',
      latitude: record.latitude,
      longitude: record.longitude,
      champsPersonnalises: record.champsPersonnalises || []
    });

    if (cityName && !isProposedCity) {
      setSelectedCityMode('autre');
      setCustomCityInput(cityName);
    } else {
      setSelectedCityMode('proposed');
      setCustomCityInput('');
    }
    setDetectedCityInfo(null);
    setCustomFields(record.champsPersonnalises ? [...record.champsPersonnalises] : []);
    setErrors({});

    if (record.status === 'VALIDEE') {
      setEditingDemandeId(null);
      setEditingTargetMemberId(record.targetMemberId || record.id);
      setActiveTab('update');
    } else {
      setEditingDemandeId(record.id);
      setEditingTargetMemberId(record.targetMemberId);
      setActiveTab(record.type === 'MISE_A_JOUR' ? 'update' : 'inscription');
    }

    setSubmittedDemande(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchTracking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingId.trim()) return;
    const found = DemandeService.findMyRecord(trackingId);
    setTrackedDemande(found);
    setTrackingSearched(true);
  };

  const handleResetForm = () => {
    setFormData({
      prenom: '',
      nom: '',
      telephone: '',
      email: '',
      photo: '',
      zone: 'Île-de-France',
      situationProfessionnelle: 'Salarié(e) / Employé(e)',
      domaineEtude: '',
      organisation: '',
      fonction: '',
      anneeArriveeFrance: '',
      ville: '',
      departement: '',
      pays: 'France',
      champsPersonnalises: []
    });
    setSelectedCityMode('proposed');
    setCustomCityInput('');
    setDetectedCityInfo(null);
    setCustomFields([]);
    setErrors({});
    setSubmittedDemande(null);
    setIsLastSubmitUpdate(false);
    setEditingDemandeId(null);
    setEditingTargetMemberId(undefined);
    setActiveTab('inscription');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-['Plus_Jakarta_Sans',sans-serif] antialiased flex flex-col">
      
      {/* Top Admin Switch Ribbon */}
      {onSwitchToBureau && (
        <div className="bg-slate-900 text-slate-300 py-1.5 px-4 text-xs">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-emerald-300">
              MDF Connect – Espace membres
            </span>
            <button
              onClick={onSwitchToBureau}
              className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1.5 hover:underline cursor-pointer transition-all"
            >
              <span>Basculer vers MDF Connect (Bureau)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Brand Header Banner */}
      <header className="bg-white border-b border-emerald-200 shadow-xs sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-[240px] flex-1">
            <LogoMbok
              size="sm"
              showText={true}
              showBadge={true}
              appTitle="MDF Connect"
              badgeLabel="Espace membres"
              tagline="Un espace unique pour gérer, coordonner et connecter les membres de Mbok de France."
              logoUrl={effectiveLogoUrl}
            />
          </div>

          {onSwitchToBureau && (
            <button
              onClick={onSwitchToBureau}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-extrabold text-xs rounded-xl border border-emerald-300 shadow-2xs transition-all active:scale-95 cursor-pointer shrink-0 ml-auto"
            >
              <span>🗺️</span>
              <span className="hidden sm:inline">Retour à MDF Connect</span>
              <span className="sm:hidden">MDF Connect</span>
            </button>
          )}
        </div>
      </header>

      {/* Body Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 sm:py-8 space-y-6">

        {/* Navigation Switcher: Form vs View/Modify my submitted info */}
        <div className="bg-white rounded-2xl p-1.5 border border-emerald-200 shadow-xs flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSubmittedDemande(null);
              if (activeTab === 'tracking') setActiveTab(editingDemandeId || editingTargetMemberId ? 'update' : 'inscription');
            }}
            className={`flex-1 min-w-[200px] py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              !submittedDemande && activeTab !== 'tracking'
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-900'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>
              {editingDemandeId || editingTargetMemberId
                ? 'Modifier mes informations'
                : 'Remplir le formulaire'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubmittedDemande(null);
              setActiveTab('tracking');
              if (!trackingSearched && mySavedRecord) {
                setTrackedDemande(mySavedRecord);
              }
            }}
            className={`flex-1 min-w-[200px] py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              activeTab === 'tracking' && !submittedDemande
                ? 'bg-emerald-800 text-white shadow-sm'
                : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-900'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>Voir / Modifier ce que j'ai rempli</span>
          </button>
        </div>

        {/* Helper to render full filled member record */}
        {(() => {
          const renderSummaryCard = (record: DemandeMember) => (
            <div className="bg-emerald-50/70 p-4 sm:p-5 rounded-2xl border border-emerald-200 text-left space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-emerald-200/80">
                <div className="flex items-center gap-3">
                  {record.photo ? (
                    <img
                      src={record.photo}
                      alt={`${record.prenom} ${record.nom}`}
                      className="w-12 h-12 rounded-2xl object-cover border-2 border-emerald-500 shadow-xs shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white font-black text-base flex items-center justify-center shrink-0">
                      {record.prenom?.[0] || 'M'}{record.nom?.[0] || 'D'}
                    </div>
                  )}
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-900 font-['Outfit']">
                      {record.prenom} {record.nom}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Soumis le {new Date(record.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
                      {record.updatedAt ? ` • Mis à jour le ${new Date(record.updatedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}` : ''}
                    </p>
                  </div>
                </div>

                <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${
                  record.status === 'VALIDEE'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : record.status === 'REFUSEE'
                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                    : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}>
                  {record.status === 'VALIDEE'
                    ? '✓ Validée & intégrée'
                    : record.status === 'REFUSEE'
                    ? '✕ Refusée'
                    : '⏳ En attente de validation'}
                </span>
              </div>

              {record.status === 'REFUSEE' && record.rejectionReason && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800">
                  <strong>Motif :</strong> {record.rejectionReason}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-white/90 rounded-xl p-2.5 border border-emerald-200/70">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Téléphone</span>
                  <span className="font-semibold text-slate-900">{record.telephone || '-'}</span>
                </div>
                <div className="bg-white/90 rounded-xl p-2.5 border border-emerald-200/70">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Adresse e-mail</span>
                  <span className="font-semibold text-slate-900 break-all">{record.email || '-'}</span>
                </div>
                <div className="bg-white/90 rounded-xl p-2.5 border border-emerald-200/70">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Zone MDF Régionale</span>
                  <span className="font-bold text-emerald-900">{record.zone || record.region || 'Île-de-France'}</span>
                </div>
                <div className="bg-white/90 rounded-xl p-2.5 border border-emerald-200/70">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Ville & Département</span>
                  <span className="font-semibold text-slate-900">
                    {record.ville || '-'}{record.departement ? ` (${record.departement})` : ''}{record.pays ? ` — ${record.pays}` : ''}
                  </span>
                </div>
                <div className="bg-white/90 rounded-xl p-2.5 border border-emerald-200/70">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Situation professionnelle</span>
                  <span className="font-semibold text-slate-900">{record.situationProfessionnelle || '-'}</span>
                </div>
                <div className="bg-white/90 rounded-xl p-2.5 border border-emerald-200/70">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Domaine d'étude / Spécialité</span>
                  <span className="font-semibold text-slate-900">{record.domaineEtude || '-'}</span>
                </div>
                <div className="bg-white/90 rounded-xl p-2.5 border border-emerald-200/70">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Organisation / Entreprise / Université</span>
                  <span className="font-semibold text-slate-900">{record.organisation || '-'}</span>
                </div>
                <div className="bg-white/90 rounded-xl p-2.5 border border-emerald-200/70">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Fonction & Arrivée en France</span>
                  <span className="font-semibold text-slate-900">
                    {[record.fonction, record.anneeArriveeFrance ? `Arrivée ${record.anneeArriveeFrance}` : ''].filter(Boolean).join(' • ') || '-'}
                  </span>
                </div>
              </div>

              {record.champsPersonnalises && record.champsPersonnalises.length > 0 && (
                <div className="bg-white/90 rounded-xl p-3 border border-emerald-200/70 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Renseignements personnalisés</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {record.champsPersonnalises.map((cf) => (
                      <div key={cf.id} className="text-slate-800">
                        <strong>{cf.label} :</strong> {cf.value || '-'}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );

          if (submittedDemande) {
            return (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-emerald-200 shadow-xl space-y-6 text-center max-w-2xl mx-auto animate-in zoom-in-95 duration-200">
                <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto text-emerald-600 shadow-inner">
                  <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
                </div>

                <div className="space-y-3 py-1">
                  <p className="text-xl sm:text-2xl font-bold text-emerald-800 font-serif" dir="rtl">
                    بارك الله فيك وجزاك الله خيرا
                  </p>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-['Outfit']">
                    {isLastSubmitUpdate
                      ? 'Tes informations mises à jour ont bien été renvoyées.'
                      : 'Tes informations ont bien été enregistrées.'}
                  </h2>
                  <p className="text-sm sm:text-base font-semibold text-emerald-900 bg-emerald-50/80 py-2.5 px-5 rounded-2xl border border-emerald-200 inline-block shadow-xs">
                    Qu’Allah vous récompense pour votre participation.
                  </p>
                </div>

                {renderSummaryCard(submittedDemande)}

                <div className="pt-2 flex flex-wrap items-center justify-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => handleStartEditing(submittedDemande)}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold rounded-2xl shadow-sm transition-all cursor-pointer text-sm"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Modifier mes informations</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all cursor-pointer text-sm"
                  >
                    Soumettre un autre formulaire
                  </button>
                </div>
              </div>
            );
          }

          if (activeTab === 'tracking') {
            const displayedRecord = trackingSearched ? trackedDemande : (trackedDemande || mySavedRecord);
            return (
              <div className="space-y-6">
                <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm space-y-4">
                  <div className="border-b border-emerald-100 pb-3">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900 font-['Outfit'] flex items-center gap-2">
                      <Eye className="w-5 h-5 text-emerald-700" />
                      <span>Consulter ou modifier mes informations envoyées</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Retrouvez votre fiche déjà remplie grâce à votre e-mail, numéro de téléphone ou nom complet pour la consulter et la modifier.
                    </p>
                  </div>

                  <form onSubmit={handleSearchTracking} className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={trackingId}
                        onChange={(e) => setTrackingId(e.target.value)}
                        placeholder="Votre e-mail, téléphone (06...) ou Prénom Nom"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-emerald-200 bg-slate-50 focus:bg-white focus:border-emerald-500 text-xs font-medium outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold transition cursor-pointer shrink-0"
                    >
                      Rechercher ma fiche
                    </button>
                  </form>

                  {trackingSearched && !displayedRecord && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 text-center">
                      Aucune fiche trouvée pour « {trackingId} ». Vérifiez votre saisie ou remplissez le formulaire.
                    </div>
                  )}

                  {displayedRecord ? (
                    <div className="space-y-4 pt-2">
                      {renderSummaryCard(displayedRecord)}
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartEditing(displayedRecord)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white font-extrabold rounded-xl shadow-sm transition cursor-pointer text-xs"
                        >
                          <Edit3 className="w-4 h-4" />
                          <span>Modifier et renvoyer mes informations</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    !trackingSearched && (
                      <div className="p-5 bg-emerald-50/50 border border-emerald-100 rounded-2xl text-xs text-slate-600 text-center">
                        Entrez votre adresse e-mail, numéro de téléphone ou Prénom Nom ci-dessus pour consulter et modifier votre fiche.
                      </div>
                    )
                  )}
                </div>
              </div>
            );
          }

          return (
            /* Registration or Update Form View (Matching Web-Cartographie Fields & Design) */
            <form onSubmit={handleSubmit} className="space-y-6">

            {/* Quick Notice if user already submitted on this device */}
            {!editingDemandeId && !editingTargetMemberId && mySavedRecord && (
              <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-2xs">
                <div className="flex items-center gap-2.5 text-emerald-950">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                  <div>
                    <span className="font-extrabold block">
                      Vous avez déjà renseigné votre fiche ({mySavedRecord.prenom} {mySavedRecord.nom}).
                    </span>
                    <span className="text-[11px] text-emerald-800">
                      Vous pouvez consulter ce que vous avez rempli ou modifier vos informations directement.
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setTrackedDemande(mySavedRecord);
                      setActiveTab('tracking');
                    }}
                    className="px-3 py-1.5 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl font-bold transition cursor-pointer"
                  >
                    Voir ce que j'ai rempli
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartEditing(mySavedRecord)}
                    className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-bold transition cursor-pointer inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Modifier</span>
                  </button>
                </div>
              </div>
            )}

            {/* Active Edit Mode Banner */}
            {(editingDemandeId || editingTargetMemberId) && (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-950 shadow-2xs">
                <div>
                  <span className="font-extrabold block">
                    ✏️ Modification de la fiche de {formData.prenom} {formData.nom}
                  </span>
                  <span className="text-[11px] text-blue-800">
                    Ajustez vos informations ci-dessous puis cliquez sur « Mettre à jour et renvoyer mes informations ».
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="px-3 py-1.5 bg-white hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-xl font-bold transition cursor-pointer self-start sm:self-auto"
                >
                  Annuler la modification
                </button>
              </div>
            )}

            {/* Intro Header Card */}
            <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm space-y-4">
              <div className="border-b border-emerald-100 pb-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
                  MDF Connect – Espace membres
                </span>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 font-['Outfit'] flex items-center gap-2">
                  <UserPlus className="w-6 h-6 text-emerald-600" />
                  <span>Refonte & Mise à jour de la Base des Membres</span>
                </h1>
              </div>

              {/* Text requested by user */}
              <div className="space-y-3 text-slate-700 text-xs sm:text-sm leading-relaxed">
                <p className="text-base sm:text-lg font-bold text-emerald-900 font-serif text-center py-1.5 bg-emerald-50/70 rounded-2xl border border-emerald-200/80" dir="rtl">
                  السلام عليكم ورحمة الله وبركاته
                </p>

                <p className="font-medium text-slate-800">
                  Dans le cadre de la refonte et de la mise à jour de notre base de données, nous vous invitons à bien vouloir prendre quelques minutes pour renseigner vos informations.
                </p>

                <div className="bg-slate-50 p-4 rounded-2xl border border-emerald-100 space-y-2">
                  <p className="font-semibold text-emerald-900">Ce formulaire nous permettra de :</p>
                  <ul className="space-y-1.5 text-slate-700 font-medium list-disc pl-5">
                    <li>Mettre à jour vos coordonnées et informations personnelles.</li>
                    <li>Améliorer la communication et l’organisation des activités de l’association.</li>
                    <li>Garantir que tous les membres soient correctement informés des événements et projets.</li>
                  </ul>
                </div>

                <p className="font-medium text-slate-800">
                  Le formulaire est simple et rapide : il ne vous prendra pas plus de 2 à 3 minutes à compléter.
                </p>

                <p className="text-xs font-medium text-slate-600 bg-amber-50/80 p-3 rounded-xl border border-amber-200 text-slate-700">
                  🔒 Toutes les informations resteront strictement confidentielles et seront utilisées uniquement pour les activités de MDF.
                </p>

                <div className="text-center pt-2 space-y-1">
                  <p className="text-base sm:text-lg font-bold text-emerald-800 font-serif" dir="rtl">
                    بارك الله فيك وجزاك الله خيرا
                  </p>
                  <p className="font-semibold text-slate-700">
                    pour votre temps et votre précieuse collaboration.
                  </p>
                </div>
              </div>

              {errors.submit && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold">
                  ⚠️ {errors.submit}
                </div>
              )}
            </div>

            {/* Section 1: Identité & Coordonnées */}
            <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm space-y-4">
              <h3 className="font-bold text-emerald-800 uppercase tracking-wider text-[11px] pb-1 border-b border-emerald-200 flex items-center gap-2">
                <span>1. Identité & Coordonnées Principales</span>
              </h3>

              {/* Photo Upload Box */}
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200">
                <div className="relative group shrink-0">
                  {formData.photo ? (
                    <img
                      src={formData.photo}
                      alt="Aperçu photo"
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500 shadow-xs"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-white border-2 border-dashed border-emerald-300 flex flex-col items-center justify-center text-emerald-700 shadow-2xs">
                      <Camera className="w-5 h-5 stroke-[2]" />
                      <span className="text-[9px] font-bold mt-0.5">Photo</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-1.5 w-full">
                  <label className="block text-xs font-bold text-slate-800">
                    Photo de profil du membre (Optionnel)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      ref={photoInputRef}
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Uploader une photo</span>
                    </button>

                    {formData.photo && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, photo: '' })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Supprimer</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Grid: Prénom, Nom, Téléphone, Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Prénom <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Souleymane"
                    value={formData.prenom}
                    onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                    className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 outline-none font-medium ${
                      errors.prenom ? 'border-rose-300 bg-rose-50' : 'border-emerald-200'
                    }`}
                  />
                  {errors.prenom && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.prenom}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nom <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Ndiaye"
                    value={formData.nom}
                    onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                    className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 outline-none font-medium ${
                      errors.nom ? 'border-rose-300 bg-rose-50' : 'border-emerald-200'
                    }`}
                  />
                  {errors.nom && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.nom}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Numéro de téléphone <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="Ex: 06 12 34 56 78"
                    value={formData.telephone}
                    onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                    className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 outline-none font-medium ${
                      errors.telephone ? 'border-rose-300 bg-rose-50' : 'border-emerald-200'
                    }`}
                  />
                  {errors.telephone && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.telephone}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Adresse e-mail <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="Ex: souleymane.ndiaye@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 outline-none font-medium ${
                      errors.email ? 'border-rose-300 bg-rose-50' : 'border-emerald-200'
                    }`}
                  />
                  {errors.email && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.email}</p>}
                </div>
              </div>
            </div>

            {/* Section 2: Zone & Parcours Professionnel/Académique */}
            <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm space-y-4">
              <h3 className="font-bold text-emerald-800 uppercase tracking-wider text-[11px] pb-1 border-b border-emerald-200 flex items-center justify-between">
                <span>2. Zone MDF, Parcours & Situation</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Zone MDF Régionale <span className="text-rose-600">*</span>
                  </label>
                  <select
                    required
                    value={formData.zone}
                    onChange={(e) => handleZoneChange(e.target.value)}
                    className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:bg-white focus:border-emerald-500 outline-none font-medium cursor-pointer"
                  >
                    <option value="" disabled>-- Sélectionner une zone --</option>
                    {allZoneOptions.map((z) => (
                      <option key={z} value={z}>{z}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Situation professionnelle <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={formData.situationProfessionnelle}
                    onChange={(e) => handleSituationChange(e.target.value)}
                    className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:bg-white focus:border-emerald-500 outline-none font-medium cursor-pointer"
                  >
                    <option value="Salarié(e) / Employé(e)">Salarié(e) / Employé(e)</option>
                    <option value="Étudiant(e)">Étudiant(e)</option>
                    <option value="Entrepreneur / Indépendant">Entrepreneur / Indépendant</option>
                    <option value="En recherche d'emploi">En recherche d'emploi</option>
                    <option value="Cadre / Dirigeant">Cadre / Dirigeant</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Domaine d'étude / Spécialité
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Informatique, Droit, Santé, Commerce..."
                    value={formData.domaineEtude}
                    onChange={(e) => setFormData({ ...formData, domaineEtude: e.target.value })}
                    className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 outline-none font-medium"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className={`block font-semibold ${isJobSeeking ? 'text-slate-400' : 'text-slate-700'}`}>
                      Organisation / Entreprise / Université
                    </label>
                    {isJobSeeking && (
                      <span className="text-[10px] text-amber-700 font-medium italic">
                        Non applicable
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    disabled={isJobSeeking}
                    placeholder={
                      isJobSeeking
                        ? "Non applicable (en recherche d'emploi)"
                        : "Ex: Université de Rennes, Capgemini, Société Générale..."
                    }
                    value={isJobSeeking ? '' : formData.organisation}
                    onChange={(e) => setFormData({ ...formData, organisation: e.target.value })}
                    className={`w-full rounded-xl px-3.5 py-2.5 text-xs font-medium transition-all outline-none ${
                      isJobSeeking
                        ? 'bg-slate-100/90 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60'
                        : 'bg-slate-50 border border-emerald-200 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500'
                    }`}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Fonction / Poste occupé
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Ingénieur, Analyste, Étudiant M2, Développeur..."
                    value={formData.fonction}
                    onChange={(e) => setFormData({ ...formData, fonction: e.target.value })}
                    className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 outline-none font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Année d'arrivée en France
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 2018, 2021..."
                    value={formData.anneeArriveeFrance}
                    onChange={(e) => setFormData({ ...formData, anneeArriveeFrance: e.target.value })}
                    className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 outline-none font-medium"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Ville de Résidence & Géolocalisation Hybride */}
            <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-1 border-b border-emerald-200">
                <h3 className="font-bold text-emerald-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  <span>3. Ville de Résidence & Localisation Cartographique</span>
                </h3>
                <span className="text-[10px] text-slate-500 font-medium">
                  Confidentialité préservée (coordonnées au centre de la commune)
                </span>
              </div>

              <div className="space-y-4 text-xs">
                {/* Hybrid City Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Ville de résidence <span className="text-rose-600">*</span>
                    </label>
                    <select
                      value={selectedCityMode === 'autre' ? 'AUTRE' : (formData.ville || '')}
                      onChange={(e) => handleProposedCityChange(e.target.value)}
                      className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:bg-white focus:border-emerald-500 outline-none font-medium cursor-pointer"
                    >
                      <option value="" disabled>-- Choisir une ville {formData.zone ? `(${formData.zone})` : ''} --</option>
                      {proposedCitiesForCurrentZone.map((city) => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                      <option value="AUTRE" className="font-bold text-emerald-800 bg-emerald-50">
                        ✨ Autre (Préciser manuellement votre ville)
                      </option>
                    </select>
                  </div>

                  {/* If Autre is selected: Show Mandatory Input Field with Live Geocoding */}
                  {selectedCityMode === 'autre' && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block font-semibold text-emerald-900">
                          Précisez votre ville de résidence <span className="text-rose-600">*</span>
                        </label>
                        {isGeocodingCity && (
                          <span className="flex items-center gap-1 text-[10px] text-emerald-600 font-medium">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Recherche commune officielle...
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Massy, Épinay-sur-Seine, Clamart..."
                        value={customCityInput}
                        onChange={(e) => setCustomCityInput(e.target.value)}
                        className={`w-full bg-emerald-50/50 border rounded-xl px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 outline-none font-medium ${
                          errors.ville ? 'border-rose-300 bg-rose-50' : 'border-emerald-300'
                        }`}
                      />
                      {errors.ville && <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.ville}</p>}
                    </div>
                  )}

                  {selectedCityMode !== 'autre' && (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Département
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Essonne (91), Seine-Saint-Denis (93)..."
                        value={formData.departement}
                        onChange={(e) => setFormData({ ...formData, departement: e.target.value })}
                        className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 outline-none font-medium"
                      />
                    </div>
                  )}
                </div>

                {/* Additional Geo Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedCityMode === 'autre' && (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Département
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Essonne (91), Seine-Saint-Denis (93)..."
                        value={formData.departement}
                        onChange={(e) => setFormData({ ...formData, departement: e.target.value })}
                        className="w-full bg-slate-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 outline-none font-medium"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Pays
                    </label>
                    <input
                      type="text"
                      value={formData.pays}
                      disabled
                      className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-600 font-medium"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 4: Champs Personnalisés Dynamiques (Matching Admin-added custom fields) */}
            <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-1 border-b border-emerald-200">
                <h3 className="font-bold text-emerald-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-emerald-600" />
                  <span>4. Renseignements Personnalisés / Libres</span>
                </h3>

                <button
                  type="button"
                  onClick={handleAddCustomField}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-xs transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ajouter une information</span>
                </button>
              </div>

              {customFields.length === 0 ? (
                <p className="text-xs text-slate-500 italic bg-slate-50 p-3 rounded-xl border border-slate-200">
                  Avez-vous d'autres informations particulières à préciser (ex: Cotisation, Rôle, Disponibilité) ? Cliquez sur "Ajouter une information".
                </p>
              ) : (
                <div className="space-y-2.5">
                  {customFields.map((cf) => (
                    <div key={cf.id} className="flex items-center gap-2 bg-emerald-50/50 p-2.5 rounded-2xl border border-emerald-200 text-xs">
                      <input
                        type="text"
                        placeholder="Intitulé (ex: Spécialité, Disponibilité...)"
                        value={cf.label}
                        onChange={(e) => handleUpdateCustomField(cf.id, 'label', e.target.value)}
                        className="w-1/2 bg-white border border-emerald-200 rounded-xl px-3 py-2 text-slate-800 focus:border-emerald-500 outline-none font-medium"
                      />
                      <input
                        type="text"
                        placeholder="Valeur"
                        value={cf.value}
                        onChange={(e) => handleUpdateCustomField(cf.id, 'value', e.target.value)}
                        className="w-1/2 bg-white border border-emerald-200 rounded-xl px-3 py-2 text-slate-800 focus:border-emerald-500 outline-none font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomField(cf.id)}
                        className="p-2 text-rose-600 hover:bg-rose-100 rounded-xl transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="pt-2 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={handleResetForm}
                className="px-4 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:underline cursor-pointer"
              >
                Réinitialiser le formulaire
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-[#2be39d] via-[#48c92a] to-[#8de02d] hover:brightness-105 text-emerald-950 text-sm font-bold rounded-2xl shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? 'Transmissions en cours...'
                    : editingDemandeId || editingTargetMemberId
                    ? 'Mettre à jour et renvoyer mes informations'
                    : 'Envoyer la demande'}
                </span>
              </button>
            </div>
          </form>
          );
        })()}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-6 border-t border-slate-800 text-xs text-center mt-auto">
        <div className="max-w-6xl mx-auto px-4 space-y-1">
          <p className="font-bold text-slate-300">MDF Connect – Espace membres • Mbok de France</p>
          <p className="text-[11px] text-slate-500">
            Un espace unique pour gérer, coordonner et connecter les membres de Mbok de France.
          </p>
        </div>
      </footer>
    </div>
  );
};
