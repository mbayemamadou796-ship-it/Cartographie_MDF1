import React, { useState, useMemo, useEffect } from 'react';
import { Member, QualityFilter, CustomZone, UserRole, AppUser, Rencontre } from '../../types';
import { Users, Building2, MapPin, Compass, Calendar, AlertTriangle, PhoneOff, MailX, MapPinOff, Copy, CheckCircle2, RefreshCw, Layers, Activity, FileSpreadsheet, ShieldCheck, UserCheck, Lock, Unlock, Archive } from 'lucide-react';
import { StatDetailModal, StatModalType } from '../../components/StatDetailModal';
import { BrandAppName } from '../parametres/LogoMbok';
import { RencontreService } from '../../services/rencontreService';

interface DashboardSummaryProps {
  members: Member[];
  customZones?: CustomZone[];
  lastUpdateDate: string;
  activeQualityFilter: QualityFilter;
  onSelectQualityFilter: (filter: QualityFilter) => void;
  onNavigateToTab?: (tab: any) => void;
  onOpenPublicRencontre?: () => void;
  userRole?: UserRole;
  referentZoneNames?: string[];
  referentUser?: AppUser | null;
  onSelectMemberDetails?: (member: Member) => void;
  appName?: string;
  associationName?: string;
  tagline?: string;
}

