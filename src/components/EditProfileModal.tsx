import React, { useEffect, useState } from 'react';
import { Calendar, Camera, Upload, X } from 'lucide-react';
import type { UserProfile } from '../types/pultok';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSave: (updated: Partial<UserProfile>) => boolean | void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  onSave,
}) => {
  const [fullName, setFullName] = useState(profile.fullName);
  const [username, setUsername] = useState(profile.username);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [birthDate, setBirthDate] = useState(profile.birthDate || '');
  const [bio, setBio] = useState(profile.bio);
  const [city, setCity] = useState(profile.city);
  const [instagram, setInstagram] = useState(profile.socialLinks.instagram);
  const [tiktok, setTiktok] = useState(profile.socialLinks.tiktok);
  const [youtube, setYoutube] = useState(profile.socialLinks.youtube);
  const [avatarError, setAvatarError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setFullName(profile.fullName);
    setUsername(profile.username);
    setAvatarUrl(profile.avatarUrl);
    setBirthDate(profile.birthDate || '');
    setBio(profile.bio);
    setCity(profile.city);
    setInstagram(profile.socialLinks.instagram);
    setTiktok(profile.socialLinks.tiktok);
    setYoutube(profile.socialLinks.youtube);
    setAvatarError('');
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAvatarError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarError('Yalnız şəkil faylı (JPG, PNG, WEBP) seçin.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError('Profil şəkli 2MB-dan kiçik olmalıdır.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = username.trim().replace(/^@+/, '') || profile.username;
    const saved = onSave({
      fullName: fullName.trim() || profile.fullName,
      username: cleanUsername,
      avatarUrl: avatarUrl.trim() || profile.avatarUrl,
      birthDate: birthDate.trim() || undefined,
      bio: bio.trim(),
      city: city.trim() || 'Bakı, Azərbaycan',
      socialLinks: {
        instagram: instagram.trim(),
        tiktok: tiktok.trim(),
        youtube: youtube.trim(),
      },
    });
    if (saved !== false) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#131A2A] p-5 sm:p-6 shadow-2xl my-auto max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <h2 id="edit-profile-title" className="font-display text-xl font-bold text-white">
            Profili Düzəlt
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            aria-label="Bağla"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Avatar Photo Upload & URL */}
          <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-amber-400/60 bg-[#131A2A] shrink-0">
                <img
                  src={avatarUrl || profile.avatarUrl}
                  alt={fullName || profile.fullName}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center border border-[#0B0F19]">
                  <Camera className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs font-semibold text-white">Profil Şəkli</p>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400/15 border border-amber-400/35 text-amber-300 hover:bg-amber-400/25 text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Cihazdan Şəkil Seç</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <input
              type="url"
              value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
              onChange={(e) => {
                setAvatarError('');
                setAvatarUrl(e.target.value);
              }}
              placeholder="Və ya şəkil linki yapışdırın (https://...)"
              className="w-full rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
            />
            {avatarError && (
              <p className="text-xs text-rose-400 font-medium">{avatarError}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Ad və Soyad
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                placeholder="Məs: Tural Əliyev"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                İstifadəçi adı
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                placeholder="tural_baku"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Doğum Tarixi
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0B0F19] pl-9 pr-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Şəhər və Ölkə
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                placeholder="Bakı, Azərbaycan"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Haqqında (Bio)
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={220}
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none resize-none"
              placeholder="Özünüz haqqında qısa məlumat yazın..."
            />
          </div>

          <div className="pt-2 border-t border-white/10 space-y-3">
            <p className="text-xs font-semibold text-slate-300">Sosial Şəbəkə Linkləri</p>
            <input
              type="url"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="Instagram URL (https://instagram.com/...)"
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
            <input
              type="url"
              value={tiktok}
              onChange={(e) => setTiktok(e.target.value)}
              placeholder="TikTok URL (https://tiktok.com/@...)"
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
            <input
              type="url"
              value={youtube}
              onChange={(e) => setYoutube(e.target.value)}
              placeholder="YouTube URL (https://youtube.com/@...)"
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-white/10 text-sm font-medium text-slate-300 hover:bg-white/5 transition-colors cursor-pointer"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-semibold hover:bg-amber-300 transition-colors cursor-pointer"
            >
              Yadda Saxla
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
