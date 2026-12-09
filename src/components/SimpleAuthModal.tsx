import React, { useState } from 'react';
import { LogIn, LogOut, Save, UserCheck, X } from 'lucide-react';
import { ASSETS } from '../data/seedData';
import type { UserProfile } from '../types/pultok';

interface SimpleAuthModalProps {
  isOpen: boolean;
  profile: UserProfile;
  onClose: () => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onLoginAccount: (payload: {
    fullName: string;
    username: string;
    email: string;
  }) => void;
  onSignOut: () => void;
}

export const SimpleAuthModal: React.FC<SimpleAuthModalProps> = ({
  isOpen,
  profile,
  onClose,
  onUpdateProfile,
  onLoginAccount,
  onSignOut,
}) => {
  const [mode, setMode] = useState<'edit' | 'login'>(
    profile.id === 'guest' ? 'login' : 'edit'
  );
  const [fullName, setFullName] = useState(profile.fullName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [email, setEmail] = useState(profile.email);
  const [password, setPassword] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setMode(profile.id === 'guest' ? 'login' : 'edit');
      setFullName(profile.fullName);
      setUsername(profile.username);
      setBio(profile.bio);
      setEmail(profile.email);
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      fullName: fullName.trim() || profile.fullName,
      username: username.trim().replace(/[^a-zA-Z0-9_]/g, '') || profile.username,
      bio: bio.trim(),
    });
    onClose();
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() && !username.trim()) return;
    const cleanUsername =
      username.trim().replace(/[^a-zA-Z0-9_]/g, '') ||
      email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') ||
      'istifadeci';
    onLoginAccount({
      fullName: fullName.trim() || cleanUsername,
      username: cleanUsername,
      email: email.trim() || `${cleanUsername}@pultok.az`,
    });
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
            {mode === 'edit' ? 'Profil Məlumatları' : 'Hesaba Daxil Ol / Qeydiyyat'}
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

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0A0F1D] border border-white/10">
          <button
            type="button"
            onClick={() => setMode('edit')}
            className={`min-h-[40px] rounded-lg text-xs font-bold cursor-pointer ${
              mode === 'edit' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
            }`}
          >
            Profili Redaktə Et
          </button>
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`min-h-[40px] rounded-lg text-xs font-bold cursor-pointer ${
              mode === 'login' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
            }`}
          >
            Başqa Hesaba Keç
          </button>
        </div>

        {mode === 'edit' ? (
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={profile.avatarUrl || ASSETS.vipAvatar}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-amber-400/50"
              />
              <div className="text-xs text-slate-300">
                <p className="font-bold text-white">{profile.fullName}</p>
                <p className="text-slate-400">@{profile.username}</p>
              </div>
            </div>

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
                className="flex-1 min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Yadda Saxla</span>
              </button>

              {profile.id !== 'guest' && (
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    onClose();
                  }}
                  className="min-h-[46px] px-4 rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Çıxış</span>
                </button>
              )}
            </div>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Ad Soyad
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Məs: Elvin Məmmədov"
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0F1D] px-3.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                E-poçt və ya İstifadəçi adı
              </label>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0F1D] px-3.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Şifrə
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0F1D] px-3.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {profile.id === 'guest' ? (
                <LogIn className="w-4 h-4" />
              ) : (
                <UserCheck className="w-4 h-4" />
              )}
              <span>Daxil Ol (+1000 Sikkə Bonusu)</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
