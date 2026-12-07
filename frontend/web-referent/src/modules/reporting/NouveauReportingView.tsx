import React, { useState, useRef } from 'react';
import { WeeklyReport, ReportingType, ReportingPriority, AppUser, ReportAttachment } from '@shared/types';
import { Send, AlertTriangle, Calendar, Paperclip, X, Eye } from 'lucide-react';
import { AttachmentPreviewModal } from '../../../../web-cartographie/src/modules/reportings/AttachmentPreviewModal';
import { saveAttachmentToDB } from '../../../../web-cartographie/src/utils/attachmentStorage';

interface NouveauReportingViewProps {
  currentUser: AppUser | null;
  currentZone: string;
  onSubmitReport: (reportData: Omit<WeeklyReport, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
}

export const NouveauReportingView: React.FC<NouveauReportingViewProps> = ({
  currentUser,
  currentZone,
  onSubmitReport,
  onCancel
}) => {
  const getDefaultMonth = () => new Date().toISOString().slice(0, 7);
  const getDefaultDate = () => new Date().toISOString().slice(0, 10);

  const formatMonthLabel = (monthStr: string) => {
    const d = new Date(`${monthStr}-01`);
    if (isNaN(d.getTime())) return monthStr;
    const raw = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  };

  const [reportType, setReportType] = useState<ReportingType>('PERIODIQUE');
  const [sujet, setSujet] = useState('');
  const [bilanMonth, setBilanMonth] = useState(getDefaultMonth);
  const [semaineLundi, setSemaineLundi] = useState(getDefaultDate);
  const [urgenceLevel, setUrgenceLevel] = useState<number>(1);
  const [nouveauxContactes, setNouveauxContactes] = useState('');
  const [situationsPrioritaires, setSituationsPrioritaires] = useState('');
  const [activitesLocales, setActivitesLocales] = useState('');
  const [besoinRetourBureau, setBesoinRetourBureau] = useState(false);
  const [detailsDemandeRetour, setDetailsDemandeRetour] = useState('');
  const [piecesJointes, setPiecesJointes] = useState<ReportAttachment[]>([]);
  const [previewAttachment, setPreviewAttachment] = useState<ReportAttachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    Array.from(e.target.files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const newDoc: ReportAttachment = {
          id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          name: file.name,
          size: file.size,
          type: file.type,
          url: event.target?.result as string,
          uploadedAt: new Date().toISOString()
        };
        saveAttachmentToDB(newDoc);
        setPiecesJointes((prev) => [...prev, newDoc]);
      };
      reader.readAsDataURL(file);
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let priority: ReportingPriority = 'NORMAL';
    if (urgenceLevel >= 4 || reportType === 'PONCTUEL') {
      priority = urgenceLevel >= 4 ? 'URGENT' : 'IMPORTANT';
    }

    const referenceDate =
      reportType === 'PERIODIQUE'
        ? `${bilanMonth || getDefaultMonth()}-01`
        : semaineLundi || getDefaultDate();

    const monthLabel = formatMonthLabel(bilanMonth || getDefaultMonth());

    const newReport: Omit<WeeklyReport, 'id' | 'createdAt'> = {
      referentId: currentUser?.id || 'ref-default',
      referentName: currentUser?.nom || currentUser?.name || 'Référent Zone',
      email: currentUser?.email || 'referent@mbokdefrance.fr',
      zone: currentZone,
      type: reportType,
      sujet: sujet.trim() || (reportType === 'PONCTUEL' ? 'Demande / Cas Ponctuel' : `Bilan mensuel — ${monthLabel} (${currentZone})`),
      priority,
      semaineLundi: referenceDate,
      nouveauxContactes: nouveauxContactes.trim() || undefined,
      situationsPrioritaires: situationsPrioritaires.trim() || undefined,
      activitesLocales: activitesLocales.trim() || undefined,
      piecesJointes: piecesJointes.length > 0 ? piecesJointes : undefined,
      besoinRetourBureau: besoinRetourBureau || reportType === 'PONCTUEL' || urgenceLevel >= 3,
      detailsDemandeRetour: detailsDemandeRetour.trim() || undefined,
      urgenceLevel,
      status: 'NOUVEAU',
      lastActivityAt: new Date().toISOString(),
      actionHistory: [
        {
          id: `act-${Date.now()}`,
          date: new Date().toISOString(),
          authorName: currentUser?.nom || currentUser?.name || 'Référent Zone',
          authorRole: `Référent ${currentZone}`,
          action: `Création du ${reportType === 'PONCTUEL' ? 'cas ponctuel' : 'reporting mensuel'}`,
          details: sujet.trim() || (reportType === 'PERIODIQUE' ? `Bilan mensuel ${monthLabel}` : 'Transmission initiale')
        }
      ]
    };

    onSubmitReport(newReport);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-lg">
            ✍️
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">Nouveau Bilan Mensuel ou Cas Ponctuel</h1>
            <p className="text-xs text-slate-500">
              Distinguez votre bilan mensuel d'activité de zone d'une demande ponctuelle auprès du Bureau National MDF
            </p>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          <button
            type="button"
            onClick={() => {
              setReportType('PERIODIQUE');
              setBesoinRetourBureau(false);
              if (urgenceLevel > 3) setUrgenceLevel(1);
            }}
            className={`p-4 rounded-xl border-2 text-left transition flex flex-col justify-between cursor-pointer ${
              reportType === 'PERIODIQUE'
                ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-blue-800 bg-blue-100 px-2 py-0.5 rounded-md mb-2">
                <Calendar className="w-3 h-3" /> Reporting Mensuel
              </span>
              <h3 className="text-sm font-bold text-slate-900">Bilan mensuel de la zone</h3>
              <p className="text-xs text-slate-500 mt-1">
                Bilan du mois dans votre zone : actions réalisées, nouveaux membres accueillis et points d'attention.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setReportType('PONCTUEL');
              setBesoinRetourBureau(true);
              if (urgenceLevel < 3) setUrgenceLevel(3);
            }}
            className={`p-4 rounded-xl border-2 text-left transition flex flex-col justify-between cursor-pointer ${
              reportType === 'PONCTUEL'
                ? 'border-purple-600 bg-purple-50/50 shadow-xs'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-purple-800 bg-purple-100 px-2 py-0.5 rounded-md mb-2">
                <AlertTriangle className="w-3 h-3" /> Cas Ponctuel & Demande
              </span>
              <h3 className="text-sm font-bold text-slate-900">Demande ponctuelle ou cas ciblé</h3>
              <p className="text-xs text-slate-500 mt-1">
                Demande d'appui expresse du Bureau : membre en difficulté, alerte administrative ou situation particulière.
              </p>
            </div>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-5 mt-6 pt-6 border-t border-slate-100">
          {/* Sujet */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              {reportType === 'PONCTUEL'
                ? 'Objet / Sujet du cas ponctuel *'
                : 'Titre du bilan mensuel (optionnel — généré automatiquement si vide)'}
            </label>
            <input
              type="text"
              required={reportType === 'PONCTUEL'}
              placeholder={
                reportType === 'PONCTUEL'
                  ? 'Ex: Situation critique logement membre à Lyon'
                  : `Bilan mensuel — ${formatMonthLabel(bilanMonth)} (${currentZone})`
              }
              value={sujet}
              onChange={(e) => setSujet(e.target.value)}
              className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600 focus:bg-white transition font-semibold text-slate-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                {reportType === 'PONCTUEL' ? 'Date de la demande *' : 'Mois concerné par le bilan *'}
              </label>
              {reportType === 'PERIODIQUE' ? (
                <input
                  type="month"
                  required
                  value={bilanMonth}
                  onChange={(e) => setBilanMonth(e.target.value)}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white font-semibold"
                />
              ) : (
                <input
                  type="date"
                  required
                  value={semaineLundi}
                  onChange={(e) => setSemaineLundi(e.target.value)}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-purple-600 focus:bg-white font-semibold"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Niveau d'Urgence (1 = Routine, 5 = Très urgent)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setUrgenceLevel(lvl)}
                    className={`flex-1 py-2 text-xs font-black rounded-lg border transition cursor-pointer ${
                      urgenceLevel === lvl
                        ? lvl >= 4
                          ? 'bg-red-600 text-white border-red-600 shadow-xs'
                          : lvl === 3
                          ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                          : 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {reportType === 'PERIODIQUE' ? (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Bilan des actions et activités réalisées ce mois-ci dans la zone
                </label>
                <textarea
                  rows={3}
                  placeholder="Réunions de zone, visites fraternelles, actions d'entraide, événements ou projets locaux menés durant le mois..."
                  value={activitesLocales}
                  onChange={(e) => setActivitesLocales(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Nouveaux membres accueillis / contacts établis ce mois-ci
                </label>
                <textarea
                  rows={2}
                  placeholder="Précisez les nouveaux membres rencontrés ou contactés ce mois-ci..."
                  value={nouveauxContactes}
                  onChange={(e) => setNouveauxContactes(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Points d'attention / Situations notables du mois
                </label>
                <textarea
                  rows={3}
                  placeholder="Difficultés observées, besoins collectifs, insertion, logement..."
                  value={situationsPrioritaires}
                  onChange={(e) => setSituationsPrioritaires(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:bg-white transition"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Description détaillée du cas / problème rencontré *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Expliquez la situation avec précision : personne(s) concernée(s), contexte, démarches déjà tentées..."
                  value={situationsPrioritaires}
                  onChange={(e) => setSituationsPrioritaires(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-purple-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Personnes concernées / contacts utiles (optionnel)
                </label>
                <textarea
                  rows={2}
                  placeholder="Précisez le ou les membres concernés ou interlocuteurs locaux..."
                  value={nouveauxContactes}
                  onChange={(e) => setNouveauxContactes(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-purple-600 focus:bg-white transition"
                />
              </div>
            </>
          )}

          {/* Pièces jointes */}
          <div className="p-4 rounded-xl bg-purple-50/40 border border-purple-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-purple-700" />
                <span>Pièces jointes (optionnel)</span>
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
              >
                + Ajouter un fichier
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileUpload}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.zip"
                className="hidden"
              />
            </div>

            {piecesJointes.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {piecesJointes.map((doc) => (
                  <div
                    key={doc.id || doc.name}
                    className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-lg border border-purple-200 text-xs font-semibold text-purple-950"
                  >
                    <span className="truncate max-w-[180px]">{doc.name}</span>
                    <button
                      type="button"
                      onClick={() => setPreviewAttachment(doc)}
                      className="p-1 text-purple-700 hover:bg-purple-100 rounded cursor-pointer"
                      title="Ouvrir"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPiecesJointes((prev) => prev.filter((a) => a.id !== doc.id))}
                      className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                      title="Retirer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Return required toggle */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={besoinRetourBureau || reportType === 'PONCTUEL'}
                onChange={(e) => setBesoinRetourBureau(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span className="text-xs font-bold text-slate-800">
                Action ou retour explicite attendu du Bureau National
              </span>
            </label>

            {(besoinRetourBureau || reportType === 'PONCTUEL') && (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Précisions sur l'appui attendu :
                </label>
                <textarea
                  rows={2}
                  placeholder="Décrivez l'aide requise (validation financière, prise de contact officielle, arbitrage...)"
                  value={detailsDemandeRetour}
                  onChange={(e) => setDetailsDemandeRetour(e.target.value)}
                  className="w-full p-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                />
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-2 shadow-md transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{reportType === 'PONCTUEL' ? 'Transmettre le cas ponctuel' : 'Transmettre le bilan mensuel'}</span>
            </button>
          </div>
        </form>
      </div>

      <AttachmentPreviewModal
        isOpen={!!previewAttachment}
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </div>
  );
};
