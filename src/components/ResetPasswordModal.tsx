import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Lock, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { checkRateLimit } from '../lib/security';

interface ResetPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const ResetPasswordModal: React.FC<ResetPasswordModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [doneMsg, setDoneMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setDoneMsg('');

    const rl = checkRateLimit('auth_update_password', 2000);
    if (!rl.allowed) {
      setErrorMsg(`Zəhmət olmasa ${rl.waitSec} saniyə gözləyin.`);
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg('Yeni şifrə minimum 6 simvol olmalıdır.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Şifrələr uyğun gəlmir.');
      return;
    }
    if (!supabase || !isSupabaseConfigured) {
      setErrorMsg('Supabase bağlantısı aktiv deyil.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setErrorMsg(error.message);
      } else {
        setDoneMsg('Şifrəniz uğurla yeniləndi!');
        setNewPassword('');
        setConfirmPassword('');
        window.setTimeout(() => {
          onSuccess?.();
          onClose();
        }, 1200);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Şifrə yenilənərkən xəta baş verdi.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[125] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-white/15 bg-[#121728] p-5 sm:p-6 space-y-4 shadow-2xl text-white"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
                Yeni şifrə təyin et
              </h2>
              <p className="text-[11px] text-slate-400">
                Hesabınız üçün yeni təhlükəsiz şifrə daxil edin
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="w-9 h-9 rounded-xl bg-white/8 hover:bg-white/15 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Yeni Şifrə (minimum 6 simvol)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090D18] pl-9 pr-3 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Yeni Şifrəni Təkrarla
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090D18] pl-9 pr-3 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {doneMsg && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{doneMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg hover:brightness-105 disabled:opacity-60 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Şifrəni Yenilə</span>
          </button>
        </form>
      </div>
    </div>
  );
};