export const DashboardSummary: React.FC<DashboardSummaryProps> = ({
  members,
  customZones = [],
  lastUpdateDate,
  activeQualityFilter,
  onSelectQualityFilter,
  onNavigateToTab,
  onOpenPublicRencontre,
  userRole = 'admin',
  referentZoneNames = [],
  referentUser,
  onSelectMemberDetails,
  appName = 'MDF Connect',
  associationName = 'Mbok de France',
  tagline = 'Un espace unique pour gérer, coordonner et connecter les membres de Mbok de France.'
}) => {
  const [statModalType, setStatModalType] = useState<StatModalType>(null);
  const [activeRencontre, setActiveRencontre] = useState<Rencontre | null>(() => RencontreService.getActiveRencontre());
  const zoneLabel = referentZoneNames.length > 0 ? referentZoneNames.join(', ') : 'Île-de-France';

  useEffect(() => {
    const syncRencontre = () => {
      setActiveRencontre(RencontreService.getActiveRencontre());
    };
    return RencontreService.subscribe(syncRencontre);
  }, []);

  const activeRencontreClosed = activeRencontre ? RencontreService.isSurveyClosed(activeRencontre) : false;
  const activeRencontreStatus = activeRencontre ? RencontreService.getEffectiveStatus(activeRencontre) : 'SONDAGE_OUVERT';

  // Calculate summary metrics
  const stats = useMemo(() => {
    const totalMembers = members.length;
    const totalZones = customZones.length;

    const uniqueVilles = new Set(
      members.map((m) => m.ville?.trim().toLowerCase()).filter(Boolean)
    ).size;

    const geolocatedCount = members.filter(
      (m) => m.latitude && m.longitude && (m.latitude !== 0 || m.longitude !== 0)
    ).length;

    const uniqueOrganisations = new Set(
      members.map((m) => m.organisation?.trim().toLowerCase()).filter(Boolean)
    ).size;

    // Data Quality issues calculation
    const noPhoneCount = members.filter((m) => !m.telephone || !m.telephone.trim()).length;
    const noEmailCount = members.filter((m) => !m.email || !m.email.trim()).length;
    const noLocationCount = members.filter(
      (m) => !m.latitude || !m.longitude || (m.latitude === 0 && m.longitude === 0)
    ).length;

    // Duplicate detection (by email or full name)
    const emailCounts = new Map<string, number>();
    const nameCounts = new Map<string, number>();
    members.forEach((m) => {
      const email = m.email?.trim().toLowerCase();
      if (email) emailCounts.set(email, (emailCounts.get(email) || 0) + 1);

      const name = `${m.nom?.trim().toLowerCase()} ${m.prenom?.trim().toLowerCase()}`;
      if (name) nameCounts.set(name, (nameCounts.get(name) || 0) + 1);
    });

    const duplicateMembers = members.filter((m) => {
      const email = m.email?.trim().toLowerCase();
      const name = `${m.nom?.trim().toLowerCase()} ${m.prenom?.trim().toLowerCase()}`;
      return (email && (emailCounts.get(email) || 0) > 1) || (name && (nameCounts.get(name) || 0) > 1);
    });

    const duplicatesCount = duplicateMembers.length;

    return {
      totalMembers,
      totalZones,
      uniqueVilles,
      geolocatedCount,
      uniqueOrganisations,
      noPhoneCount,
      noEmailCount,
      noLocationCount,
      duplicatesCount
    };
  }, [members, customZones]);

  const totalQualityIssues =
    stats.noPhoneCount + stats.noEmailCount + stats.noLocationCount + stats.duplicatesCount;

  return (
    <section className="bg-white rounded-3xl p-5 sm:p-6 border border-emerald-200 shadow-sm space-y-5 transition-all">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-emerald-100 text-emerald-800">
              {userRole === 'referent' ? (
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
              ) : (
                <Building2 className="w-4 h-4 text-emerald-700" />
              )}
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 font-['Outfit']">
              {userRole === 'referent' ? (
                `Tableau de bord Référent — Zone ${zoneLabel}`
              ) : (
                <>
                  Tableau de bord <BrandAppName title={appName} />
                </>
              )}
            </h2>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            {userRole === 'referent'
              ? `Vue synthétique et indicateurs clés réservés aux membres de la zone ${zoneLabel}`
              : tagline || `Un espace unique pour gérer, coordonner et connecter les membres de ${associationName}.`}
          </p>
        </div>

        {/* Last update pill & Referent Badge */}
        <div className="flex items-center gap-2">
          {userRole === 'referent' && (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200">
              <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>Espace Référent Zone</span>
            </span>
          )}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50/80 border border-emerald-200/80 rounded-xl text-xs font-semibold text-emerald-950 shrink-0">
            <Calendar className="w-3.5 h-3.5 text-emerald-600" />
            <span>Dernière mise à jour : {lastUpdateDate || 'Aujourd\'hui'}</span>
          </div>
        </div>
      </div>

      {/* Primary KPI Grid (4 metrics) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Membres / Membres de la Zone */}
        <div
          onClick={() => setStatModalType('membres')}
          className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-2xl p-4 shadow-sm relative overflow-hidden group cursor-pointer hover:brightness-105 transition-all"
        >
          <div className="absolute right-2 bottom-2 opacity-15 transform group-hover:scale-110 transition-transform">
            <Users className="w-16 h-16" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100 block">
            {userRole === 'referent' ? 'Membres de la Zone' : 'Membres totaux'}
          </span>
          <div className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] mt-1">
            {stats.totalMembers}
          </div>
          <p className="text-[10px] text-emerald-100 mt-1 font-medium">
            Cliquez pour voir tous les membres
          </p>
        </div>

        {userRole === 'referent' ? (
          <>
            {/* Referent Card 2: Communes de la Zone */}
            <div
              onClick={() => setStatModalType('villes')}
              className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex flex-col justify-between cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Communes de la Zone
                </span>
                <MapPin className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 font-['Outfit'] mt-1">
                {stats.uniqueVilles}
              </div>
              <p className="text-[10px] text-emerald-700 font-semibold">Cliquez pour voir les villes</p>
            </div>

            {/* Referent Card 3: Sur la Carte de la Zone */}
            <div
              onClick={() => onNavigateToTab?.('directory')}
              className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex flex-col justify-between cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Sur la Carte
                </span>
                <Compass className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 font-['Outfit'] mt-1">
                {stats.geolocatedCount}
              </div>
              <p className="text-[10px] text-slate-500 font-medium">Membres géolocalisés de la zone</p>
            </div>

            {/* Referent Card 4: Zone d'action */}
            <div
              onClick={() => setStatModalType('zones')}
              className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex flex-col justify-between cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Zone d'action
                </span>
                <Layers className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-base font-extrabold text-slate-900 font-['Outfit'] mt-1 truncate" title={zoneLabel}>
                {zoneLabel}
              </div>
              <p className="text-[10px] text-emerald-700 font-semibold truncate">
                Cliquez pour voir les détails zone
              </p>
            </div>
          </>
        ) : (
          <>
            {/* Nombre de Zones (Régions MDF) */}
            <div
              onClick={() => setStatModalType('zones')}
              className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex flex-col justify-between cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Zones (Régions)
                </span>
                <Layers className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 font-['Outfit'] mt-1">
                {stats.totalZones}
              </div>
              <p className="text-[10px] text-emerald-700 font-semibold">Cliquez pour voir les zones</p>
            </div>

            {/* Villes & Communes */}
            <div
              onClick={() => setStatModalType('villes')}
              className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex flex-col justify-between cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Villes (Communes)
                </span>
                <MapPin className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 font-['Outfit'] mt-1">
                {stats.uniqueVilles}
              </div>
              <p className="text-[10px] text-emerald-700 font-semibold">Cliquez pour voir les villes</p>
            </div>

            {/* Membres Cartographiés / Géolocalisés */}
            <div
              onClick={() => onNavigateToTab?.('directory')}
              className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex flex-col justify-between cursor-pointer hover:border-emerald-400 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Sur la Carte
                </span>
                <Compass className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 font-['Outfit'] mt-1">
                {stats.geolocatedCount}
              </div>
              <p className="text-[10px] text-slate-500 font-medium">Membres géolocalisés</p>
            </div>
          </>
        )}
      </div>

      {/* Rencontre MDF Highlight Banner */}
      {activeRencontre && (
        <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-emerald-950 rounded-2xl p-4 sm:p-5 text-white shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative overflow-hidden">
          <div className="space-y-1.5 relative z-10">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-emerald-400/20 text-emerald-200 text-[10px] font-black uppercase tracking-wider border border-emerald-400/30 whitespace-nowrap shrink-0">
                🕌 Événement Officiel MDF
              </span>
              <span className="text-[11px] text-emerald-200 font-bold">
                {activeRencontre.dateAffichage || `${activeRencontre.dateDebut} — ${activeRencontre.dateFin}`} • {activeRencontre.lieu}
              </span>
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 ${
                activeRencontreStatus === 'SONDAGE_OUVERT'
                  ? 'bg-emerald-400 text-emerald-950'
                  : activeRencontreStatus === 'ARCHIVEE'
                  ? 'bg-slate-600 text-white'
                  : 'bg-amber-300 text-amber-950'
              }`}>
                {RencontreService.getStatusLabel(activeRencontre)}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black tracking-tight text-white font-['Outfit']">
              {activeRencontre.nom} —{' '}
              {activeRencontreStatus === 'ARCHIVEE'
                ? 'Formulaire archivé'
                : activeRencontreClosed
                ? 'Sondage fermé'
                : 'Sondage & Mobilisation en cours'}
            </h3>
            <p className="text-xs text-emerald-100/80 max-w-2xl">
              {activeRencontreStatus === 'ARCHIVEE'
                ? 'Le formulaire public est archivé. Les données restent consultables dans votre espace Bureau.'
                : activeRencontreClosed
                ? 'Le formulaire public est fermé par le Bureau. Vous pouvez le rouvrir ou l’archiver à tout moment.'
                : 'Suivez en temps réel les réponses au sondage, la liste des participants, et les bénévoles mobilisés par pôle (logistique, transport, cuisine, accueil).'}
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-2 relative z-10 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              {onOpenPublicRencontre && (
                <button
                  onClick={onOpenPublicRencontre}
                  className="px-4 py-2.5 bg-white hover:bg-emerald-50 text-emerald-950 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 shadow-md cursor-pointer border border-emerald-300 whitespace-nowrap shrink-0"
                  title={`Ouvrir l'application ${appName} – Rencontres`}
                >
                  <span>🕌 {appName} – Rencontres</span>
                  <span className="text-[10px] px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-extrabold">Public</span>
                </button>
              )}

              {onNavigateToTab && (
                <button
                  onClick={() => onNavigateToTab('rencontres')}
                  className="px-4 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-emerald-950 rounded-xl text-xs font-black transition flex items-center justify-center gap-2 shadow-md cursor-pointer whitespace-nowrap shrink-0"
                  title="Accéder au tableau de bord des réponses et participants"
                >
                  <span>Gérer les réponses (Bureau)</span>
                  <Calendar className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {userRole === 'admin' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = RencontreService.setSurveyState(activeRencontre.id, 'OPEN');
                    setActiveRencontre(next.find((r) => r.id === activeRencontre.id) || null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                    !activeRencontreClosed
                      ? 'bg-emerald-400/25 text-emerald-100 border border-emerald-300/50'
                      : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                  }`}
                >
                  <Unlock className="w-3 h-3" />
                  <span>Laisser ouvert</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = RencontreService.setSurveyState(activeRencontre.id, 'CLOSE');
                    setActiveRencontre(next.find((r) => r.id === activeRencontre.id) || null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeRencontreStatus === 'SONDAGE_FERME'
                      ? 'bg-amber-400 text-amber-950 border border-amber-300'
                      : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                  }`}
                >
                  <Lock className="w-3 h-3" />
                  <span>Fermer</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = RencontreService.setSurveyState(activeRencontre.id, 'ARCHIVE');
                    setActiveRencontre(next.find((r) => r.id === activeRencontre.id) || null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                    activeRencontreStatus === 'ARCHIVEE'
                      ? 'bg-slate-200 text-slate-900 border border-white'
                      : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                  }`}
                >
                  <Archive className="w-3 h-3" />
                  <span>Archiver</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Data Quality & Health Checks Section */}
      <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 font-['Outfit']">
              {userRole === 'referent'
                ? `Qualité des données — Zone ${zoneLabel}`
                : 'Amélioration de la qualité des données'}
            </h3>
            {totalQualityIssues === 0 ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> 100% Complète
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                {totalQualityIssues} point(s) à compléter
              </span>
            )}
          </div>

          {activeQualityFilter !== 'all' && (
            <button
              onClick={() => onSelectQualityFilter('all')}
              className="inline-flex items-center gap-1 text-[11px] text-emerald-800 font-bold hover:underline"
            >
              <RefreshCw className="w-3 h-3 text-emerald-600" />
              <span>Réinitialiser le filtre de qualité</span>
            </button>
          )}
        </div>

        {/* Data Quality Filter Buttons Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Sans téléphone */}
          <button
            onClick={() => onSelectQualityFilter(activeQualityFilter === 'no_phone' ? 'all' : 'no_phone')}
            className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
              activeQualityFilter === 'no_phone'
                ? 'bg-amber-100/90 border-amber-400 ring-2 ring-amber-400/30'
                : 'bg-white border-slate-200 hover:border-amber-300 hover:bg-amber-50/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <PhoneOff className="w-3.5 h-3.5 text-amber-600" /> Sans téléphone
              </span>
              <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${stats.noPhoneCount > 0 ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'}`}>
                {stats.noPhoneCount}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-medium mt-1">
              {activeQualityFilter === 'no_phone' ? 'Filtre actif (Cliquer pour fermer)' : 'Filtrer l\'annuaire'}
            </span>
          </button>

          {/* Sans email */}
          <button
            onClick={() => onSelectQualityFilter(activeQualityFilter === 'no_email' ? 'all' : 'no_email')}
            className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
              activeQualityFilter === 'no_email'
                ? 'bg-amber-100/90 border-amber-400 ring-2 ring-amber-400/30'
                : 'bg-white border-slate-200 hover:border-amber-300 hover:bg-amber-50/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <MailX className="w-3.5 h-3.5 text-amber-600" /> Sans email
              </span>
              <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${stats.noEmailCount > 0 ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'}`}>
                {stats.noEmailCount}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-medium mt-1">
              {activeQualityFilter === 'no_email' ? 'Filtre actif (Cliquer pour fermer)' : 'Filtrer l\'annuaire'}
            </span>
          </button>

          {/* Sans localisation */}
          <button
            onClick={() => onSelectQualityFilter(activeQualityFilter === 'no_location' ? 'all' : 'no_location')}
            className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
              activeQualityFilter === 'no_location'
                ? 'bg-amber-100/90 border-amber-400 ring-2 ring-amber-400/30'
                : 'bg-white border-slate-200 hover:border-amber-300 hover:bg-amber-50/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <MapPinOff className="w-3.5 h-3.5 text-amber-600" /> Non géolocalisés
              </span>
              <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${stats.noLocationCount > 0 ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'}`}>
                {stats.noLocationCount}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-medium mt-1">
              {activeQualityFilter === 'no_location' ? 'Filtre actif (Cliquer pour fermer)' : 'Filtrer l\'annuaire'}
            </span>
          </button>

          {/* Doublons potentiels */}
          <button
            onClick={() => onSelectQualityFilter(activeQualityFilter === 'duplicates' ? 'all' : 'duplicates')}
            className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
              activeQualityFilter === 'duplicates'
                ? 'bg-amber-100/90 border-amber-400 ring-2 ring-amber-400/30'
                : 'bg-white border-slate-200 hover:border-amber-300 hover:bg-amber-50/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <Copy className="w-3.5 h-3.5 text-amber-600" /> Doublons détectés
              </span>
              <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${stats.duplicatesCount > 0 ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'}`}>
                {stats.duplicatesCount}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-medium mt-1">
              {activeQualityFilter === 'duplicates' ? 'Filtre actif (Cliquer pour fermer)' : 'Filtrer l\'annuaire'}
            </span>
          </button>
        </div>
      </div>

      {/* Activité récente / Journal d'activité */}
      <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-700" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 font-['Outfit']">
              {userRole === 'referent'
                ? `Activité & Suivi de la Zone ${zoneLabel}`
                : 'Activité Récente & Synchronisation'}
            </h3>
          </div>
          <span className="text-[10px] text-slate-400 font-medium">Temps réel</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-white p-3 rounded-xl border border-slate-200/80 flex items-start gap-2.5">
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800 shrink-0 mt-0.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
            <div>
              <p className="font-bold text-slate-900">Synchronisation base de données</p>
              <p className="text-[11px] text-slate-500">
                {userRole === 'referent'
                  ? `Membres de la zone (${stats.totalMembers}) & Carte synchronisés.`
                  : `Annuaire (${stats.totalMembers} membres) & Carte synchronisés.`}
              </p>
              <span className="text-[9px] text-emerald-700 font-mono mt-1 block">Aujourd'hui, {lastUpdateDate}</span>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200/80 flex items-start gap-2.5">
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800 shrink-0 mt-0.5">
              <Layers className="w-3.5 h-3.5" />
            </span>
            <div>
              <p className="font-bold text-slate-900">Périmètre territorial MDF</p>
              <p className="text-[11px] text-slate-500">
                {userRole === 'referent'
                  ? `Gestion exclusive de la zone : ${zoneLabel}`
                  : `${stats.totalZones} zone(s) personnalisée(s) actives (Île-de-France, Bretagne...).`}
              </p>
              <span className="text-[9px] text-emerald-700 font-mono mt-1 block">Réseau MDF actif</span>
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200/80 flex items-start gap-2.5">
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800 shrink-0 mt-0.5">
              <FileSpreadsheet className="w-3.5 h-3.5" />
            </span>
            <div>
              <p className="font-bold text-slate-900">Rapport de qualité des données</p>
              <p className="text-[11px] text-slate-500">
                {totalQualityIssues === 0
                  ? 'Toutes les fiches de la zone sont 100% complètes'
                  : `${totalQualityIssues} fiche(s) de la zone nécessitent une attention`}
              </p>
              <span className="text-[9px] text-emerald-700 font-mono mt-1 block">Contrôle de cohérence OK</span>
            </div>
          </div>
        </div>
      </div>

      <StatDetailModal
        isOpen={statModalType !== null}
        type={statModalType}
        members={members}
        customZones={customZones}
        appName={appName}
        associationName={associationName}
        onClose={() => setStatModalType(null)}
        onSelectMemberDetails={(m) => {
          setStatModalType(null);
          onSelectMemberDetails?.(m);
        }}
        onSelectZoneDetails={() => {
          setStatModalType(null);
          onNavigateToTab?.('zones');
        }}
        onFilterOnMap={() => {
          setStatModalType(null);
          onNavigateToTab?.('directory');
        }}
      />
    </section>
  );
};
