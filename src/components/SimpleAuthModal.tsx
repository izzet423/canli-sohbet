import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Loader2,
  LogOut,
  Save,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import { inspectMediaFileForNsfw } from '../lib/security';
import { isSupabaseConfigured } from '../lib/supabase';
import { uploadImageToPultokServer } from '../lib/supabaseSync';
import { LegalPolicyModal } from './LegalPolicyModal';
import type { UserProfile } from '../types/pultok';

interface SimpleAuthModalProps {
  isOpen: boolean;
  profile: UserProfile;
  onClose: () => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => boolean | void;
  onSignOut: () => void;
  onDeleteAccount?: () => Promise<void> | void;
}

export const SimpleAuthModal: React.FC<SimpleAuthModalProps> = ({
  isOpen,
  profile,
  onClose,
  onUpdateProfile,
  onSignOut,
  onDeleteAccount,
}) => {
  const [fullName, setFullName] = useState(profile.fullName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [confirmDeleteStep, setConfirmDeleteStep] = useState<0 | 1>(0);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'privacy' | 'terms'>('privacy');

  useEffect(() => {
    if (isOpen) {
      setFullName(profile.fullName);
      setUsername(profile.username);
      setBio(profile.bio);
      setAvatarUrl(profile.avatarUrl);
      setAvatarError('');
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError('');

    const check = await inspectMediaFileForNsfw(file);
    if (!check.safe) {
      setAvatarError(check.reason || '18+ və ya uyğunsuz şəkil bloklandı.');
      return;
    }

    setUploadingAvatar(true);
    try {
      const uploadedUrl = await uploadImageToPultokServer(file);
      setAvatarUrl(uploadedUrl);
    } catch (err) {
      setAvatarError(
        err instanceof Error ? err.message : 'Profil şəkli yüklənmədi.'
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingAvatar) return;
    const ok = onUpdateProfile({
      fullName: fullName.trim() || profile.fullName,
      username:
        username.trim().replace(/[^a-zA-Z0-9_]/g, '') || profile.username,
      bio: bio.trim(),
      avatarUrl: avatarUrl || profile.avatarUrl,
    });
    if (ok === false) return;
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-[#121728] border-t md:border border-white/15 p-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-4 animate-sheet-up shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-white">
            Profil Məlumatları
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSaveEdit} className="space-y-3">
          <div className="flex items-center gap-3">
            <label className="relative cursor-pointer group shrink-0">
              <img
                src={avatarUrl || ASSETS.vipAvatar}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border-2 border-amber-400/60"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center border-2 border-[#121728] shadow">
                {uploadingAvatar ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </label>
            <div className="text-xs text-slate-300 min-w-0 flex-1">
              <p className="font-bold text-white truncate">{profile.fullName}</p>
              <p className="text-slate-400 truncate">@{profile.username}</p>
              <label className="inline-block mt-1 text-[11px] font-bold text-amber-300 hover:underline cursor-pointer">
                {uploadingAvatar ? 'Yüklənir...' : 'Qalereyadan profil şəkli dəyiş'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {avatarError && (
            <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2">
              {avatarError}
            </p>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Ad Soyad
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0F1D] px-3.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              İstifadəçi adı
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0F1D] px-3.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Haqqımda (Bio)
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#0A0F1D] p-3 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={uploadingAvatar}
              className="flex-1 min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Yadda Saxla</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="min-h-[46px] px-4 rounded-xl border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Çıxış</span>
            </button>
          </div>

          {/* Google Play Mandatory Legal Documents */}
          <div className="pt-2 border-t border-white/10 space-y-2">
            <p className="text-[11px] font-bold text-slate-400">Hüquqi Siyasətlər (Google Play)</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setLegalTab('privacy');
                  setIsLegalOpen(true);
                }}
                className="min-h-[38px] px-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-cyan-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Məxfilik Siyasəti</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLegalTab('terms');
                  setIsLegalOpen(true);
                }}
                className="min-h-[38px] px-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-amber-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>İstifadə Şərtləri</span>
              </button>
            </div>
          </div>

          {/* Google Play Mandatory "Hesabımı Sil" Section */}
          <div className="pt-2 border-t border-rose-500/20">
            {confirmDeleteStep === 0 ? (
              <button
                type="button"
                onClick={() => setConfirmDeleteStep(1)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-rose-500/40 bg-rose-950/20 hover:bg-rose-900/30 text-rose-300 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4 text-rose-400" />
                <span>Hesabımı Həmişəlik Sil</span>
              </button>
            ) : (
              <div className="rounded-2xl border border-rose-500/50 bg-rose-950/50 p-3.5 space-y-3 shadow-lg">
                <div className="flex items-start gap-2 text-rose-200">
                  <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-extrabold text-white">Hesabınızı həmişəlik silmək istəyirsiniz?</p>
                    <p className="text-rose-200/90 leading-relaxed text-[11px]">
                      Bütün videolarınız, şərhləriniz, sikkələriniz və profiliniz sistemdən həmişəlik silinəcək və bərpa edilə bilməz.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isDeletingAccount}
                    onClick={async () => {
                      setIsDeletingAccount(true);
                      try {
                        if (onDeleteAccount) {
                          await onDeleteAccount();
                        }
                        onClose();
                      } finally {
                        setIsDeletingAccount(false);
                      }
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                  >
                    {isDeletingAccount ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isDeletingAccount ? 'Silinir...' : 'Bəli, Həmişəlik Sil'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isDeletingAccount}
                    onClick={() => setConfirmDeleteStep(0)}
                    className="min-h-[40px] px-3 rounded-xl border border-white/10 bg-white/10 hover:bg-white/15 text-slate-300 text-xs font-bold inline-flex items-center justify-center cursor-pointer"
                  >
                    Ləğv Et
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>

      <LegalPolicyModal
        isOpen={isLegalOpen}
        initialTab={legalTab}
        onClose={() => setIsLegalOpen(false)}
      />
    </div>
  );
};
