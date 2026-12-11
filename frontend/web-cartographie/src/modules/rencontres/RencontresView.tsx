import React, { useState, useEffect, useMemo } from 'react';
import { 
  Rencontre, 
  RencontreResponse, 
  RencontreParticipation, 
  RencontreDureePresence, 
  UserRole, 
  AppUser, 
  Member,
  CustomZone
} from '@shared/types';
import { RencontreService } from '../../services/rencontreService';
import { RencontreFormModal } from './RencontreFormModal';
import { RencontreQrModal } from '../../../../web-rencontre/src/components/RencontreQrModal';
import { FRENCH_ZONES } from '../membres/AdminMemberFormModal';
import { exportToExcel, exportToCsv } from '../../utils/excelUtils';
import { 
  Calendar, 
  MapPin, 
  Clock, 
  Users, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Plus, 
  ExternalLink, 
  QrCode, 
  Download, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Share2, 
  PackageCheck, 
  Truck, 
  Wrench, 
  Utensils, 
  UserCheck, 
  Megaphone, 
  HeartHandshake, 
  Sparkles, 
  FileSpreadsheet, 
  Copy, 
  Check, 
  SlidersHorizontal,
  ChevronRight,
  TrendingUp,
  ArrowRight,
  X,
  RefreshCw,
  Lock,
  Unlock,
  Archive
} from 'lucide-react';

interface RencontresViewProps {
  userRole: UserRole;
  currentUser?: AppUser | null;
  members: Member[];
  customZones?: CustomZone[];
  users?: AppUser[];
  onShowToast: (message: string) => void;
  onOpenPublicSurvey?: (rencontreId?: string) => void;
  onSelectMember?: (member: Member) => void;
  appName?: string;
}

export type RencontreSubTab = 'dashboard' | 'rencontres' | 'participants' | 'organisation' | 'export';

