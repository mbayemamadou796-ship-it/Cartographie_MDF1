import React from 'react';
import { 
  Calendar, 
  MapPin, 
  Clock, 
  Users, 
  Sparkles, 
  ArrowRight, 
  QrCode, 
  Share2, 
  CheckCircle2, 
  HeartHandshake, 
  ShieldCheck, 
  ExternalLink,
  Search,
  Edit3,
  Lock,
  Archive
} from 'lucide-react';
import { Rencontre, RencontreResponse } from '@shared/types';
import { RencontreService } from '../../../web-cartographie/src/services/rencontreService';

interface RencontreHomeViewProps {
  rencontre: Rencontre;
  totalResponsesCount: number;
  participantsCount: number;
  myResponse?: RencontreResponse | null;
  onStartSurvey: () => void;
  onEditMyResponse?: (response: RencontreResponse) => void;
  onOpenQrCode: () => void;
  onCheckMyResponse: () => void;
  onSwitchToBureau?: () => void;
  appName?: string;
}

export const RencontreHomeView: React.FC<RencontreHomeViewProps> = ({
  rencontre,
  totalResponsesCount,
  participantsCount,
  myResponse,
  onStartSurvey,
  onEditMyResponse,
  onOpenQrCode,
  onCheckMyResponse,
  onSwitchToBureau,
  appName = 'MDF Connect'
}) => {
  const effectiveStatus = RencontreService.getEffectiveStatus(rencontre);
  const isClosed = RencontreService.isSurveyClosed(rencontre);

  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-in fade-in duration-300">
      
      {/* Main Hero Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-emerald-100 shadow-sm relative overflow-hidden">
        
        {/* Background Subtle Gradient Accents */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-emerald-100/60 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-teal-100/50 rounded-full blur-3xl pointer-events-none" />

        {/* Top Status & Year Badge */}
        <div className="flex items-center justify-between gap-2 mb-4 relative z-10 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>{appName} – Rencontres • Édition {rencontre.annee}</span>
          </div>

          <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider whitespace-nowrap shrink-0 ${
            effectiveStatus === 'SONDAGE_OUVERT'
              ? 'bg-emerald-600 text-white'
              : effectiveStatus === 'SONDAGE_FERME'
              ? 'bg-amber-600 text-white'
              : effectiveStatus === 'PREPARATION'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-600 text-white'
          }`}>
            {RencontreService.getStatusLabel(rencontre)}
          </span>
        </div>

        {/* Title */}
        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight mb-2 relative z-10 font-['Outfit',sans-serif]">
          {rencontre.nom}
        </h1>

        <p className="text-emerald-800 font-bold text-sm sm:text-base mb-6 relative z-10 flex items-center gap-2">
          <span>📍 {rencontre.lieu}</span>
          <span>•</span>
          <span>📅 {rencontre.dateAffichage || `${rencontre.dateDebut} au ${rencontre.dateFin}`}</span>
        </p>

        {/* Official Welcome Message Box */}
        <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-2xl p-5 mb-6 relative z-10 text-slate-700 leading-relaxed text-xs sm:text-sm shadow-inner font-normal space-y-3">
          <p className="text-base sm:text-lg font-bold text-emerald-900 font-serif text-center py-1.5 bg-white/70 rounded-xl border border-emerald-200/80 shadow-2xs" dir="rtl">
            السلام عليكم ورحمة الله وبركاته
          </p>

          <p className="font-medium text-slate-800">
            Nous avons le plaisir de vous annoncer que la rencontre MDF 2026 se tiendra du 25 au 27 décembre à Toulouse.
          </p>

          <p className="font-medium text-slate-800">
            Afin de bien préparer l'événement, nous vous invitons à répondre à ce formulaire.
          </p>

          <p className="font-medium text-slate-800">
            Votre réponse nous permettra d'organiser au mieux la rencontre et d'anticiper les besoins logistiques.
          </p>
        </div>

        {/* Event Key Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 relative z-10">
          
          <div className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-2xs">
            <div className="flex items-center gap-2 text-emerald-700 mb-1">
              <Calendar className="w-4 h-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Dates</span>
            </div>
            <p className="text-xs font-black text-slate-900">
              {rencontre.dateAffichage || 'Du 25 au 27 décembre 2026'}
            </p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-2xs">
            <div className="flex items-center gap-2 text-emerald-700 mb-1">
              <MapPin className="w-4 h-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Lieu & Adresse</span>
            </div>
            <p className="text-xs font-black text-slate-900 line-clamp-2">
              {rencontre.adresse || '424 Montgay, 31560 Nailloux, Toulouse'}
            </p>
          </div>

        </div>

        {/* Closed / Archived Notice Banner */}
        {isClosed && (
          <div className={`relative z-10 mb-6 rounded-2xl p-4 border flex items-start gap-3 ${
            effectiveStatus === 'ARCHIVEE'
              ? 'bg-slate-100 border-slate-300 text-slate-800'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              effectiveStatus === 'ARCHIVEE' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-800'
            }`}>
              {effectiveStatus === 'ARCHIVEE' ? <Archive className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </div>
            <div className="space-y-0.5 text-xs">
              <p className="font-black text-sm">
                {effectiveStatus === 'ARCHIVEE'
                  ? 'Formulaire archivé'
                  : 'Sondage fermé par le Bureau'}
              </p>
              <p className="opacity-90 leading-relaxed">
                {effectiveStatus === 'ARCHIVEE'
                  ? 'Ce formulaire a été archivé par le Bureau. Les nouvelles réponses et modifications ne sont plus acceptées.'
                  : "Ce formulaire est actuellement fermé par le Bureau. Vous pouvez consulter une réponse déjà enregistrée, mais les envois et modifications sont désactivés."}
              </p>
            </div>
          </div>
        )}

        {/* Saved My Response Summary Card */}
        {myResponse && (
          <div className="relative z-10 mb-6 bg-emerald-50/90 border border-emerald-300 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-200/80">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <h3 className="text-sm font-black text-emerald-950 font-['Outfit']">
                    Votre réponse enregistrée
                  </h3>
                  <p className="text-[11px] text-emerald-800/80">
                    Envoyée le {new Date(myResponse.dateReponse).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
                    {myResponse.updatedAt ? ` • Mise à jour le ${new Date(myResponse.updatedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}` : ''}
                  </p>
                </div>
              </div>

              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${
                myResponse.participation === 'OUI'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : myResponse.participation === 'NON'
                  ? 'bg-rose-100 text-rose-800 border-rose-300'
                  : 'bg-amber-100 text-amber-800 border-amber-300'
              }`}>
                {myResponse.participation === 'OUI'
                  ? '✓ Oui (Présent)'
                  : myResponse.participation === 'NON'
                  ? '✕ Non (Absent)'
                  : '? Incertain'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-white/80 rounded-xl p-2.5 border border-emerald-200/60">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Participant</span>
                <span className="font-bold text-slate-900">{myResponse.prenom} {myResponse.nom}</span>
              </div>
              <div className="bg-white/80 rounded-xl p-2.5 border border-emerald-200/60">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Coordonnées</span>
                <span className="font-semibold text-slate-800 break-all">
                  {[myResponse.email, myResponse.telephone].filter(Boolean).join(' • ') || '-'}
                </span>
              </div>
              <div className="bg-white/80 rounded-xl p-2.5 border border-emerald-200/60">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Zone & Ville</span>
                <span className="font-semibold text-slate-800">
                  {myResponse.zone}{myResponse.ville ? ` (${myResponse.ville})` : ''}
                </span>
              </div>
              <div className="bg-white/80 rounded-xl p-2.5 border border-emerald-200/60">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Durée & Organisation</span>
                <span className="font-semibold text-slate-800">
                  {myResponse.participation === 'OUI'
                    ? `${myResponse.dureePresence === 'WEEK_END' ? 'Week-end uniquement' : 'Les 3 jours'}${myResponse.aideOrganisation ? ' • Volontaire aide' : ''}`
                    : 'Non applicable'}
                </span>
              </div>
            </div>

            {myResponse.aideOrganisation && myResponse.domainesAide && myResponse.domainesAide.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-bold text-emerald-900">Domaines d'aide :</span>
                {myResponse.domainesAide.map((d) => (
                  <span key={d} className="px-2 py-0.5 bg-white text-emerald-800 border border-emerald-200 rounded-lg font-bold">
                    ✓ {d}
                  </span>
                ))}
              </div>
            )}

            {myResponse.remarques && (
              <div className="bg-white/80 rounded-xl p-2.5 border border-emerald-200/60 text-xs text-slate-700">
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Remarques</span>
                <p className="italic">« {myResponse.remarques} »</p>
              </div>
            )}

            {!isClosed && onEditMyResponse && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => onEditMyResponse(myResponse)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-extrabold shadow-xs transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Modifier et renvoyer ma réponse</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Primary Call to Action Button */}
        <div className="relative z-10 space-y-3">
          <button
            type="button"
            onClick={() => {
              if (isClosed) return;
              if (myResponse && onEditMyResponse) {
                onEditMyResponse(myResponse);
              } else {
                onStartSurvey();
              }
            }}
            disabled={isClosed}
            className={`w-full py-4 px-6 rounded-2xl text-base sm:text-lg font-black flex items-center justify-center gap-3 transition-all shadow-md ${
              isClosed
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
                : 'active:scale-98 cursor-pointer bg-gradient-to-r from-emerald-700 via-emerald-800 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white shadow-emerald-800/25 hover:shadow-lg'
            }`}
          >
            {isClosed ? (
              <>
                {effectiveStatus === 'ARCHIVEE' ? <Archive className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                <span>{effectiveStatus === 'ARCHIVEE' ? 'Formulaire archivé' : 'Sondage fermé'}</span>
              </>
            ) : (
              <>
                <span>{myResponse ? '✏️ Modifier ma réponse au sondage' : '✍️ Répondre au sondage'}</span>
                <ArrowRight className="w-5 h-5 text-emerald-300" />
              </>
            )}
          </button>

          {/* Sub actions */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs">
            <button
              type="button"
              onClick={onOpenQrCode}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-emerald-600" />
              <span>Afficher le QR Code</span>
            </button>

            <button
              type="button"
              onClick={onCheckMyResponse}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-slate-500" />
              <span>{myResponse ? 'Consulter / modifier une autre réponse' : 'Déjà répondu ? Voir ou modifier ma réponse'}</span>
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
