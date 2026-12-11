import React, { useState } from 'react';
import { Search, Filter, Shield, ShieldCheck, Upload, Download, X, LogOut, User as UserIcon, ExternalLink, Calendar } from 'lucide-react';
import { UserRole, AppUser, ActiveTab } from '../types';
import { LogoMbok } from './LogoMbok';

interface HeaderProps {
  userRole: UserRole;
  onOpenAddMember: () => void;
  onOpenImportModal: () => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
  logoUrl?: string;
  appName?: string;
  associationName?: string;
  tagline?: string;
  onEditLogoClick?: () => void;
  currentUser?: AppUser | null;
  onLogout?: () => void;
  onSwitchPortal?: (portal: 'cartographie' | 'referent' | 'admin' | 'formulaire' | 'rencontre') => void;
  onNavigateToTab?: (tab: ActiveTab) => void;
}

export const Header: React.FC<HeaderProps> = ({
  userRole,
  onOpenAddMember,
  onOpenImportModal,
  onExportExcel,
  onExportCsv,
  logoUrl,
  appName = 'MDF Connect',
  associationName,
  tagline = 'Un espace unique pour gérer, coordonner et connecter les membres de Mbok de France.',
  onEditLogoClick,
  currentUser,
  onLogout,
  onSwitchPortal,
  onNavigateToTab
}) => {
  const [showExportMenu, setShowExportMenu] = useState(false);

  return (
    <header className="relative z-30 bg-white/95 backdrop-blur-md border-b border-emerald-200 shadow-xs transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-3 min-w-0 max-w-xl">
            <LogoMbok
              size="sm"
              showText={true}
              logoUrl={logoUrl}
              editable={userRole === 'admin'}
              onEditClick={userRole === 'admin' ? onEditLogoClick : undefined}
              appTitle={appName}
              badgeLabel="Espace Bureau"
              associationName={associationName}
              tagline={tagline}
            />
          </div>

          {/* Action Buttons & Profile (Right aligned) */}
          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 ml-auto">

            {/* DIRECT ACCESS LINK TO MDF CONNECT - ESPACE MEMBRES */}
            {onSwitchPortal && (
              <button
                onClick={() => onSwitchPortal('formulaire')}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white text-xs font-black rounded-xl border border-emerald-400/40 shadow-sm transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                title={`Ouvrir ${appName} – Espace membres (Inscription & mise à jour de la base de données)`}
              >
                <span className="text-sm">📝</span>
                <span className="hidden 2xl:inline font-['Outfit'] font-black tracking-wide">{appName} – Espace membres</span>
                <span className="2xl:hidden font-['Outfit'] font-black">Espace membres</span>
                <ExternalLink className="w-3 h-3 text-emerald-100 ml-0.5 shrink-0" />
              </button>
            )}

            {/* DIRECT ACCESS LINK TO MDF CONNECT - RENCONTRES (Admin uniquement) */}
            {onSwitchPortal && userRole === 'admin' && (
              <button
                onClick={() => onSwitchPortal('rencontre')}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-gradient-to-r from-emerald-800 via-teal-900 to-emerald-950 hover:from-emerald-700 hover:to-teal-800 text-white text-xs font-black rounded-xl border border-emerald-500/40 shadow-sm transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                title={`Ouvrir ${appName} – Rencontres (Sondage et organisation des rencontres)`}
              >
                <span className="text-sm">🕌</span>
                <span className="hidden 2xl:inline font-['Outfit'] font-black tracking-wide">{appName} – Rencontres</span>
                <span className="2xl:hidden font-['Outfit'] font-black">Rencontres</span>
                <ExternalLink className="w-3 h-3 text-emerald-300 ml-0.5 shrink-0" />
              </button>
            )}

            {/* Export Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50/80 hover:bg-emerald-100 text-slate-700 text-xs font-bold rounded-xl border border-emerald-200 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Exporter</span>
              </button>

              {showExportMenu && (
                <div className="absolute right-0 mt-1.5 w-52 bg-white rounded-2xl shadow-xl border border-emerald-100 py-1.5 z-50 text-xs text-slate-700 animate-in fade-in zoom-in-95 duration-150">
                  <button
                    onClick={() => {
                      onExportExcel();
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-emerald-50 text-slate-800 font-medium flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>📊 Exporter en Excel (.xlsx)</span>
                  </button>
                  <button
                    onClick={() => {
                      onExportCsv();
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-emerald-50 text-slate-800 font-medium flex items-center gap-2 border-t border-slate-100 transition-colors cursor-pointer"
                  >
                    <span>📄 Exporter en CSV (.csv)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Admin Action Buttons */}
            {userRole === 'admin' && (
              <>
                <button
                  onClick={onOpenImportModal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold rounded-xl border border-emerald-300 transition-colors shadow-2xs cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="hidden md:inline">Import Excel</span>
                </button>
              </>
            )}

            {/* User Account Info & Logout */}
            <div className="hidden sm:block h-6 w-px bg-slate-200 mx-0.5" />
            
            {currentUser && (
              <div className="flex items-center gap-2 bg-emerald-50/80 px-2.5 py-1.5 rounded-2xl border border-emerald-200/80">
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-extrabold text-xs shadow-2xs shrink-0">
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'A'}
                </div>
                <div className="hidden md:flex flex-col">
                  <span className="text-xs font-bold text-slate-900 leading-tight">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] font-extrabold text-emerald-800 flex items-center gap-0.5">
                    {userRole === 'admin' ? (
                      <>
                        <ShieldCheck className="w-3 h-3 text-emerald-600 inline" />
                        <span>Administrateur</span>
                      </>
                    ) : (
                      <>
                        <Shield className="w-3 h-3 text-slate-500 inline" />
                        <span>Utilisateur</span>
                      </>
                    )}
                  </span>
                </div>
              </div>
            )}

            {onLogout && (
              <button
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl border border-rose-200 transition-all active:scale-95 cursor-pointer"
                title="Se déconnecter"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Déconnexion</span>
              </button>
            )}
          </div>

        </div>
      </div>
    </header>
  );
};