export const RencontresView: React.FC<RencontresViewProps> = ({
  userRole,
  currentUser,
  members,
  customZones,
  users,
  onShowToast,
  onOpenPublicSurvey,
  onSelectMember,
  appName = 'MDF Connect'
}) => {
  // Rencontres State
  const [rencontres, setRencontres] = useState<Rencontre[]>(() => RencontreService.getRencontres());
  const [selectedRencontreId, setSelectedRencontreId] = useState<string>(() => {
    const active = RencontreService.getActiveRencontre();
    return active?.id || '';
  });

  const currentRencontre = useMemo(() => {
    return rencontres.find(r => r.id === selectedRencontreId) || rencontres[0] || null;
  }, [rencontres, selectedRencontreId]);

  // Responses State
  const [responses, setResponses] = useState<RencontreResponse[]>(() =>
    selectedRencontreId ? RencontreService.getResponses(selectedRencontreId) : []
  );

  // SubTab State
  const [activeSubTab, setActiveSubTab] = useState<RencontreSubTab>('dashboard');

  // Modals State
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [rencontreToEdit, setRencontreToEdit] = useState<Rencontre | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [responseToInspect, setResponseToInspect] = useState<RencontreResponse | null>(null);
  const [editResponseForm, setEditResponseForm] = useState<{
    nom: string;
    prenom: string;
    email: string;
    telephone: string;
    zone: string;
    ville: string;
    participation: RencontreParticipation;
    dureePresence: RencontreDureePresence;
    aideOrganisation: boolean;
    domainesAide: string[];
    autrePrecision: string;
    remarques: string;
  } | null>(null);

  // Filters State for Participants
  const [searchTerm, setSearchTerm] = useState('');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [participationFilter, setParticipationFilter] = useState('ALL');
  const [dureeFilter, setDureeFilter] = useState('ALL');
  const [aideFilter, setAideFilter] = useState('ALL');
  const [domaineFilter, setDomaineFilter] = useState('ALL');

  // Load and sync responses when selected rencontre changes
  useEffect(() => {
    if (currentRencontre?.id) {
      setResponses(RencontreService.getResponses(currentRencontre.id));
    } else {
      setResponses([]);
    }
  }, [currentRencontre?.id]);

  // Sync listener across tabs, storage events, and broadcast channels
  useEffect(() => {
    const handleSync = () => {
      const allR = RencontreService.getRencontres();
      setRencontres(allR);
      if (currentRencontre?.id) {
        setResponses(RencontreService.getResponses(currentRencontre.id));
      }
    };

    const unsubscribe = RencontreService.subscribe(handleSync);
    const interval = setInterval(handleSync, 2000);
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [currentRencontre?.id]);

  // Sync customZones & users fallback from localStorage if not passed or updated
  const [storedZones, setStoredZones] = useState<CustomZone[]>(() => {
    try {
      const raw = localStorage.getItem('mbok_de_france_custom_zones_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });
  const [storedUsers, setStoredUsers] = useState<AppUser[]>(() => {
    try {
      const raw = localStorage.getItem('mbok_de_france_users_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  useEffect(() => {
    const syncAdminConfig = () => {
      try {
        const zRaw = localStorage.getItem('mbok_de_france_custom_zones_v1');
        if (zRaw) setStoredZones(JSON.parse(zRaw));
      } catch {}
      try {
        const uRaw = localStorage.getItem('mbok_de_france_users_v1');
        if (uRaw) setStoredUsers(JSON.parse(uRaw));
      } catch {}
    };
    window.addEventListener('mbok_zones_updated', syncAdminConfig);
    window.addEventListener('mbok_users_updated', syncAdminConfig);
    window.addEventListener('storage', syncAdminConfig);
    return () => {
      window.removeEventListener('mbok_zones_updated', syncAdminConfig);
      window.removeEventListener('mbok_users_updated', syncAdminConfig);
      window.removeEventListener('storage', syncAdminConfig);
    };
  }, []);

  const effectiveZones = customZones && customZones.length > 0 ? customZones : storedZones;
  const effectiveUsers = users && users.length > 0 ? users : storedUsers;

  const availableZoneNames = useMemo(() => {
    const names = new Set<string>(FRENCH_ZONES);
    effectiveZones.forEach((z) => {
      if (z.name?.trim()) names.add(z.name.trim());
    });
    responses.forEach((r) => {
      if (r.zone?.trim()) names.add(r.zone.trim());
    });
    return Array.from(names);
  }, [effectiveZones, responses]);

  // Responses enriched automatically with the referent configured by Super Admin for their zone
  const resolvedResponses = useMemo(() => {
    return responses.map((r) => {
      const resolvedRef = RencontreService.resolveReferentForZone(r.zone, effectiveZones, effectiveUsers);
      return {
        ...r,
        resolvedReferentName: resolvedRef || 'Aucun référent attribué',
        isReferentAssigned: Boolean(resolvedRef)
      };
    });
  }, [responses, effectiveZones, effectiveUsers]);

  // Computed Stats
  const stats = useMemo(() => {
    if (!currentRencontre?.id) {
      return {
        total: 0,
        ouiCount: 0,
        nonCount: 0,
        incertainCount: 0,
        troisJoursCount: 0,
        weekendCount: 0,
        aideCount: 0,
        participationRate: 0,
        aideRate: 0,
        zoneStats: [],
        referentStats: [],
        domaineMap: {
          'Logistique': [],
          'Transport': [],
          'Installation / rangement': [],
          'Cuisine / repas': [],
          'Accueil': [],
          'Communication': [],
          'Autre': []
        }
      };
    }
    return RencontreService.getRencontreStats(currentRencontre.id, effectiveZones, effectiveUsers);
  }, [currentRencontre?.id, responses, effectiveZones, effectiveUsers]);

  // Filtered Participants (sorted by most recent activity: updatedAt or dateReponse)
  const filteredResponses = useMemo(() => {
    return resolvedResponses
      .filter((r) => {
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          const matchName = `${r.prenom} ${r.nom}`.toLowerCase().includes(q);
          const matchEmail = r.email ? r.email.toLowerCase().includes(q) : false;
          const matchTel = r.telephone ? r.telephone.includes(q) : false;
          const matchVille = r.ville ? r.ville.toLowerCase().includes(q) : false;
          const matchReferent = r.resolvedReferentName.toLowerCase().includes(q);
          if (!matchName && !matchEmail && !matchTel && !matchVille && !matchReferent) return false;
        }

        if (zoneFilter !== 'ALL' && r.zone !== zoneFilter) return false;
        if (participationFilter !== 'ALL' && r.participation !== participationFilter) return false;
        if (dureeFilter !== 'ALL' && r.dureePresence !== dureeFilter) return false;
        if (aideFilter === 'YES' && !r.aideOrganisation) return false;
        if (aideFilter === 'NO' && r.aideOrganisation) return false;
        if (domaineFilter !== 'ALL') {
          if (!r.domainesAide || !r.domainesAide.includes(domaineFilter)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.updatedAt || a.dateReponse).getTime() || 0;
        const timeB = new Date(b.updatedAt || b.dateReponse).getTime() || 0;
        return timeB - timeA;
      });
  }, [resolvedResponses, searchTerm, zoneFilter, participationFilter, dureeFilter, aideFilter, domaineFilter]);

  // Save/Update Rencontre
  const handleSaveRencontre = (saved: Rencontre) => {
    const updatedList = RencontreService.saveRencontre(saved);
    setRencontres(updatedList);
    setSelectedRencontreId(saved.id);
    setIsFormModalOpen(false);
    onShowToast(`Rencontre "${saved.nom}" enregistrée avec succès.`);
  };

  // Delete Rencontre
  const handleDeleteRencontre = (id: string, nom: string) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer définitivement la rencontre "${nom}" et ses réponses associées ?`)) {
      const updatedList = RencontreService.deleteRencontre(id);
      setRencontres(updatedList);
      const nextId = selectedRencontreId === id ? (updatedList[0]?.id || '') : selectedRencontreId;
      if (selectedRencontreId === id) {
        setSelectedRencontreId(nextId);
      }
      setResponses(nextId ? RencontreService.getResponses(nextId) : []);
      onShowToast(`Rencontre "${nom}" supprimée définitivement.`);
    }
  };

  // Delete Response
  const handleDeleteResponse = (id: string, nomPrenom: string) => {
    if (window.confirm(`Supprimer définitivement la réponse de ${nomPrenom} ?`)) {
      const updated = RencontreService.deleteResponse(id);
      setResponses(currentRencontre ? updated.filter(r => r.rencontreId === currentRencontre.id) : []);
      onShowToast(`Réponse de ${nomPrenom} supprimée définitivement.`);
    }
  };

  // Open participant response inspect/edit modal
  const handleOpenResponseModal = (resp: RencontreResponse) => {
    setResponseToInspect(resp);
    setEditResponseForm({
      nom: resp.nom,
      prenom: resp.prenom,
      email: resp.email || '',
      telephone: resp.telephone || '',
      zone: resp.zone || 'Île-de-France',
      ville: resp.ville || '',
      participation: resp.participation,
      dureePresence: resp.dureePresence || 'TROIS_JOURS',
      aideOrganisation: resp.aideOrganisation,
      domainesAide: resp.domainesAide || [],
      autrePrecision: resp.autrePrecision || '',
      remarques: resp.remarques || ''
    });
  };

  const handleSurveyStateAction = (
    rencontreId: string,
    action: 'OPEN' | 'CLOSE' | 'ARCHIVE',
    nom: string
  ) => {
    const updatedList = RencontreService.setSurveyState(rencontreId, action);
    setRencontres(updatedList);
    if (action === 'CLOSE') {
      onShowToast(`Le formulaire "${nom}" est désormais fermé aux réponses.`);
    } else if (action === 'ARCHIVE') {
      onShowToast(`Le formulaire "${nom}" a été archivé.`);
    } else {
      onShowToast(`Le formulaire "${nom}" est ouvert aux réponses.`);
    }
  };

  const handleSaveEditedResponse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!responseToInspect || !editResponseForm) return;
    const isOui = editResponseForm.participation === 'OUI';
    const result = RencontreService.submitResponse({
      id: responseToInspect.id,
      rencontreId: responseToInspect.rencontreId,
      memberId: responseToInspect.memberId,
      nom: editResponseForm.nom.trim(),
      prenom: editResponseForm.prenom.trim(),
      email: editResponseForm.email.trim(),
      telephone: editResponseForm.telephone.trim(),
      zone: editResponseForm.zone,
      ville: editResponseForm.ville.trim(),
      participation: editResponseForm.participation,
      dureePresence: isOui ? editResponseForm.dureePresence : undefined,
      aideOrganisation: isOui ? editResponseForm.aideOrganisation : false,
      domainesAide: isOui && editResponseForm.aideOrganisation ? editResponseForm.domainesAide : [],
      autrePrecision: isOui && editResponseForm.aideOrganisation && editResponseForm.autrePrecision ? editResponseForm.autrePrecision : undefined,
      remarques: isOui ? editResponseForm.remarques.trim() : ''
    }, { bypassClosedCheck: true });

    if (result.success) {
      setResponses(RencontreService.getResponses(currentRencontre.id));
      setResponseToInspect(null);
      setEditResponseForm(null);
      onShowToast(`Réponse de ${editResponseForm.prenom} ${editResponseForm.nom} mise à jour.`);
    }
  };

  // Export Excel
  const handleExportExcel = () => {
    const rows = filteredResponses.map((r, i) => ({
      'N°': i + 1,
      'Nom': r.nom,
      'Prénom': r.prenom,
      'Email': r.email,
      'Téléphone': r.telephone,
      'Zone': r.zone,
      'Ville': r.ville || '',
      'Référent': r.resolvedReferentName,
      'Participation': r.participation === 'OUI' ? 'Oui (Présent)' : r.participation === 'NON' ? 'Non (Absent)' : 'Incertain',
      'Durée de présence': r.dureePresence === 'TROIS_JOURS' ? 'Les 3 jours' : r.dureePresence === 'WEEK_END' ? 'Week-end uniquement' : '',
      'Aide organisation': r.aideOrganisation ? 'Oui' : 'Non',
      'Domaines d\'aide': r.domainesAide ? r.domainesAide.join(', ') : '',
      'Précisions autre': r.autrePrecision || '',
      'Remarques': r.remarques || '',
      'Date de réponse': new Date(r.dateReponse).toLocaleDateString('fr-FR'),
      'Dernière mise à jour': r.updatedAt ? new Date(r.updatedAt).toLocaleDateString('fr-FR') : ''
    }));

    exportToExcel(rows, `Participants_${currentRencontre.nom.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`);
    onShowToast(`Export Excel généré avec ${rows.length} lignes.`);
  };

  // Export CSV
  const handleExportCsv = () => {
    const rows = filteredResponses.map((r, i) => ({
      'N°': i + 1,
      'Nom': r.nom,
      'Prénom': r.prenom,
      'Email': r.email,
      'Téléphone': r.telephone,
      'Zone': r.zone,
      'Ville': r.ville || '',
      'Référent': r.resolvedReferentName,
      'Participation': r.participation === 'OUI' ? 'Oui' : r.participation === 'NON' ? 'Non' : 'Incertain',
      'Durée': r.dureePresence === 'TROIS_JOURS' ? '3 jours' : r.dureePresence === 'WEEK_END' ? 'Week-end' : '',
      'Aide': r.aideOrganisation ? 'Oui' : 'Non',
      'Domaines': r.domainesAide ? r.domainesAide.join(';') : '',
      'Précisions': r.autrePrecision || '',
      'Date': new Date(r.dateReponse).toLocaleDateString('fr-FR'),
      'Mise à jour': r.updatedAt ? new Date(r.updatedAt).toLocaleDateString('fr-FR') : ''
    }));

    if (!currentRencontre) return;
    exportToCsv(rows, `Participants_${currentRencontre.nom.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`);
    onShowToast(`Export CSV généré.`);
  };

  if (!currentRencontre) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-emerald-100 shadow-xs text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-2xl">
            🕌
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-black text-slate-900 font-['Outfit',sans-serif]">
              Aucune rencontre enregistrée
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Toutes les rencontres ont été supprimées. Créez une nouvelle rencontre pour lancer un nouveau sondage.
            </p>
          </div>
          {userRole === 'admin' && (
            <button
              onClick={() => {
                setRencontreToEdit(null);
                setIsFormModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Créer une rencontre</span>
            </button>
          )}
        </div>

        {isFormModalOpen && (
          <RencontreFormModal
            rencontre={rencontreToEdit}
            isOpen={isFormModalOpen}
            onClose={() => setIsFormModalOpen(false)}
            onSave={handleSaveRencontre}
          />
        )}
      </div>
    );
  }

  const surveyUrl = typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}?app=rencontre&rencontre=${currentRencontre.id}`
    : `https://mbokdefrance.org?app=rencontre&rencontre=${currentRencontre.id}`;

  const invitationMessage = `السلام عليكم ورحمة الله وبركاته

Nous avons le plaisir de vous annoncer que la ${currentRencontre.nom} se tiendra du ${currentRencontre.dateAffichage || '25 au 27 décembre'} à ${currentRencontre.lieu} (${currentRencontre.adresse}).

Afin d'anticiper au mieux la logistique, merci de compléter le formulaire de participation via le lien ci-dessous :
👉 ${surveyUrl}

Fraternellement,
Le Bureau Mbok de France (MDF)`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(surveyUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    onShowToast('Lien du sondage copié !');
  };

  const handleCopyInvitationMessage = () => {
    navigator.clipboard.writeText(invitationMessage);
    setCopiedMessage(true);
    setTimeout(() => setCopiedMessage(false), 2000);
    onShowToast('Message d\'invitation copié dans le presse-papier !');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Top Banner & Rencontre Selector */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-emerald-100 shadow-xs relative overflow-hidden">
        {(() => {
          const effectiveStatus = RencontreService.getEffectiveStatus(currentRencontre);
          const isClosed = RencontreService.isSurveyClosed(currentRencontre);

          return (
            <>
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                
                {/* Left: Rencontre Title & Metadata */}
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap shrink-0">
                      🕌 {appName} – Rencontres
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 ${
                      effectiveStatus === 'SONDAGE_OUVERT'
                        ? 'bg-emerald-600 text-white'
                        : effectiveStatus === 'SONDAGE_FERME'
                        ? 'bg-amber-600 text-white'
                        : effectiveStatus === 'PREPARATION'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-600 text-white'
                    }`}>
                      {RencontreService.getStatusLabel(currentRencontre)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {/* Selector dropdown */}
                    <select
                      value={selectedRencontreId}
                      onChange={(e) => setSelectedRencontreId(e.target.value)}
                      aria-label="Sélectionner la rencontre active"
                      className="text-lg sm:text-2xl font-black text-slate-900 bg-transparent border-b-2 border-emerald-500 pb-0.5 outline-none cursor-pointer font-['Outfit',sans-serif]"
                    >
                      {rencontres.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.nom} ({r.annee}) — {r.lieu}
                        </option>
                      ))}
                    </select>

                    {userRole === 'admin' && (
                      <button
                        onClick={() => {
                          setRencontreToEdit(currentRencontre);
                          setIsFormModalOpen(true);
                        }}
                        className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                        title="Modifier les détails de la rencontre"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 font-semibold mt-1 flex flex-wrap items-center gap-3">
                    <span>📅 {currentRencontre.dateAffichage || 'Dates non fixées'}</span>
                    <span>•</span>
                    <span>📍 {currentRencontre.adresse || currentRencontre.lieu}</span>
                  </p>
                </div>

                {/* Right Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  
                  {/* Open Public Survey */}
                  <button
                    onClick={() => {
                      if (onOpenPublicSurvey) {
                        onOpenPublicSurvey(currentRencontre.id);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-emerald-700 via-emerald-800 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Ouvrir {appName} – Rencontres</span>
                  </button>

                  {/* QR Code */}
                  <button
                    onClick={() => setIsQrModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                    title="QR Code pour affiches et partages"
                  >
                    <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="hidden sm:inline">QR Code</span>
                  </button>

                  {/* Copy Link */}
                  <button
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                    title="Copier le lien public"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">{copiedLink ? 'Copié' : 'Lien'}</span>
                  </button>

                  {/* Add Rencontre (Admin) */}
                  {userRole === 'admin' && (
                    <button
                      onClick={() => {
                        setRencontreToEdit(null);
                        setIsFormModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Nouvelle rencontre</span>
                    </button>
                  )}

                </div>

              </div>

              {/* Bureau Survey Lifecycle Controls */}
              {userRole === 'admin' && (
                <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mr-1">
                      Contrôle du formulaire :
                    </span>

                    <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => handleSurveyStateAction(currentRencontre.id, 'OPEN', currentRencontre.nom)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                          !isClosed
                            ? 'bg-emerald-700 text-white shadow-xs'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Laisser ouvert</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSurveyStateAction(currentRencontre.id, 'CLOSE', currentRencontre.nom)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                          effectiveStatus === 'SONDAGE_FERME'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Fermer</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSurveyStateAction(currentRencontre.id, 'ARCHIVE', currentRencontre.nom)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                          effectiveStatus === 'ARCHIVEE'
                            ? 'bg-slate-800 text-white shadow-xs'
                            : 'text-slate-700 hover:bg-white'
                        }`}
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>Archiver</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          );
        })()}

        {/* Sub-Navigation Tabs */}
        <div className="flex items-center gap-1.5 border-t border-slate-100 mt-5 pt-3 overflow-x-auto no-scrollbar">
          
          <button
            onClick={() => setActiveSubTab('dashboard')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSubTab === 'dashboard'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>📊</span>
            <span>Tableau de bord</span>
          </button>

          <button
            onClick={() => setActiveSubTab('participants')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSubTab === 'participants'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>👥</span>
            <span>Participants ({responses.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('organisation')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSubTab === 'organisation'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>🤝</span>
            <span>Organisation ({stats.aideCount} volontaires)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('rencontres')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSubTab === 'rencontres'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>🗓️</span>
            <span>Toutes les rencontres ({rencontres.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('export')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeSubTab === 'export'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>⚙️</span>
            <span>Export & Partage</span>
          </button>

        </div>

      </div>

      {/* ========================================================= */}
      {/* 1. SUBTAB : DASHBOARD */}
      {/* ========================================================= */}
      {activeSubTab === 'dashboard' && (
        <div className="space-y-6">
          
          {/* Main Key KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            
            {/* Total Réponses */}
            <div 
              onClick={() => {
                setParticipationFilter('ALL');
                setDureeFilter('ALL');
                setAideFilter('ALL');
                setDomaineFilter('ALL');
                setZoneFilter('ALL');
                setSearchTerm('');
                setActiveSubTab('participants');
              }}
              className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-slate-400 hover:shadow-md transition-all cursor-pointer group shadow-2xs"
              title="Cliquer pour voir toutes les réponses"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 block uppercase tracking-wider group-hover:text-slate-900">
                  Total Réponses
                </span>
                <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                  Voir tout →
                </span>
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl sm:text-3xl font-black text-slate-900">{stats.total}</span>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  100%
                </span>
              </div>
            </div>

            {/* Participants confirmés (Oui) */}
            <div 
              onClick={() => {
                setParticipationFilter('OUI');
                setDureeFilter('ALL');
                setAideFilter('ALL');
                setDomaineFilter('ALL');
                setZoneFilter('ALL');
                setSearchTerm('');
                setActiveSubTab('participants');
              }}
              className="bg-white p-4 rounded-2xl border border-emerald-200 hover:border-emerald-500 hover:shadow-md transition-all cursor-pointer group shadow-2xs bg-gradient-to-br from-emerald-50/40 to-white"
              title="Cliquer pour voir les participants confirmés (Oui)"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-800 block uppercase tracking-wider group-hover:text-emerald-950">
                  Participants confirmés (Oui)
                </span>
                <span className="text-[10px] font-bold text-emerald-700 opacity-0 group-hover:opacity-100 transition-opacity">
                  Filtrer →
                </span>
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl sm:text-3xl font-black text-emerald-950">{stats.ouiCount}</span>
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                  {stats.participationRate}%
                </span>
              </div>
            </div>

            {/* Aide Organisation (Bénévoles) */}
            <div 
              onClick={() => {
                setParticipationFilter('ALL');
                setAideFilter('YES');
                setDureeFilter('ALL');
                setDomaineFilter('ALL');
                setZoneFilter('ALL');
                setSearchTerm('');
                setActiveSubTab('participants');
              }}
              className="bg-white p-4 rounded-2xl border border-teal-200 hover:border-teal-500 hover:shadow-md transition-all cursor-pointer group shadow-2xs bg-gradient-to-br from-teal-50/40 to-white"
              title="Cliquer pour voir les bénévoles pour l'aide à l'organisation"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-teal-800 block uppercase tracking-wider group-hover:text-teal-950">
                  Aide Organisation (Bénévoles)
                </span>
                <span className="text-[10px] font-bold text-teal-700 opacity-0 group-hover:opacity-100 transition-opacity">
                  Filtrer →
                </span>
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl sm:text-3xl font-black text-teal-950">{stats.aideCount}</span>
                <span className="text-[11px] font-bold text-teal-800 bg-teal-100 px-2 py-0.5 rounded-full">
                  {stats.aideRate}%
                </span>
              </div>
            </div>

            {/* Durée (3 jours vs Week-end) */}
            <div 
              className="bg-white p-4 rounded-2xl border border-amber-200 shadow-2xs bg-gradient-to-br from-amber-50/30 to-white flex flex-col justify-between"
            >
              <span className="text-[11px] font-bold text-amber-800 block uppercase tracking-wider">
                Durée (3 jours vs Week-end)
              </span>
              <div className="flex items-center gap-1.5 mt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setParticipationFilter('OUI');
                    setDureeFilter('TROIS_JOURS');
                    setAideFilter('ALL');
                    setDomaineFilter('ALL');
                    setZoneFilter('ALL');
                    setSearchTerm('');
                    setActiveSubTab('participants');
                  }}
                  className="flex-1 py-1 px-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-950 font-black rounded-lg text-xs transition cursor-pointer text-center"
                  title="Filtrer les participants 3 jours"
                >
                  {stats.troisJoursCount} <span className="font-semibold text-[10px] text-emerald-800">3j</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setParticipationFilter('OUI');
                    setDureeFilter('WEEK_END');
                    setAideFilter('ALL');
                    setDomaineFilter('ALL');
                    setZoneFilter('ALL');
                    setSearchTerm('');
                    setActiveSubTab('participants');
                  }}
                  className="flex-1 py-1 px-2 bg-teal-100 hover:bg-teal-200 text-teal-950 font-black rounded-lg text-xs transition cursor-pointer text-center"
                  title="Filtrer les participants Week-end"
                >
                  {stats.weekendCount} <span className="font-semibold text-[10px] text-teal-800">WE</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setParticipationFilter('INCERTAIN');
                    setDureeFilter('ALL');
                    setAideFilter('ALL');
                    setDomaineFilter('ALL');
                    setZoneFilter('ALL');
                    setSearchTerm('');
                    setActiveSubTab('participants');
                  }}
                  className="py-1 px-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold rounded-lg text-[10px] transition cursor-pointer text-center"
                  title="Filtrer les incertains"
                >
                  {stats.incertainCount} ?
                </button>
              </div>
            </div>

          </div>

          {/* Section Charts : Participation & Durée */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Chart 1: Participation */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <span>📊 Participation au sondage</span>
                </h4>
                <span className="text-xs font-bold text-slate-500">{stats.total} réponses</span>
              </div>

              <div className="space-y-3 text-xs">
                <div
                  onClick={() => {
                    setParticipationFilter('OUI');
                    setDureeFilter('ALL');
                    setAideFilter('ALL');
                    setDomaineFilter('ALL');
                    setZoneFilter('ALL');
                    setSearchTerm('');
                    setActiveSubTab('participants');
                  }}
                  className="p-2 -mx-2 rounded-xl hover:bg-emerald-50/60 transition cursor-pointer group"
                  title="Cliquer pour filtrer les participants présents (Oui)"
                >
                  <div className="flex justify-between font-bold mb-1">
                    <span className="text-emerald-900 group-hover:underline">🟢 Oui (Présent)</span>
                    <span>{stats.ouiCount} ({stats.total > 0 ? Math.round((stats.ouiCount / stats.total) * 100) : 0}%)</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                      style={{ width: `${stats.total > 0 ? (stats.ouiCount / stats.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>

                <div
                  onClick={() => {
                    setParticipationFilter('NON');
                    setDureeFilter('ALL');
                    setAideFilter('ALL');
                    setDomaineFilter('ALL');
                    setZoneFilter('ALL');
                    setSearchTerm('');
                    setActiveSubTab('participants');
                  }}
                  className="p-2 -mx-2 rounded-xl hover:bg-rose-50/60 transition cursor-pointer group"
                  title="Cliquer pour filtrer les absents (Non)"
                >
                  <div className="flex justify-between font-bold mb-1">
                    <span className="text-rose-900 group-hover:underline">🔴 Non (Absent)</span>
                    <span>{stats.nonCount} ({stats.total > 0 ? Math.round((stats.nonCount / stats.total) * 100) : 0}%)</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-500 rounded-full transition-all duration-500"
                      style={{ width: `${stats.total > 0 ? (stats.nonCount / stats.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>

                <div
                  onClick={() => {
                    setParticipationFilter('INCERTAIN');
                    setDureeFilter('ALL');
                    setAideFilter('ALL');
                    setDomaineFilter('ALL');
                    setZoneFilter('ALL');
                    setSearchTerm('');
                    setActiveSubTab('participants');
                  }}
                  className="p-2 -mx-2 rounded-xl hover:bg-amber-50/60 transition cursor-pointer group"
                  title="Cliquer pour filtrer les incertains"
                >
                  <div className="flex justify-between font-bold mb-1">
                    <span className="text-amber-900 group-hover:underline">🟡 Incertain (Je ne sais pas encore)</span>
                    <span>{stats.incertainCount} ({stats.total > 0 ? Math.round((stats.incertainCount / stats.total) * 100) : 0}%)</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full transition-all duration-500"
                      style={{ width: `${stats.total > 0 ? (stats.incertainCount / stats.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Chart 2: Durée de présence */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <span>⏱️ Durée de présence confirmée</span>
                </h4>
                <span className="text-xs font-bold text-emerald-800">{stats.ouiCount} participants</span>
              </div>

              <div className="space-y-3 text-xs">
                <div
                  onClick={() => {
                    setParticipationFilter('OUI');
                    setDureeFilter('TROIS_JOURS');
                    setAideFilter('ALL');
                    setDomaineFilter('ALL');
                    setZoneFilter('ALL');
                    setSearchTerm('');
                    setActiveSubTab('participants');
                  }}
                  className="p-2 -mx-2 rounded-xl hover:bg-emerald-50/60 transition cursor-pointer group"
                  title="Cliquer pour filtrer les participants présents les 3 jours"
                >
                  <div className="flex justify-between font-bold mb-1">
                    <span className="text-slate-800 group-hover:text-emerald-950 group-hover:underline">Les trois jours (Vendredi au Dimanche)</span>
                    <span className="font-extrabold">{stats.troisJoursCount} ({stats.ouiCount > 0 ? Math.round((stats.troisJoursCount / stats.ouiCount) * 100) : 0}%)</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-800 rounded-full transition-all duration-500"
                      style={{ width: `${stats.ouiCount > 0 ? (stats.troisJoursCount / stats.ouiCount) * 100 : 0}%` }}
                    />
                  </div>
                </div>

                <div
                  onClick={() => {
                    setParticipationFilter('OUI');
                    setDureeFilter('WEEK_END');
                    setAideFilter('ALL');
                    setDomaineFilter('ALL');
                    setZoneFilter('ALL');
                    setSearchTerm('');
                    setActiveSubTab('participants');
                  }}
                  className="p-2 -mx-2 rounded-xl hover:bg-teal-50/60 transition cursor-pointer group"
                  title="Cliquer pour filtrer les participants présents uniquement le week-end"
                >
                  <div className="flex justify-between font-bold mb-1">
                    <span className="text-slate-800 group-hover:text-teal-950 group-hover:underline">Le week-end uniquement (Samedi et Dimanche)</span>
                    <span className="font-extrabold">{stats.weekendCount} ({stats.ouiCount > 0 ? Math.round((stats.weekendCount / stats.ouiCount) * 100) : 0}%)</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-600 rounded-full transition-all duration-500"
                      style={{ width: `${stats.ouiCount > 0 ? (stats.weekendCount / stats.ouiCount) * 100 : 0}%` }}
                    />
                  </div>
                </div>

                <div 
                  onClick={() => {
                    setParticipationFilter('ALL');
                    setAideFilter('YES');
                    setDureeFilter('ALL');
                    setDomaineFilter('ALL');
                    setZoneFilter('ALL');
                    setSearchTerm('');
                    setActiveSubTab('participants');
                  }}
                  className="p-3 bg-emerald-50 hover:bg-emerald-100/80 rounded-2xl border border-emerald-100 flex items-center justify-between text-xs mt-2 transition cursor-pointer group"
                  title="Cliquer pour voir la liste des volontaires"
                >
                  <span className="font-bold text-emerald-950 group-hover:underline flex items-center gap-1.5">
                    <span>🤝</span>
                    <span>Volontaires pour aider :</span>
                  </span>
                  <span className="font-black text-emerald-800 text-sm flex items-center gap-1">
                    <span>{stats.aideCount} volontaires</span>
                    <span className="text-[10px] text-emerald-600">→</span>
                  </span>
                </div>
              </div>
            </div>

          </div>

          {/* Section: Répartition géographique des participants par Zone */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <span>📍 Répartition géographique des participants par zone</span>
                </h4>
                <p className="text-xs text-slate-500 font-medium">
                  Vue consolidée par région pour anticiper les flux, navettes et transports
                </p>
              </div>
              <button
                onClick={() => setActiveSubTab('participants')}
                className="text-xs font-bold text-emerald-800 hover:text-emerald-950 hover:underline flex items-center gap-1 cursor-pointer self-start sm:self-auto"
              >
                <span>Voir la liste détaillée</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {stats.zoneStats.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                Aucune réponse enregistrée pour le moment.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {stats.zoneStats.map((z) => {
                  const pct = stats.ouiCount > 0 ? Math.round((z.participants / stats.ouiCount) * 100) : 0;
                  const zoneRef = RencontreService.resolveReferentForZone(z.zone, effectiveZones, effectiveUsers);
                  return (
                    <div 
                      key={z.zone} 
                      onClick={() => {
                        setZoneFilter(z.zone);
                        setActiveSubTab('participants');
                      }}
                      className="flex flex-col p-3 bg-slate-50/70 hover:bg-emerald-50/50 rounded-2xl border border-slate-100 hover:border-emerald-200 transition cursor-pointer group"
                      title={`Filtrer les participants de la zone ${z.zone}`}
                    >
                      <div className="flex items-center justify-between font-bold text-xs mb-1.5">
                        <div className="flex flex-col">
                          <span className="text-slate-900 group-hover:text-emerald-950 font-extrabold flex items-center gap-1.5">
                            <span>{z.zone}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500">
                            {zoneRef ? `Réf. : ${zoneRef}` : 'Aucun référent attribué'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-900 font-black">
                            {z.participants} <span className="text-[10px] font-semibold text-slate-500">confirmés</span>
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({z.total} rép.)
                          </span>
                        </div>
                      </div>
                      
                      <div className="w-full h-2 bg-slate-200/70 rounded-full overflow-hidden mb-1.5">
                        <div
                          className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
                        <span>{pct}% des participants</span>
                        {z.aide > 0 ? (
                          <span className="font-bold text-teal-800 bg-teal-50 px-2 py-0.2 rounded-md border border-teal-200">
                            🤝 {z.aide} volontaire{z.aide > 1 ? 's' : ''} aide
                          </span>
                        ) : (
                          <span className="text-slate-400">Aucun volontaire</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}

      {/* ========================================================= */}
      {/* 2. SUBTAB : PARTICIPANTS LIST & FILTERS */}
      {/* ========================================================= */}
      {activeSubTab === 'participants' && (
        <div className="space-y-4">
          
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              
              {/* Search */}
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Rechercher par nom, email, ville, référent..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
              </div>

              {/* Zone filter */}
              <div>
                <select
                  value={zoneFilter}
                  onChange={(e) => setZoneFilter(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                >
                  <option value="ALL">Toutes les zones</option>
                  {availableZoneNames.map(z => <option key={z} value={z}>{z}</option>)}
                </select>
              </div>

              {/* Participation filter */}
              <div>
                <select
                  value={participationFilter}
                  onChange={(e) => setParticipationFilter(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                >
                  <option value="ALL">Toutes réponses</option>
                  <option value="OUI">Oui (Présents)</option>
                  <option value="NON">Non (Absents)</option>
                  <option value="INCERTAIN">Incertains</option>
                </select>
              </div>

              {/* Durée filter */}
              <div>
                <select
                  value={dureeFilter}
                  onChange={(e) => setDureeFilter(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                >
                  <option value="ALL">Toute durée</option>
                  <option value="TROIS_JOURS">3 jours</option>
                  <option value="WEEK_END">Week-end</option>
                </select>
              </div>

              {/* Aide filter */}
              <div>
                <select
                  value={aideFilter}
                  onChange={(e) => setAideFilter(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                >
                  <option value="ALL">Aide : Tous</option>
                  <option value="YES">Volontaires (Oui)</option>
                  <option value="NO">Non volontaires</option>
                </select>
              </div>

            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
              <span className="font-semibold">
                Affichage de <strong className="text-slate-900">{filteredResponses.length}</strong> réponse(s) filtrée(s) sur {responses.length} au total
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportExcel}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Export Excel</span>
                </button>
                <button
                  onClick={handleExportCsv}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Zone & Référent</th>
                    <th className="px-4 py-3 text-center">Participation</th>
                    <th className="px-4 py-3">Durée</th>
                    <th className="px-4 py-3">Aide & Domaines</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredResponses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-slate-400">
                        Aucun participant ne correspond aux filtres actuels.
                      </td>
                    </tr>
                  ) : (
                    filteredResponses.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition">
                        
                        {/* Name */}
                        <td className="px-4 py-3">
                          <div className="font-extrabold text-slate-900 flex items-center gap-2 flex-wrap">
                            <span>{r.prenom} {r.nom}</span>
                            {r.memberId && (
                              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-bold">
                                MDF
                              </span>
                            )}
                            {r.updatedAt && (
                              <span
                                className="inline-flex items-center gap-1 text-[10px] text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded-full font-bold"
                                title={`Réponse modifiée le ${new Date(r.updatedAt).toLocaleString('fr-FR')}`}
                              >
                                <RefreshCw className="w-2.5 h-2.5" />
                                <span>Mis à jour le {new Date(r.updatedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}</span>
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 block">{r.ville || 'Ville non précisée'}</span>
                          {r.remarques && (
                            <span className="text-[11px] text-slate-500 italic block mt-0.5 line-clamp-1" title={r.remarques}>
                              « {r.remarques} »
                            </span>
                          )}
                        </td>

                        {/* Contact */}
                        <td className="px-4 py-3 text-[11px]">
                          <div className="text-slate-800 font-medium">{r.email || '-'}</div>
                          <div className="text-slate-500 font-mono">{r.telephone || '-'}</div>
                        </td>

                        {/* Zone & Référent */}
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-800">{r.zone}</div>
                          {r.isReferentAssigned ? (
                            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 mt-0.5">
                              <UserCheck className="w-3 h-3 shrink-0" />
                              <span>{r.resolvedReferentName}</span>
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-400 italic mt-0.5">
                              Aucun référent attribué
                            </div>
                          )}
                        </td>

                        {/* Participation Badge */}
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                            r.participation === 'OUI'
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              : r.participation === 'NON'
                              ? 'bg-rose-100 text-rose-900 border border-rose-300'
                              : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}>
                            {r.participation === 'OUI' ? '✓ Oui' : r.participation === 'NON' ? '✕ Non' : '? Incertain'}
                          </span>
                        </td>

                        {/* Durée */}
                        <td className="px-4 py-3 font-semibold text-slate-700">
                          {r.dureePresence === 'TROIS_JOURS' ? (
                            <span className="text-emerald-900 font-bold">3 jours</span>
                          ) : r.dureePresence === 'WEEK_END' ? (
                            <span className="text-teal-900 font-bold">Week-end</span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        {/* Aide organisation */}
                        <td className="px-4 py-3">
                          {r.aideOrganisation ? (
                            <div className="space-y-1">
                              <span className="text-[10px] font-extrabold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                                🤝 Volontaire
                              </span>
                              {r.domainesAide && r.domainesAide.length > 0 && (
                                <div className="flex flex-wrap gap-1 max-w-xs">
                                  {r.domainesAide.map(d => (
                                    <span key={d} className="text-[9px] bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-medium">
                                      {d}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {r.autrePrecision && (
                                <div className="text-[10px] text-slate-500 italic">
                                  "{r.autrePrecision}"
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Non</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenResponseModal(r)}
                              className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                              title="Consulter ou modifier la réponse"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteResponse(r.id, `${r.prenom} ${r.nom}`)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="Supprimer la réponse"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>

                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================= */}
      {/* 3. SUBTAB : ORGANISATION DES BÉNÉVOLES */}
      {/* ========================================================= */}
      {activeSubTab === 'organisation' && (
        <div className="space-y-6">
          
          <div className="bg-white p-5 rounded-3xl border border-emerald-100 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-slate-900 font-['Outfit',sans-serif]">
                Pôles & Équipes d'organisation bénévoles
              </h3>
              <p className="text-xs text-slate-500">
                Membres ayant exprimé leur souhait d'aider à la préparation et au déroulement de la {currentRencontre.nom}.
              </p>
            </div>
            <span className="text-xs font-extrabold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              {stats.aideCount} bénévoles mobilisés
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            
            {[
              { id: 'Logistique', title: 'Logistique & Flux', icon: PackageCheck, color: 'emerald' },
              { id: 'Transport', title: 'Transport & Covoiturage', icon: Truck, color: 'blue' },
              { id: 'Installation / rangement', title: 'Installation & Rangement', icon: Wrench, color: 'amber' },
              { id: 'Cuisine / repas', title: 'Cuisine & Restauration', icon: Utensils, color: 'rose' },
              { id: 'Accueil', title: 'Accueil & Émargement', icon: UserCheck, color: 'purple' },
              { id: 'Communication', title: 'Communication & Médias', icon: Megaphone, color: 'teal' },
              { id: 'Autre', title: 'Autres compétences', icon: HeartHandshake, color: 'slate' },
            ].map((pole) => {
              const Icon = pole.icon;
              const volunteers = stats.domaineMap[pole.id] || [];

              return (
                <div key={pole.id} className="bg-white rounded-3xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold">
                          <Icon className="w-4 h-4" />
                        </div>
                        <h4 className="font-extrabold text-slate-900 text-xs">{pole.title}</h4>
                      </div>
                      <span className="text-xs font-black text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                        {volunteers.length}
                      </span>
                    </div>

                    <div className="space-y-2 mt-3 divide-y divide-slate-100 text-xs">
                      {volunteers.length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic py-2">
                          Aucun bénévole pour l'instant dans ce pôle.
                        </p>
                      ) : (
                        volunteers.map((v) => (
                          <div key={v.id} className="pt-2">
                            <div className="flex justify-between font-bold text-slate-800">
                              <span>{v.prenom} {v.nom}</span>
                              <span className="text-[10px] text-slate-500">{v.zone}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-2">
                              <span>📞 {v.telephone || '-'}</span>
                              <span>✉️ {v.email || '-'}</span>
                            </div>
                            {v.autrePrecision && (
                              <div className="text-[10px] text-emerald-800 italic mt-0.5">
                                Précision : "{v.autrePrecision}"
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {volunteers.length > 0 && (
                    <div className="pt-3 mt-3 border-t border-slate-100 text-right">
                      <button
                        onClick={() => {
                          const emails = volunteers.map(v => v.email).filter(Boolean).join('; ');
                          navigator.clipboard.writeText(emails);
                          onShowToast(`Emails du pôle ${pole.title} copiés !`);
                        }}
                        className="text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
                      >
                        Copier les emails ({volunteers.length})
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

          </div>

        </div>
      )}

      {/* ========================================================= */}
      {/* 4. SUBTAB : GESTION DES RENCONTRES (CYCLE DE VIE) */}
      {/* ========================================================= */}
      {activeSubTab === 'rencontres' && (
        <div className="space-y-4">
          
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
              Historique & Programmation des rencontres MDF
            </h3>
            {userRole === 'admin' && (
              <button
                onClick={() => {
                  setRencontreToEdit(null);
                  setIsFormModalOpen(true);
                }}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Créer une rencontre</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rencontres.map((r) => {
              const isSelected = r.id === currentRencontre.id;
              const rResponses = RencontreService.getResponses(r.id);
              const rParticipants = rResponses.filter(resp => resp.participation === 'OUI').length;
              const effStatus = RencontreService.getEffectiveStatus(r);
              const isRClosed = RencontreService.isSurveyClosed(r);

              return (
                <div
                  key={r.id}
                  className={`bg-white rounded-3xl p-5 border transition shadow-2xs relative ${
                    isSelected ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                          Édition {r.annee}
                        </span>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase ${
                          effStatus === 'SONDAGE_OUVERT'
                            ? 'bg-emerald-600 text-white'
                            : effStatus === 'SONDAGE_FERME'
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-600 text-white'
                        }`}>
                          {RencontreService.getStatusLabel(r)}
                        </span>
                      </div>
                      <h4 className="text-base font-black text-slate-900">{r.nom}</h4>
                    </div>

                    {r.isDefault && (
                      <span className="text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
                        ⭐ Active par défaut
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 mb-3">
                    📍 {r.lieu} ({r.adresse}) • 📅 {r.dateAffichage || `${r.dateDebut} au ${r.dateFin}`}
                  </p>

                  <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-2xl text-xs mb-3">
                    <div>
                      <span className="text-slate-400 text-[10px] block">Réponses</span>
                      <strong className="text-slate-900">{rResponses.length}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] block">Participants (Oui)</span>
                      <strong className="text-emerald-800">{rParticipants}</strong>
                    </div>
                  </div>

                  {userRole === 'admin' && (
                    <div className="flex flex-wrap items-center gap-1.5 mb-3">
                      <button
                        type="button"
                        onClick={() => handleSurveyStateAction(r.id, 'OPEN', r.nom)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                          !isRClosed
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-100 hover:bg-emerald-50 text-slate-700'
                        }`}
                      >
                        <Unlock className="w-3 h-3" />
                        <span>Laisser ouvert</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSurveyStateAction(r.id, 'CLOSE', r.nom)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                          effStatus === 'SONDAGE_FERME'
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-100 hover:bg-amber-50 text-slate-700'
                        }`}
                      >
                        <Lock className="w-3 h-3" />
                        <span>Fermer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSurveyStateAction(r.id, 'ARCHIVE', r.nom)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                          effStatus === 'ARCHIVEE'
                            ? 'bg-slate-800 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        <Archive className="w-3 h-3" />
                        <span>Archiver</span>
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                    <button
                      onClick={() => {
                        setSelectedRencontreId(r.id);
                        setActiveSubTab('dashboard');
                      }}
                      className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                        isSelected ? 'bg-emerald-800 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isSelected ? '✓ Rencontre active' : 'Sélectionner'}
                    </button>

                    {userRole === 'admin' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setRencontreToEdit(r);
                            setIsFormModalOpen(true);
                          }}
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                          title="Modifier"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {rencontres.length > 1 && (
                          <button
                            onClick={() => handleDeleteRencontre(r.id, r.nom)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* ========================================================= */}
      {/* 5. SUBTAB : EXPORT & PARTAGE */}
      {/* ========================================================= */}
      {activeSubTab === 'export' && (
        <div className="space-y-6 max-w-3xl">
          
          {/* Excel / CSV Box */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-base font-black text-slate-900 font-['Outfit',sans-serif] flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
              <span>Export des données des participants</span>
            </h3>
            <p className="text-xs text-slate-500">
              Téléchargez la liste intégrale des réponses du sondage pour la {currentRencontre.nom} incluant coordonnées, présences, logistique et bénévolat.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={handleExportExcel}
                className="py-3 px-5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-2xl text-xs font-bold transition flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Exporter au format Excel (.xlsx)</span>
              </button>

              <button
                onClick={handleExportCsv}
                className="py-3 px-5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-2xl text-xs font-bold transition flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Exporter au format CSV (.csv)</span>
              </button>
            </div>
          </div>

          {/* Invitation Message Template Box */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 font-['Outfit',sans-serif] flex items-center gap-2">
                <Share2 className="w-5 h-5 text-teal-700" />
                <span>Modèle de message d'invitation (WhatsApp / Mail)</span>
              </h3>
              <button
                onClick={handleCopyInvitationMessage}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                {copiedMessage ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedMessage ? 'Message copié' : 'Copier le message'}</span>
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs font-mono whitespace-pre-line text-slate-700 leading-relaxed">
              {invitationMessage}
            </div>
          </div>

        </div>
      )}

      {/* Form Modal */}
      {isFormModalOpen && (
        <RencontreFormModal
          rencontre={rencontreToEdit}
          isOpen={isFormModalOpen}
          onClose={() => setIsFormModalOpen(false)}
          onSave={handleSaveRencontre}
        />
      )}

      {/* QR Code Modal */}
      {isQrModalOpen && (
        <RencontreQrModal
          rencontre={currentRencontre}
          onClose={() => setIsQrModalOpen(false)}
        />
      )}

      {/* Inspect / Edit Participant Response Modal */}
      {responseToInspect && editResponseForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-emerald-200 max-w-xl w-full p-6 my-8 relative">
            <button
              type="button"
              onClick={() => {
                setResponseToInspect(null);
                setEditResponseForm(null);
              }}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4 pb-3 border-b border-slate-100">
              <h3 className="text-lg font-black text-slate-900 font-['Outfit']">
                Réponse de {responseToInspect.prenom} {responseToInspect.nom}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Envoyée le {new Date(responseToInspect.dateReponse).toLocaleString('fr-FR')}
                {responseToInspect.updatedAt ? ` • Mise à jour le ${new Date(responseToInspect.updatedAt).toLocaleString('fr-FR')}` : ''}
              </p>
            </div>

            <form onSubmit={handleSaveEditedResponse} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Prénom</label>
                  <input
                    type="text"
                    required
                    value={editResponseForm.prenom}
                    onChange={(e) => setEditResponseForm({ ...editResponseForm, prenom: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Nom</label>
                  <input
                    type="text"
                    required
                    value={editResponseForm.nom}
                    onChange={(e) => setEditResponseForm({ ...editResponseForm, nom: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Email</label>
                  <input
                    type="email"
                    value={editResponseForm.email}
                    onChange={(e) => setEditResponseForm({ ...editResponseForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Téléphone</label>
                  <input
                    type="tel"
                    value={editResponseForm.telephone}
                    onChange={(e) => setEditResponseForm({ ...editResponseForm, telephone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Zone</label>
                  <select
                    value={editResponseForm.zone}
                    onChange={(e) => setEditResponseForm({ ...editResponseForm, zone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none font-bold"
                  >
                    {availableZoneNames.map((z) => (
                      <option key={z} value={z}>{z}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Ville</label>
                  <input
                    type="text"
                    value={editResponseForm.ville}
                    onChange={(e) => setEditResponseForm({ ...editResponseForm, ville: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Participation</label>
                  <select
                    value={editResponseForm.participation}
                    onChange={(e) => setEditResponseForm({ ...editResponseForm, participation: e.target.value as RencontreParticipation })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none font-bold"
                  >
                    <option value="OUI">Oui (Présent)</option>
                    <option value="NON">Non (Absent)</option>
                    <option value="INCERTAIN">Incertain</option>
                  </select>
                </div>
                {editResponseForm.participation === 'OUI' && (
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Durée de présence</label>
                    <select
                      value={editResponseForm.dureePresence}
                      onChange={(e) => setEditResponseForm({ ...editResponseForm, dureePresence: e.target.value as RencontreDureePresence })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none font-bold"
                    >
                      <option value="TROIS_JOURS">Les 3 jours</option>
                      <option value="WEEK_END">Week-end uniquement</option>
                    </select>
                  </div>
                )}
              </div>

              {editResponseForm.participation === 'OUI' && (
                <>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      id="edit-aide-org"
                      type="checkbox"
                      checked={editResponseForm.aideOrganisation}
                      onChange={(e) => setEditResponseForm({ ...editResponseForm, aideOrganisation: e.target.checked })}
                      className="rounded border-slate-300 text-emerald-700"
                    />
                    <label htmlFor="edit-aide-org" className="font-bold text-slate-700 cursor-pointer">
                      Souhaite aider à l'organisation
                    </label>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Remarques</label>
                    <textarea
                      rows={2}
                      value={editResponseForm.remarques}
                      onChange={(e) => setEditResponseForm({ ...editResponseForm, remarques: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setResponseToInspect(null);
                    setEditResponseForm(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Fermer
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold shadow-sm cursor-pointer"
                >
                  Enregistrer les modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default RencontresView;
