import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, LogOut, User, X } from 'lucide-react';
import { isNativeWrappedWebView } from '../lib/environment';
import {
  signInWithGoogleOAuth,
  signOutSupabase,
} from '../lib/supabase';
import type { UserProfile } from '../types/pultok';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  isApkMode: boolean;
  isGoogleAuthed: boolean;
  onEmailPasswordLogin: (payload: {
    identifier: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onQuickGmailLogin: (email: string) => Promise<{ ok: boolean; error?: string }>;
  onRegisterUser: (payload: {
    fullName: string;
    username: string;
    birthDate: string;
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSignOut: () => void;
  onGoToProfile: () => void;
  onRequestPushPermission: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  guestLockMessage?: string | null;
}

const MONTHS_AZ = [
  { value: '01', label: 'Yanvar' },
  { value: '02', label: 'Fevral' },
  { value: '03', label: 'Mart' },
  { value: '04', label: 'Aprel' },
  { value: '05', label: 'May' },
  { value: '06', label: 'İyun' },
  { value: '07', label: 'İyul' },
  { value: '08', label: 'Avqust' },
  { value: '09', label: 'Sentyabr' },
  { value: '10', label: 'Oktyabr' },
  { value: '11', label: 'Noyabr' },
  { value: '12', label: 'Dekabr' },
];

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 1939 }, (_, i) => String(CURRENT_YEAR - i));

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  profile,
  isApkMode,
  isGoogleAuthed,
  onEmailPasswordLogin,
  onQuickGmailLogin,
  onRegisterUser,
  onSignOut,
  onGoToProfile,
  onRequestPushPermission,
  onNotify,
  guestLockMessage = null,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'gmail_quick'>('login');
  const [loading, setLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Quick Gmail fallback state
  const [quickGmail, setQuickGmail] = useState('');

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  if (!isOpen) return null;

  const isSignedIn =
    isGoogleAuthed || (profile.id !== 'guest' && Boolean(profile.email));

  const handleGoogleClick = async () => {
    setAuthNotice(null);
    onRequestPushPermission();

    if (isApkMode && isNativeWrappedWebView()) {
      setMode('gmail_quick');
      return;
    }

    setLoading(true);
    const result = await signInWithGoogleOAuth();
    setLoading(false);

    if (result.error) {
      // Fallback immediately to 1-click quick Gmail sign-in modal when in preview iframe or OAuth unavailable
      setAuthNotice(null);
      setMode('gmail_quick');
    }
  };

  const handleQuickGmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthNotice(null);
    const trimmed = quickGmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setAuthNotice('Zəhmət olmasa düzgün Gmail ünvanı daxil edin (məs: adiniz@gmail.com).');
      return;
    }

    onRequestPushPermission();
    setLoading(true);
    const res = await onQuickGmailLogin(trimmed);
    setLoading(false);

    if (!res.ok) {
      const errText = res.error || 'Gmail ilə giriş zamanı xəta baş verdi.';
      setAuthNotice(errText);
      onNotify(errText, 'error');
      return;
    }

    setQuickGmail('');
    setMode('login');
    onClose();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthNotice(null);
    if (!loginIdentifier.trim() || !loginPassword) {
      setAuthNotice('Zəhmət olmasa e-poçt/istifadəçi adı və şifrənizi daxil edin.');
      return;
    }

    onRequestPushPermission();
    setLoading(true);
    const res = await onEmailPasswordLogin({
      identifier: loginIdentifier.trim(),
      password: loginPassword,
    });
    setLoading(false);

    if (!res.ok) {
      const errText = res.error || 'E-poçt/istifadəçi adı və ya şifrə yanlışdır.';
      setAuthNotice(errText);
      onNotify(errText, 'error');
      return;
    }

    setLoginIdentifier('');
    setLoginPassword('');
    onClose();
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthNotice(null);

    if (!regName.trim() || !regUsername.trim() || !regEmail.trim() || !regPassword) {
      setAuthNotice('Zəhmət olmasa bütün tələb olunan xanaları doldurun.');
      return;
    }
    if (!birthDay || !birthMonth || !birthYear) {
      setAuthNotice('Zəhmət olmasa doğum tarixinizi (gün, ay, il) seçin.');
      return;
    }
    if (regPassword.length < 6) {
      setAuthNotice('Şifrə ən azı 6 simvoldan ibarət olmalıdır.');
      return;
    }

    onRequestPushPermission();
    setLoading(true);
    const birthDate = `${birthDay}.${birthMonth}.${birthYear}`;
    const res = await onRegisterUser({
      fullName: regName.trim(),
      username: regUsername.trim(),
      birthDate,
      email: regEmail.trim(),
      password: regPassword,
    });
    setLoading(false);

    if (!res.ok) {
      const errText = res.error || 'Qeydiyyat zamanı xəta baş verdi.';
      setAuthNotice(errText);
      onNotify(errText, 'error');
      return;
    }

    setRegName('');
    setRegUsername('');
    setBirthDay('');
    setBirthMonth('');
    setBirthYear('');
    setRegEmail('');
    setRegPassword('');
    setMode('login');
    onClose();
  };

  const handleLogout = async () => {
    await signOutSupabase();
    onSignOut();
    onNotify('Hesabdan çıxış edildi.', 'success');
    onClose();
  };

  return (
    <div
      data-guest-allowed="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-[400px] rounded-2xl sm:rounded-3xl border border-white/10 bg-[#12131A] shadow-2xl overflow-hidden max-h-[calc(100dvh-1.5rem)] flex flex-col">
        {/* Top Modal Header */}
        <div className="px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          {!isSignedIn && (mode === 'register' || mode === 'gmail_quick') ? (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setAuthNotice(null);
              }}
              className="min-w-[44px] min-h-[44px] -ml-2 px-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
              aria-label="Girişə qayıt"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Geri</span>
            </button>
          ) : (
            <div className="w-11" />
          )}

          <span className="font-display text-xl font-bold tracking-tight text-white">
            Pul<span className="text-amber-400">Tok</span>
          </span>

          <button
            type="button"
            onClick={() => {
              setMode('login');
              setAuthNotice(null);
              onClose();
            }}
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 inline-flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Bağla"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="px-5 sm:px-7 py-5 overflow-y-auto space-y-5">
          {!isSignedIn && guestLockMessage && (
            <div
              role="alert"
              className="rounded-xl border border-amber-400/45 bg-amber-400/12 px-3.5 py-2.5 text-xs font-semibold text-amber-200 leading-relaxed"
            >
              {guestLockMessage}
            </div>
          )}
          {isSignedIn ? (
            /* Authenticated View: ONLY Personal Profile + Sign Out */
            <div className="space-y-5">
              <div className="text-center space-y-1">
                <h2 id="auth-modal-title" className="font-display text-xl font-bold text-white">
                  Şəxsi Profilim
                </h2>
                <p className="text-xs text-slate-400">Hesabınız aktivdir</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#191B24] p-4 space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-full p-[2px] bg-gradient-to-tr from-sky-400 via-amber-400 to-rose-500 shrink-0">
                    <div className="w-full h-full rounded-full overflow-hidden bg-[#0B0F19]">
                      {profile.avatarUrl ? (
                        <img
                          src={profile.avatarUrl}
                          alt={profile.fullName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-amber-400 font-display text-lg font-bold">
                          {profile.fullName.charAt(0)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold text-white truncate">{profile.fullName}</p>
                    <p className="text-xs text-slate-400 truncate">@{profile.username}</p>
                    {profile.email && (
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{profile.email}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-center">
                  <div className="rounded-xl bg-[#12131A] px-2 py-2.5">
                    <p className="text-[11px] text-slate-400">Balans</p>
                    <p className="font-mono-num text-sm font-bold text-amber-400 mt-0.5">
                      {profile.coins}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#12131A] px-2 py-2.5">
                    <p className="text-[11px] text-slate-400">Status</p>
                    <p className="text-xs font-semibold text-white mt-1">
                      {profile.isVip ? 'VIP Üzv' : 'Standart'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#12131A] px-2 py-2.5">
                    <p className="text-[11px] text-slate-400">Səviyyə</p>
                    <p className="font-mono-num text-sm font-bold text-sky-400 mt-0.5">
                      Lv.{profile.level}
                    </p>
                  </div>
                </div>

                {profile.birthDate && (
                  <p className="text-xs text-slate-400 text-center">
                    Doğum tarixi: <span className="text-slate-200">{profile.birthDate}</span>
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onGoToProfile();
                    onClose();
                  }}
                  className="w-full h-12 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4" />
                  <span>Profilimə Keç</span>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full h-12 rounded-xl border border-white/12 bg-[#191B24] hover:bg-white/5 text-slate-200 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-400" />
                  <span>Hesabdan Çıx</span>
                </button>
              </div>
            </div>
          ) : mode === 'login' ? (
            /* Unauthenticated Login View (TikTok & Instagram Inspired) */
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-white">
                  PulTok-a daxil ol
                </h2>
                <p className="text-xs sm:text-sm text-slate-400">
                  Profilini idarə et, paylaşım et və sikkələr qazan.
                </p>
              </div>

              {/* Primary Quick Login: Google (Gmail) */}
              <div>
                <button
                  type="button"
                  onClick={handleGoogleClick}
                  disabled={loading}
                  className="relative w-full h-12 px-3.5 rounded-xl border border-white/15 bg-[#1B1D26] hover:bg-[#232633] text-white font-semibold text-xs sm:text-sm flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
                >
                  <svg
                    className="w-5 h-5 absolute left-4 shrink-0"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span className="truncate pl-7">Google (Gmail) ilə davam et</span>
                </button>
              </div>

              {authNotice && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed">
                  {authNotice}
                </div>
              )}

              {/* VƏ YA E-POÇT İLƏ Divider */}
              <div className="flex items-center gap-3 py-1">
                <span className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] font-bold tracking-wider text-slate-400 whitespace-nowrap">
                  VƏ YA E-POÇT İLƏ
                </span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              {/* Email / Username + Password Form */}
              <form onSubmit={handleLoginSubmit} className="space-y-3">
                <p className="text-xs font-semibold text-slate-300">
                  E-poçt və ya istifadəçi adı ilə daxil ol
                </p>

                <input
                  type="text"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  required
                  autoComplete="username"
                  placeholder="E-poçt və ya istifadəçi adı"
                  className="w-full h-12 rounded-xl border border-white/12 bg-[#191B24] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />

                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="Şifrə"
                    className="w-full h-12 rounded-xl border border-white/12 bg-[#191B24] pl-3.5 pr-12 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((v) => !v)}
                    aria-label={showLoginPassword ? 'Şifrəni gizlət' : 'Şifrəni göstər'}
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Yoxlanılır...' : 'Daxil ol'}
                </button>
              </form>

              {!isApkMode && (
                <div className="pt-1">
                  <PWAInstallButton variant="card" onNotify={onNotify} />
                </div>
              )}
            </div>
          ) : mode === 'gmail_quick' ? (
            /* Quick Gmail Confirmation View (1-click fallback when OAuth is unavailable or in preview iframe) */
            <div className="space-y-5 py-1">
              <div className="flex flex-col items-center text-center space-y-2.5">
                <div className="w-12 h-12 rounded-2xl border border-white/15 bg-[#1B1D26] flex items-center justify-center shadow-lg">
                  <svg className="w-6 h-6" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                </div>

                <div className="space-y-1">
                  <h2 id="auth-modal-title" className="font-display text-xl font-bold text-white">
                    Google (Gmail) ilə Giriş
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400">
                    Gmail ünvanınızı daxil edin və 1 kliklə təsdiqləyərək hesabınıza keçin.
                  </p>
                </div>
              </div>

              {authNotice && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed">
                  {authNotice}
                </div>
              )}

              <form onSubmit={handleQuickGmailSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Gmail Ünvanınız
                  </label>
                  <input
                    type="email"
                    value={quickGmail}
                    onChange={(e) => {
                      setQuickGmail(e.target.value);
                      setAuthNotice(null);
                    }}
                    required
                    autoFocus
                    autoComplete="email"
                    placeholder="adiniz@gmail.com"
                    className="w-full h-12 rounded-xl border border-white/12 bg-[#191B24] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Təsdiqlənir...' : 'Təsdiqlə və Daxil Ol'}
                </button>
              </form>
            </div>
          ) : (
            /* Registration View */
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-white">
                  Qeydiyyatdan keç
                </h2>
                <p className="text-xs sm:text-sm text-slate-400">
                  Yeni PulTok profilini saniyələr içində yarat.
                </p>
              </div>

              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={loading}
                className="relative w-full h-12 px-3.5 rounded-xl border border-white/15 bg-[#1B1D26] hover:bg-[#232633] text-white font-semibold text-xs sm:text-sm flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
              >
                <svg
                  className="w-5 h-5 absolute left-4 shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span className="truncate pl-7">Google (Gmail) ilə davam et</span>
              </button>

              <div className="flex items-center gap-3 py-0.5">
                <span className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] font-bold tracking-wider text-slate-400 whitespace-nowrap">
                  VƏ YA E-POÇT İLƏ
                </span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              {authNotice && (
                <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed">
                  {authNotice}
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Ad və Soyad
                  </label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    required
                    autoComplete="name"
                    placeholder="Məs: Aysel Məmmədova"
                    className="w-full h-11 rounded-xl border border-white/12 bg-[#191B24] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    İstifadəçi adı
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400 select-none">
                      @
                    </span>
                    <input
                      type="text"
                      value={regUsername}
                      onChange={(e) =>
                        setRegUsername(
                          e.target.value.replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9_.]/g, '')
                        )
                      }
                      required
                      autoComplete="username"
                      placeholder="istifadeci_adi"
                      className="w-full h-11 rounded-xl border border-white/12 bg-[#191B24] pl-8 pr-3.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* TikTok-style Day / Month / Year Birth Date Picker */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Doğum tarixi
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={birthDay}
                      onChange={(e) => setBirthDay(e.target.value)}
                      required
                      aria-label="Doğum günü"
                      className="h-11 rounded-xl border border-white/12 bg-[#191B24] px-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                    >
                      <option value="">Gün</option>
                      {DAYS.map((d) => (
                        <option key={d} value={d}>
                          {Number(d)}
                        </option>
                      ))}
                    </select>

                    <select
                      value={birthMonth}
                      onChange={(e) => setBirthMonth(e.target.value)}
                      required
                      aria-label="Doğum ayı"
                      className="h-11 rounded-xl border border-white/12 bg-[#191B24] px-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                    >
                      <option value="">Ay</option>
                      {MONTHS_AZ.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>

                    <select
                      value={birthYear}
                      onChange={(e) => setBirthYear(e.target.value)}
                      required
                      aria-label="Doğum ili"
                      className="h-11 rounded-xl border border-white/12 bg-[#191B24] px-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                    >
                      <option value="">İl</option>
                      {YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    E-poçt (Gmail)
                  </label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="adiniz@gmail.com"
                    className="w-full h-11 rounded-xl border border-white/12 bg-[#191B24] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Şifrə</label>
                  <div className="relative">
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Ən azı 6 simvol"
                      className="w-full h-11 rounded-xl border border-white/12 bg-[#191B24] pl-3.5 pr-12 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword((v) => !v)}
                      aria-label={showRegPassword ? 'Şifrəni gizlət' : 'Şifrəni göstər'}
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {showRegPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 mt-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Hesab yaradılır...' : 'Qeydiyyatdan keç'}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Bottom Switch Footer (Hidden when signed in or in quick Gmail mode) */}
        {!isSignedIn && mode !== 'gmail_quick' && (
          <div className="border-t border-white/10 bg-[#0D0E14] px-5 py-4 text-center text-xs sm:text-sm text-slate-400 shrink-0">
            {mode === 'login' ? (
              <>
                Hesabın yoxdur?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setAuthNotice(null);
                  }}
                  className="font-semibold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                >
                  Qeydiyyatdan keç
                </button>
              </>
            ) : (
              <>
                Artıq hesabın var?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setAuthNotice(null);
                  }}
                  className="font-semibold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                >
                  Daxil ol
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
