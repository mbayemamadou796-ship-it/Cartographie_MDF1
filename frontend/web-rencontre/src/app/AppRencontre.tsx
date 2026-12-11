import React, { useState, useEffect } from 'react';
import { Rencontre, RencontreResponse } from '@shared/types';
import { RencontreService } from '../../../web-cartographie/src/services/rencontreService';
import { SettingsService } from '../../../web-cartographie/src/services/settingsService';
import { RencontreHeader } from '../components/RencontreHeader';
import { RencontreHomeView } from '../components/RencontreHomeView';
import { RencontreSurveyForm } from '../components/RencontreSurveyForm';
import { RencontreSuccessModal } from '../components/RencontreSuccessModal';
import { RencontreDuplicateModal } from '../components/RencontreDuplicateModal';
import { RencontreQrModal } from '../components/RencontreQrModal';
import { Search, X, CheckCircle2, ArrowRight } from 'lucide-react';

interface AppRencontreProps {
  onSwitchToBureau?: () => void;
  logoUrl?: string;
  appName?: string;
  associationName?: string;
  tagline?: string;
  initialRencontreId?: string;
}

export const AppRencontre: React.FC<AppRencontreProps> = ({
  onSwitchToBureau,
  logoUrl: propLogoUrl,
  appName: propAppName,
  associationName: propAssociationName,
  tagline: propTagline,
  initialRencontreId
}) => {
  const [storedSettings, setStoredSettings] = useState(() => SettingsService.getSettings());

  useEffect(() => {
    return SettingsService.subscribe((updated) => {
      setStoredSettings(updated);
    });
  }, []);

  const effectiveLogoUrl = propLogoUrl !== undefined ? propLogoUrl : storedSettings.logoUrl;
  const effectiveAppName = propAppName || storedSettings.appName || 'MDF Connect';
  const effectiveAssociationName = propAssociationName || storedSettings.associationName || 'Mbok de France';
  const effectiveTagline = propTagline !== undefined ? propTagline : storedSettings.tagline;

  // Rencontre selection
  const [rencontres, setRencontres] = useState<Rencontre[]>(() => RencontreService.getRencontres());
  
  const [currentRencontre, setCurrentRencontre] = useState<Rencontre | null>(() => {
    if (initialRencontreId) {
      const found = RencontreService.getRencontreById(initialRencontreId);
      if (found) return found;
    }
    return RencontreService.getActiveRencontre();
  });

  const [responses, setResponses] = useState<RencontreResponse[]>(() =>
    currentRencontre?.id ? RencontreService.getResponses(currentRencontre.id) : []
  );
  const [myResponse, setMyResponse] = useState<RencontreResponse | null>(() =>
    currentRencontre?.id ? RencontreService.getMyResponse(currentRencontre.id) : null
  );

  // App view state: 'home' | 'survey'
  const [view, setView] = useState<'home' | 'survey'>('home');

  // Modals state
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [successResponse, setSuccessResponse] = useState<{ response: RencontreResponse; isUpdated: boolean } | null>(null);
  const [duplicateResponse, setDuplicateResponse] = useState<RencontreResponse | null>(null);
  const [responseToEdit, setResponseToEdit] = useState<RencontreResponse | null>(null);
  const [isCheckResponseModalOpen, setIsCheckResponseModalOpen] = useState(false);
  const [checkSearchInput, setCheckSearchInput] = useState('');
  const [foundCheckResponse, setFoundCheckResponse] = useState<RencontreResponse | null | 'NOT_FOUND'>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  // Sync when data updates in local storage, broadcast channel or other windows
  useEffect(() => {
    const handleSync = () => {
      const allR = RencontreService.getRencontres();
      setRencontres(allR);
      const active =
        (currentRencontre?.id ? allR.find((r) => r.id === currentRencontre.id) : undefined) ||
        RencontreService.getActiveRencontre();
      setCurrentRencontre(active);
      if (active?.id) {
        setResponses(RencontreService.getResponses(active.id));
        setMyResponse(RencontreService.getMyResponse(active.id));
      } else {
        setResponses([]);
        setMyResponse(null);
      }
    };

    const unsubscribe = RencontreService.subscribe(handleSync);
    return () => {
      unsubscribe();
    };
  }, [currentRencontre?.id]);

  const isCurrentClosed = currentRencontre ? RencontreService.isSurveyClosed(currentRencontre) : false;

  useEffect(() => {
    if (view === 'survey' && isCurrentClosed) {
      setResponseToEdit(null);
      setView('home');
      showToast('Ce formulaire vient d’être fermé par le Bureau.');
    }
  }, [view, isCurrentClosed]);

  const handleStartSurvey = () => {
    if (currentRencontre && RencontreService.isSurveyClosed(currentRencontre)) {
      showToast('Ce formulaire est fermé aux nouvelles réponses.');
      return;
    }
    setResponseToEdit(null);
    setView('survey');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditSpecificResponse = (resp: RencontreResponse) => {
    if (currentRencontre && RencontreService.isSurveyClosed(currentRencontre)) {
      showToast('Les modifications sont désactivées car ce formulaire est fermé.');
      return;
    }
    setResponseToEdit(resp);
    setView('survey');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSurveySuccess = (resp: RencontreResponse, isUpdated = false) => {
    if (!currentRencontre) return;
    RencontreService.setMyResponseId(currentRencontre.id, resp.id);
    setMyResponse(resp);
    setResponseToEdit(null);
    setSuccessResponse({ response: resp, isUpdated });
    setResponses(RencontreService.getResponses(currentRencontre.id));
    setView('home');
    showToast(
      isUpdated
        ? 'Votre réponse mise à jour a été renvoyée avec succès !'
        : 'Votre réponse a été enregistrée avec succès !'
    );
  };

  const handleDuplicateFound = (existing: RencontreResponse) => {
    if (currentRencontre) {
      RencontreService.setMyResponseId(currentRencontre.id, existing.id);
    }
    setMyResponse(existing);
    setDuplicateResponse(existing);
  };

  const handleEditFromDuplicate = () => {
    if (duplicateResponse) {
      setResponseToEdit(duplicateResponse);
      setDuplicateResponse(null);
      setView('survey');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleEditFromSuccess = () => {
    if (successResponse) {
      setResponseToEdit(successResponse.response);
      setSuccessResponse(null);
      setView('survey');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSearchMyResponse = () => {
    if (!checkSearchInput.trim()) return;
    const clean = checkSearchInput.trim().toLowerCase();
    const cleanTel = checkSearchInput.replace(/\s+/g, '');

    const found = responses.find(r => 
      `${r.prenom} ${r.nom}`.toLowerCase().includes(clean) ||
      `${r.nom} ${r.prenom}`.toLowerCase().includes(clean) ||
      (r.email && r.email.toLowerCase() === clean) ||
      (r.telephone && r.telephone.replace(/\s+/g, '') === cleanTel)
    );

    if (found && currentRencontre) {
      RencontreService.setMyResponseId(currentRencontre.id, found.id);
      setMyResponse(found);
      setFoundCheckResponse(found);
    } else {
      setFoundCheckResponse('NOT_FOUND');
    }
  };

  const participantsCount = responses.filter(r => r.participation === 'OUI').length;

  if (!currentRencontre) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f0f8f3] text-slate-800 font-['Plus_Jakarta_Sans',sans-serif]">
        <RencontreHeader
          onSwitchToBureau={onSwitchToBureau}
          onOpenQrCode={() => {}}
          logoUrl={effectiveLogoUrl}
          appName={effectiveAppName}
          associationName={effectiveAssociationName}
          tagline={effectiveTagline}
          rencontreNom={`${effectiveAppName} – Rencontres`}
          rencontreLieu={effectiveAssociationName}
          rencontreDates="Aucune rencontre active"
        />
        <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-16 flex items-center justify-center">
          <div className="bg-white rounded-3xl p-8 border border-emerald-100 shadow-sm text-center space-y-4 w-full">
            <div className="text-3xl">🕌</div>
            <h2 className="text-lg font-black text-slate-900">Aucune rencontre disponible pour le moment</h2>
            <p className="text-xs text-slate-500">
              Aucun sondage de rencontre n'est actuellement ouvert.
            </p>
            {onSwitchToBureau && (
              <button
                type="button"
                onClick={onSwitchToBureau}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                <span>Retour à {effectiveAppName}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f0f8f3] text-slate-800 font-['Plus_Jakarta_Sans',sans-serif]">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl border border-emerald-500/30 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <RencontreHeader
        onSwitchToBureau={onSwitchToBureau}
        onOpenQrCode={() => setIsQrModalOpen(true)}
        logoUrl={effectiveLogoUrl}
        appName={effectiveAppName}
        associationName={effectiveAssociationName}
        tagline={effectiveTagline}
        rencontreNom={currentRencontre.nom}
        rencontreLieu={currentRencontre.lieu}
        rencontreDates={currentRencontre.dateAffichage}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'home' ? (
          <RencontreHomeView
            rencontre={currentRencontre}
            totalResponsesCount={responses.length}
            participantsCount={participantsCount}
            myResponse={myResponse}
            appName={effectiveAppName}
            onStartSurvey={handleStartSurvey}
            onEditMyResponse={handleEditSpecificResponse}
            onOpenQrCode={() => setIsQrModalOpen(true)}
            onCheckMyResponse={() => {
              setFoundCheckResponse(null);
              setCheckSearchInput('');
              setIsCheckResponseModalOpen(true);
            }}
            onSwitchToBureau={onSwitchToBureau}
          />
        ) : (
          <RencontreSurveyForm
            key={responseToEdit?.id || 'new-survey'}
            rencontre={currentRencontre}
            existingResponseToEdit={responseToEdit}
            onSuccess={handleSurveySuccess}
            onCancel={() => {
              setResponseToEdit(null);
              setView('home');
            }}
            onDuplicateFound={handleDuplicateFound}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-emerald-100 py-6 text-center text-xs text-slate-500">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-semibold text-slate-700">© {new Date().getFullYear()} {effectiveAppName} – Rencontres • {effectiveAssociationName}</p>
          {effectiveTagline && <p className="text-[11px] text-emerald-800">{effectiveTagline}</p>}
        </div>
      </footer>

      {/* QR Code Modal */}
      {isQrModalOpen && (
        <RencontreQrModal
          rencontre={currentRencontre}
          appName={effectiveAppName}
          onClose={() => setIsQrModalOpen(false)}
        />
      )}

      {/* Success Modal */}
      {successResponse && (
        <RencontreSuccessModal
          rencontre={currentRencontre}
          response={successResponse.response}
          isUpdated={successResponse.isUpdated}
          onClose={() => setSuccessResponse(null)}
          onEdit={handleEditFromSuccess}
        />
      )}

      {/* Duplicate Alert Modal */}
      {duplicateResponse && (
        <RencontreDuplicateModal
          rencontre={currentRencontre}
          existingResponse={duplicateResponse}
          onClose={() => setDuplicateResponse(null)}
          onEdit={handleEditFromDuplicate}
        />
      )}

      {/* Check Response Modal */}
      {isCheckResponseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-emerald-100 max-w-md w-full p-6 relative">
            <button
              onClick={() => setIsCheckResponseModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-slate-900 mb-1">
              Consulter ou modifier votre réponse
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Recherchez votre réponse enregistrée pour la {currentRencontre.nom} par nom, email ou téléphone.
            </p>

            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={checkSearchInput}
                onChange={(e) => setCheckSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearchMyResponse()}
                placeholder="Votre nom, email ou 06..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-xs outline-none"
              />
              <button
                type="button"
                onClick={handleSearchMyResponse}
                className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Chercher
              </button>
            </div>

            {foundCheckResponse === 'NOT_FOUND' && (
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs text-slate-600 text-center">
                Aucune réponse trouvée avec ces coordonnées. Vous pouvez répondre au sondage dès maintenant.
              </div>
            )}

            {foundCheckResponse && foundCheckResponse !== 'NOT_FOUND' && (
              <div className="bg-emerald-50/70 border border-emerald-200 p-4 rounded-2xl text-xs space-y-2 mb-2">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>{foundCheckResponse.prenom} {foundCheckResponse.nom}</span>
                  <span className="text-emerald-800">{foundCheckResponse.participation === 'OUI' ? 'Présent (Oui)' : foundCheckResponse.participation === 'NON' ? 'Absent (Non)' : 'Incertain'}</span>
                </div>
                <div className="text-[11px] text-slate-600 space-y-0.5">
                  <div>{[foundCheckResponse.email, foundCheckResponse.telephone].filter(Boolean).join(' • ') || '-'}</div>
                  <div>
                    Zone : {foundCheckResponse.zone}{foundCheckResponse.ville ? ` (${foundCheckResponse.ville})` : ''}
                    {foundCheckResponse.dureePresence ? ` • Durée : ${foundCheckResponse.dureePresence === 'TROIS_JOURS' ? '3 jours' : 'Week-end'}` : ''}
                  </div>
                  {foundCheckResponse.aideOrganisation && (
                    <div>
                      Aide organisation : Oui {foundCheckResponse.domainesAide?.length ? `(${foundCheckResponse.domainesAide.join(', ')})` : ''}
                    </div>
                  )}
                  {foundCheckResponse.remarques && (
                    <div className="italic text-slate-700">« {foundCheckResponse.remarques} »</div>
                  )}
                </div>
                <div className="text-[10px] text-slate-500 pt-1 border-t border-emerald-200/70">
                  Enregistré le {new Date(foundCheckResponse.dateReponse).toLocaleDateString('fr-FR')}
                  {foundCheckResponse.updatedAt ? ` • Mis à jour le ${new Date(foundCheckResponse.updatedAt).toLocaleDateString('fr-FR')}` : ''}
                </div>
                {!isCurrentClosed ? (
                  <button
                    type="button"
                    onClick={() => {
                      setResponseToEdit(foundCheckResponse);
                      setIsCheckResponseModalOpen(false);
                      setView('survey');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full mt-2 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Modifier et renvoyer cette réponse
                  </button>
                ) : (
                  <div className="w-full mt-2 py-2 px-3 bg-slate-200/80 text-slate-600 rounded-xl text-[11px] font-bold text-center">
                    Formulaire fermé — modification désactivée
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default AppRencontre;
