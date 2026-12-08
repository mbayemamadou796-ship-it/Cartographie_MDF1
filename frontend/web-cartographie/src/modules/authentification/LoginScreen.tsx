import React, { useState, useRef, useEffect } from 'react';
import { LogoMbok } from '../parametres/LogoMbok';
import { Lock, User, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';

export type LoginResult = boolean | { success: boolean; error?: string };

interface LoginScreenProps {
  onLogin: (username: string, password: string) => LoginResult | Promise<LoginResult>;
  logoUrl?: string;
  appName?: string;
  associationName?: string;
  tagline?: string;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  logoUrl,
  appName = 'MDF Connect',
  associationName = 'Mbok de France',
  tagline = 'Un espace unique pour gérer, coordonner et connecter les membres de Mbok de France.'
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isSubmittingRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Désactiver les clics multiples pendant l'authentification
    if (isLoading || isSubmittingRef.current) return;

    setError(null);

    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (!trimmedUser && !trimmedPass) {
      setError('Veuillez saisir votre identifiant et votre mot de passe.');
      return;
    }
    if (!trimmedUser) {
      setError('Veuillez saisir votre identifiant.');
      return;
    }
    if (!trimmedPass) {
      setError('Veuillez saisir votre mot de passe.');
      return;
    }

    isSubmittingRef.current = true;
    setIsLoading(true);

    timerRef.current = window.setTimeout(async () => {
      try {
        const result = await onLogin(trimmedUser, trimmedPass);
        const isSuccess = typeof result === 'boolean' ? result : result.success;

        if (!isSuccess) {
          const message =
            typeof result === 'object' && result.error
              ? result.error
              : 'Identifiant ou mot de passe incorrect. Veuillez vérifier vos informations.';
          setError(message);
          setIsLoading(false);
          isSubmittingRef.current = false;
        }
      } catch {
        setError('Problème de connexion : impossible de finaliser l\'authentification. Veuillez réessayer.');
        setIsLoading(false);
        isSubmittingRef.current = false;
      }
    }, 450);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      
      {/* Background Decorative Circles */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-lime-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-emerald-100/90 p-6 sm:p-8 relative z-10 animate-in fade-in zoom-in-95 duration-300">
        
        {/* Top Centered Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <LogoMbok
            size="lg"
            showText={false}
            logoUrl={logoUrl}
            appTitle={appName}
            associationName={associationName}
            tagline={tagline}
            className="mb-3"
          />
          <h1 className="text-2xl sm:text-[26px] font-black text-slate-900 font-['Outfit'] tracking-tight">
            {appName === 'MDF Connect' ? (
              <>
                MDF <span className="text-[#10a352]">Connect</span>
              </>
            ) : (
              appName
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-1.5 max-w-sm leading-relaxed">
            {tagline}
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-800 text-xs animate-in fade-in duration-150"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="font-semibold leading-relaxed">{error}</div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          
          {/* Identifiant Field */}
          <div>
            <label htmlFor="login-identifier" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Identifiant
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <User className="w-4 h-4" />
              </div>
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                disabled={isLoading}
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Saisissez votre identifiant"
                className="block w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:border-[#10a352] focus:ring-2 focus:ring-emerald-500/15 outline-none transition-all font-medium disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          {/* Mot de passe Field */}
          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mot de passe
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                disabled={isLoading}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Saisissez votre mot de passe"
                className="block w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:border-[#10a352] focus:ring-2 focus:ring-emerald-500/15 outline-none transition-all font-medium disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer disabled:opacity-50"
                title={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button with Loading State & Multi-Click Protection */}
          <button
            type="submit"
            disabled={isLoading}
            aria-busy={isLoading}
            className="w-full mt-1 py-3 px-4 bg-[#10a352] hover:bg-[#0d8c46] active:scale-[0.99] text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed disabled:active:scale-100"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Connexion en cours...</span>
              </>
            ) : (
              <span>Se connecter</span>
            )}
          </button>
        </form>

        {/* Footer info */}
        <p className="mt-6 text-[11px] text-center text-slate-500 font-medium">
          {associationName} • Plateforme numérique
        </p>

      </div>
    </div>
  );
};
