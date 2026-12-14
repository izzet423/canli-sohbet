import React, { useState } from 'react';
import { Flag, ShieldAlert, X } from 'lucide-react';

interface ReportUserModalProps {
  isOpen: boolean;
  targetUserId: string;
  targetUserName: string;
  targetUsername?: string;
  onClose: () => void;
  onSubmitReport: (payload: {
    reportedUserId: string;
    reportedUserName: string;
    reportedUserUsername?: string;
    reason: string;
    details?: string;
  }) => void;
}

const REPORT_REASONS: Array<{
  value: 'Spam' | 'Təhqir' | 'Saxta profil' | 'Digər';
  label: string;
  desc: string;
}> = [
  {
    value: 'Spam',
    label: 'Spam',
    desc: 'Reklam, təkrarlanan mesajlar və ya aldadıcı linklər',
  },
  {
    value: 'Təhqir',
    label: 'Təhqir',
    desc: 'Söyüş, təhdid, narahatçılıq və ya hörmətsiz davranış',
  },
  {
    value: 'Saxta profil',
    label: 'Saxta profil',
    desc: 'Başqa şəxsin adı/şəkli ilə yaradılmış saxta hesab',
  },
  {
    value: 'Digər',
    label: 'Digər',
    desc: 'Platforma qaydalarına zidd digər səbəblər',
  },
];

export const ReportUserModal: React.FC<ReportUserModalProps> = ({
  isOpen,
  targetUserId,
  targetUserName,
  targetUsername,
  onClose,
  onSubmitReport,
}) => {
  const [selectedReason, setSelectedReason] = useState<
    'Spam' | 'Təhqir' | 'Saxta profil' | 'Digər'
  >('Spam');
  const [details, setDetails] = useState('');

  if (!isOpen || !targetUserId) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitReport({
      reportedUserId: targetUserId,
      reportedUserName: targetUserName,
      reportedUserUsername: targetUsername,
      reason: selectedReason,
      details: details.trim() || undefined,
    });
    setDetails('');
    setSelectedReason('Spam');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[135] bg-black/80 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="İstifadəçidən şikayət et"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-[#121728] border-t md:border border-rose-500/35 p-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-4 shadow-2xl animate-sheet-up"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-extrabold text-white truncate">
                Şikayət et (Spam)
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Hədəf: {targetUserName}
                {targetUsername ? ` (@${targetUsername})` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="w-9 h-9 rounded-xl bg-white/8 hover:bg-white/15 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-300">Səbəbi seçin:</p>
          <div className="grid grid-cols-1 gap-2">
            {REPORT_REASONS.map((item) => {
              const active = selectedReason === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setSelectedReason(item.value)}
                  className={`w-full rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-rose-400 bg-rose-500/20 text-white shadow'
                      : 'border-white/10 bg-[#0B0F19] text-slate-200 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold">
                      {item.label}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        active ? 'border-rose-400 bg-rose-400' : 'border-slate-500'
                      }`}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
            Əlavə qeyd (istəyə bağlı)
          </label>
          <textarea
            rows={2}
            maxLength={280}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Məsələn: Ardıcıl spam mesajları göndərir..."
            className="w-full rounded-xl bg-[#0B0F19] border border-white/15 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-xl bg-white/8 hover:bg-white/15 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Ləğv et
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-rose-500 to-red-500 hover:brightness-110 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-rose-500/25"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Şikayəti Göndər</span>
          </button>
        </div>
      </form>
    </div>
  );
};
