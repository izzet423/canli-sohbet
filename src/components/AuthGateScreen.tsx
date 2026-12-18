import React, { useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Phone,
  Shield,
  Sparkles,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { sanitizeText } from '../lib/security';
import { ApkDownloadButton } from './ApkDownloadButton';
import { LegalPolicyModal } from './LegalPolicyModal';

interface AuthGateScreenProps {
  siteName?: string;
  apkDownloadUrl?: string;
  hideApkButton?: boolean;
  isModal?: boolean;
  onClose?: () => void;
  onLocalAuthSuccess: (payload: {
    mode: 'login' | 'register';
    fullName: string;
    username: string;
    email: string;
  }) => void;
}

export const AuthGateScreen: React.FC<AuthGateScreenProps> = ({
  siteName = 'PulTok',
  apkDownloadUrl,
  hideApkButton = false,
  isModal = false,
  onClose,
  onLocalAuthSuccess,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState<'email' | 'phone'>('email');
  const [countryCode, setCountryCode] = useState('AZ');
  const [phoneInput, setPhoneInput] = useState('');
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'privacy' | 'terms'>('privacy');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const countryList: Array<{ code: string; name: string; dial: string; flag: string }> = (() => {
    const fallback = [
      { code: 'AZ', name: 'Azərbaycan', dial: '+994', flag: '🇦🇿' },
      { code: 'TR', name: 'Türkiyə', dial: '+90', flag: '🇹🇷' },
      { code: 'RU', name: 'Rusiya', dial: '+7', flag: '🇷🇺' },
      { code: 'GE', name: 'Gürcüstan', dial: '+995', flag: '🇬🇪' },
      { code: 'DE', name: 'Almaniya', dial: '+49', flag: '🇩🇪' },
      { code: 'US', name: 'ABŞ', dial: '+1', flag: '🇺🇸' },
      { code: 'GB', name: 'Böyük Britaniya', dial: '+44', flag: '🇬🇧' },
      { code: 'UA', name: 'Ukrayna', dial: '+380', flag: '🇺🇦' },
      { code: 'FR', name: 'Fransa', dial: '+33', flag: '🇫🇷' },
      { code: 'AE', name: 'BƏƏ', dial: '+971', flag: '🇦🇪' },
      { code: 'SA', name: 'Səudiyyə Ərəbistanı', dial: '+966', flag: '🇸🇦' },
      { code: 'KZ', name: 'Qazaxıstan', dial: '+7', flag: '🇰🇿' },
    ];
    try {
      const ext = (
        window as unknown as {
          PulTokLiveTools?: {
            countries?: Array<{ code: string; name: string; dial: string; flag: string }>;
          };
        }
      ).PulTokLiveTools?.countries;
      return Array.isArray(ext) && ext.length > 0 ? ext : fallback;
    } catch {
      return fallback;
    }
  })();

  const selectedCountry =
    countryList.find((c) => c.code === countryCode) || countryList[0];

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');

    if (!supabase || !isSupabaseConfigured) {
      setErrorMsg(
        'Google OAuth üçün ətraf mühit dəyişənlərində VITE_SUPABASE_URL və VITE_SUPABASE_ANON_KEY konfiqurasiya edilməlidir.'
      );
      return;
    }

    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      if (error) {
        setErrorMsg(error.message);
        setGoogleLoading(false);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Google ilə giriş zamanı xəta baş verdi.'
      );
      setGoogleLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!supabase || !isSupabaseConfigured) {
      setErrorMsg('Şifrə bərpası üçün Supabase bağlantısı aktiv olmalıdır.');
      return;
    }

    if (forgotMode === 'phone') {
      const digits = phoneInput.replace(/\D/g, '');
      if (digits.length < 7) {
        setErrorMsg('Zəhmət olmasa düzgün telefon nömrəsi daxil edin.');
        return;
      }
      const fullPhone = `${selectedCountry.dial}${digits}`;
      setLoading(true);
      try {
        const { error } = await supabase.auth.signInWithOtp({
          phone: fullPhone,
        });
        if (error) {
          setInfoMsg(
            'SMS OTP xidməti hazırda konfiqurasiya edilməyib. Zəhmət olmasa "Gmail ilə" şifrə bərpasından istifadə edin.'
          );
        } else {
          setInfoMsg(
            `Təsdiq kodu ${fullPhone} nömrəsinə SMS ilə göndərildi. Kodu daxil edib hesabınıza daxil ola bilərsiniz.`
          );
        }
      } catch {
        setInfoMsg(
          'SMS xidməti müvəqqəti əlçatan deyil. Zəhmət olmasa Gmail ilə bərpa seçin.'
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Zəhmət olmasa etibarlı Gmail / E-poçt ünvanı daxil edin.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: 'https://pultok.com',
      });
      if (error) {
        setErrorMsg(error.message);
      } else {
        setInfoMsg(
          'Şifrə yeniləmə linki Gmail ünvanınıza göndərildi! E-poçt qutunuzu (və Spam qovluğunu) yoxlayın.'
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Bərpa linki göndərilərkən xəta baş verdi.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setErrorMsg('E-poçt ünvanı və ən azı 6 simvollu şifrə daxil edin.');
      return;
    }

    const cleanUsername =
      username.trim().replace(/[^a-zA-Z0-9_]/g, '') ||
      trimmedEmail.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') ||
      'istifadeci';

    const resolvedName = sanitizeText(fullName, 60) || cleanUsername;

    if (!supabase || !isSupabaseConfigured) {
      onLocalAuthSuccess({
        mode: authTab,
        fullName: resolvedName,
        username: cleanUsername,
        email: trimmedEmail,
      });
      return;
    }

    setLoading(true);
    try {
      if (authTab === 'register') {
        const digits = phoneInput.replace(/\D/g, '');
        const fullPhone = digits ? `${selectedCountry.dial}${digits}` : '';
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              full_name: resolvedName,
              username: cleanUsername,
              country_code: selectedCountry.code,
              country_flag: selectedCountry.flag,
              phone_number: fullPhone,
            },
          },
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          if (data.user?.id) {
            try {
              await supabase
                .from('profiles')
                .update({
                  country_code: selectedCountry.code,
                  country_flag: selectedCountry.flag,
                  ...(fullPhone ? { phone_number: fullPhone } : {}),
                })
                .eq('id', data.user.id);
            } catch {
              // Optional profile columns may not exist yet
            }
          }
          if (!data.session) {
            setInfoMsg(
              'Qeydiyyat tamamlandı! E-poçtunuza göndərilən təsdiq linkinə klikləyin və ya daxil olun.'
            );
          }
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMsg(
            error.message === 'Invalid login credentials'
              ? 'E-poçt və ya şifrə yanlışdır.'
              : error.message
          );
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Giriş zamanı gözlənilməz xəta.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={() => {
        if (isModal && onClose) onClose();
      }}
      className={`${
        isModal
          ? 'fixed inset-0 z-[95] bg-black/80 backdrop-blur-md overflow-y-auto'
          : 'min-h-[100dvh] w-full bg-[#090D18] relative overflow-x-clip overflow-y-auto'
      } text-white flex items-center justify-center p-4`}
    >
      {/* Ambient Neon Gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-violet-600/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-amber-500/20 blur-3xl"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-md rounded-3xl border border-white/15 bg-[#111728]/95 backdrop-blur-xl p-5 sm:p-7 shadow-2xl space-y-5 my-auto"
      >
        <div className="flex items-center justify-between gap-2">
          {isModal && onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className="min-h-[36px] px-3 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Qonaq kimi davam et</span>
            </button>
          ) : (
            <span />
          )}
          <ApkDownloadButton apkDownloadUrl={apkDownloadUrl} />
        </div>

        {/* Logo & Brand */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 via-rose-500 to-violet-600 flex items-center justify-center text-white font-display font-extrabold text-2xl shadow-lg shadow-amber-500/25">
            {(siteName.trim()[0] || 'P').toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
              {siteName}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Canlı Yayım, Səsli Otaqlar &amp; Sosial Platforma</span>
            </p>
          </div>
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading || loading}
          className="w-full min-h-[48px] px-4 rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2.5 shadow-lg transition-all cursor-pointer active:scale-[0.99]"
        >
          {googleLoading ? (
            <Loader2 className="w-5 h-5 animate-spin text-slate-800" />
          ) : (
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
          )}
          <span>Google ilə Daxil Ol</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[11px] font-semibold text-slate-400">
            və ya E-poçt ilə
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Login / Register Mode Switch */}
        {!isForgotPassword && (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#090D18] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`min-h-[42px] rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                authTab === 'login'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Daxil Ol
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`min-h-[42px] rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                authTab === 'register'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Qeydiyyat
            </button>
          </div>
        )}

        {isForgotPassword ? (
          <form onSubmit={handleForgotPasswordSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#090D18] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setForgotMode('email');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`min-h-[38px] rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  forgotMode === 'email'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Gmail ilə
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgotMode('phone');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`min-h-[38px] rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  forgotMode === 'phone'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Telefon nömrəsi
              </button>
            </div>

            {forgotMode === 'email' ? (
              <>
                <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs text-amber-100">
                  Gmail / E-poçt ünvanınızı daxil edin. Şifrəni yeniləmək üçün sizə rəsmi bərpa linki göndəriləcək.
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Gmail / E-poçt ünvanı
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@gmail.com"
                      className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090D18] pl-9 pr-3 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3 text-xs text-sky-100">
                  Ölkə kodunu seçib telefon nömrənizi daxil edin. Təsdiq kodu (SMS OTP) nömrənizə göndəriləcək.
                </div>

                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    aria-label="Ölkə kodu"
                    className="w-28 shrink-0 min-h-[44px] rounded-xl border border-white/15 bg-[#090D18] px-2 text-xs text-white focus:border-amber-400 focus:outline-none cursor-pointer"
                  >
                    {countryList.map((c) => (
                      <option key={c.code} value={c.code} className="bg-slate-900">
                        {c.flag} {c.dial}
                      </option>
                    ))}
                  </select>
                  <div className="relative flex-1 min-w-0">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="50 123 45 67"
                      className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090D18] pl-9 pr-3 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2.5 text-xs text-emerald-200">
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg hover:brightness-105 disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {forgotMode === 'phone' ? 'SMS Kod Göndər' : 'Bərpa Linki Göndər'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsForgotPassword(false);
                setErrorMsg('');
                setInfoMsg('');
              }}
              className="w-full min-h-[38px] rounded-xl bg-white/6 hover:bg-white/10 text-xs font-bold text-slate-300 cursor-pointer"
            >
              Girişə qayıt
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {authTab === 'register' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Ad Soyad
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="İzzət Novruzov"
                        className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090D18] pl-9 pr-3 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      İstifadəçi adı
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="izzet_baku"
                      className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090D18] px-3 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Ölkə və Telefon nömrəsi
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      aria-label="Ölkə seç"
                      className="w-36 shrink-0 min-h-[44px] rounded-xl border border-white/15 bg-[#090D18] px-2 text-xs text-white focus:border-amber-400 focus:outline-none cursor-pointer"
                    >
                      {countryList.map((c) => (
                        <option key={c.code} value={c.code} className="bg-slate-900">
                          {c.flag} {c.name} ({c.dial})
                        </option>
                      ))}
                    </select>
                    <div className="relative flex-1 min-w-0">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="50 123 45 67"
                        className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090D18] pl-9 pr-3 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                E-poçt ünvanı
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@gmail.com"
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090D18] pl-9 pr-3 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-semibold text-slate-300">
                  Şifrə (minimum 6 simvol)
                </label>
                {authTab === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(true);
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="text-[11px] font-bold text-amber-300 hover:text-amber-200 hover:underline cursor-pointer"
                  >
                    Şifrəni unutmusan?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090D18] pl-9 pr-3 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2.5 text-xs text-emerald-200">
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 hover:brightness-105 disabled:opacity-60 cursor-pointer transition-all"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : authTab === 'login' ? (
                <LogIn className="w-4 h-4" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              <span>
                {authTab === 'login'
                  ? 'Hesaba Daxil Ol'
                  : 'Qeydiyyatdan Keç (+1000 Sikkə)'}
              </span>
            </button>

            {/* Google Play Mandatory Legal Agreement Links */}
            <div className="pt-2 text-center text-[11px] text-slate-400 leading-relaxed border-t border-white/5">
              <span>Daxil olmaqla PulTok-un </span>
              <button
                type="button"
                onClick={() => {
                  setLegalTab('terms');
                  setIsLegalOpen(true);
                }}
                className="text-amber-400 hover:text-amber-300 underline font-semibold cursor-pointer"
              >
                İstifadə Şərtləri (18+)
              </button>
              <span> və </span>
              <button
                type="button"
                onClick={() => {
                  setLegalTab('privacy');
                  setIsLegalOpen(true);
                }}
                className="text-cyan-300 hover:text-cyan-200 underline font-semibold cursor-pointer"
              >
                Məxfilik Siyasəti
              </button>
              <span> ilə razılaşırsınız.</span>
            </div>
          </form>
        )}
      </div>

      <LegalPolicyModal
        isOpen={isLegalOpen}
        initialTab={legalTab}
        onClose={() => setIsLegalOpen(false)}
      />
    </div>
  );
};
