import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, FileText, Mail, Send, ShieldCheck, X } from 'lucide-react';
import type { LegalModalTopic } from '../types/pultok';

const OFFICIAL_CONTACT_EMAIL = 'izzetnovruzov898@gmail.com';

interface LegalModalProps {
  topic: LegalModalTopic | null;
  defaultSenderName?: string;
  onSelectTopic: (topic: LegalModalTopic) => void;
  onClose: () => void;
  onSubmitSupportMessage: (payload: {
    senderName: string;
    subject: string;
    message: string;
  }) => boolean | void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  topic,
  defaultSenderName = '',
  onSelectTopic,
  onClose,
  onSubmitSupportMessage,
}) => {
  const [senderName, setSenderName] = useState(defaultSenderName);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (topic === 'contact') {
      setSubmitted(false);
      if (!senderName && defaultSenderName) {
        setSenderName(defaultSenderName);
      }
    }
  }, [defaultSenderName, senderName, topic]);

  if (!topic) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !subject.trim() || !message.trim()) return;
    const allowed = onSubmitSupportMessage({
      senderName: senderName.trim(),
      subject: subject.trim(),
      message: message.trim(),
    });
    if (allowed !== false) {
      setSubject('');
      setMessage('');
      setSubmitted(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="PulTok Hüquqi Məlumat və Dəstək"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#131A2A] overflow-hidden shadow-2xl my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {topic === 'terms' && <FileText className="w-5 h-5 text-amber-400" />}
            {topic === 'privacy' && <ShieldCheck className="w-5 h-5 text-sky-400" />}
            {topic === 'contact' && <Mail className="w-5 h-5 text-emerald-400" />}
            <h2 className="font-display text-lg font-bold text-white">
              {topic === 'terms' && 'İstifadəçi Qaydaları'}
              {topic === 'privacy' && 'Məxfilik Siyasəti'}
              {topic === 'contact' && 'Bizimlə Əlaqə / Dəstək Formu'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
            aria-label="Bağla"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Topic Switcher */}
        <div className="px-4 sm:px-6 pt-4">
          <div className="flex items-center gap-1 bg-[#0B0F19] p-1 rounded-xl border border-white/10 overflow-x-auto no-scrollbar max-w-full">
            {(
              [
                { id: 'terms', label: 'İstifadəçi Qaydaları' },
                { id: 'privacy', label: 'Məxfilik Siyasəti' },
                { id: 'contact', label: 'Əlaqə' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTopic(tab.id)}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  topic === tab.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 text-sm text-slate-300 leading-relaxed max-h-[65vh] overflow-y-auto">
          {topic === 'terms' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                Son yenilənmə: Dekabr 2026 · PulTok v2.0 · 2026
              </p>

              <div className="rounded-xl border border-rose-400/25 bg-rose-500/5 p-4 space-y-2">
                <h3 className="font-display text-base font-semibold text-white">
                  1. Qadağan Olunmuş Fəaliyyətlər
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-300">
                  <li>
                    <strong className="text-white">Müəllif hüququ pozuntusu:</strong> Başqalarına
                    məxsus foto, video, musiqi və ya mətnləri icazəsiz paylaşmaq qəti qadağandır.
                  </li>
                  <li>
                    <strong className="text-white">Kənar linklər və reklam qadağası:</strong>{' '}
                    Zorakılıq, nifrət nitqi, qanunsuz fəaliyyət, reklam xarakterli sözlər və kənar
                    sayt linkləri (yalnız pultok.com istisna olmaqla) sistem tərəfindən avtomatik
                    silinir.
                  </li>
                  <li>
                    <strong className="text-white">Dürüst iştirak:</strong> Reytinq xalları
                    yalnız real fəaliyyət və icma qaydalarına uyğun paylaşımlar əsasında toplanır;
                    kənar reklam və spam məzmunlar avtomatik təmizlənir, istifadəçi hesabları
                    bağlanmır.
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold text-white">
                  2. Pulsuz Sosial Baza, Sikkə İqtisadiyyatı və Ödənişlər
                </h3>
                <p className="text-xs sm:text-sm text-slate-300">
                  PulTok-da qeydiyyat (+50 Sikkə hədiyyə), foto/video paylaşmaq, bəyənmək, şərh
                  yazmaq, canlı yayım açmaq/izləmək, adi mətn mesajları və Bilik Viktorinası 100%
                  pulsuzdur. İstifadəçilər əlavə olaraq M10, Binance Pay ID və ya USDT (TRC20/BEP20)
                  vasitəsilə PulTok Sikkəsi əldə edə, canlı hədiyyələr, 50 Sikkəlik özəl media,
                  sikkəli zənglər və 500 Sikkəlik (30 günlük) VIP üzvlükdən yararlana bilərlər.
                  Hədiyyə, zəng və özəl media gəlirlərindən qazanılan yaradıcı payı çıxarış balansına
                  köçürülür.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold text-white">
                  3. Şikayət və Moderasiya
                </h3>
                <p className="text-xs sm:text-sm text-slate-300">
                  Qaydaları pozan hər hansı paylaşım gördükdə paylaşımın küncündəki &quot;Şikayət
                  et&quot; düyməsindən istifadə edə bilərsiniz. Şikayətlər administrasiya
                  tərəfindən yoxlanılır və təsdiqlənən paylaşımlar silinir.
                </p>
              </div>
            </div>
          )}

          {topic === 'privacy' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                Son yenilənmə: Dekabr 2026 · PulTok v2.0 · 2026
              </p>

              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold text-white">
                  1. Toplanılan Məlumatlar
                </h3>
                <p className="text-xs sm:text-sm text-slate-300">
                  PulTok yalnız hesab girişi (Google OAuth / profil), paylaşımlar, baxış statistikası
                  və reytinq xallarının (PulTok Sikkəsi) hesablanması üçün zəruri olan məlumatları
                  emal edir.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold text-white">
                  2. Məlumatların Qorunması və Paylaşılmaması
                </h3>
                <p className="text-xs sm:text-sm text-slate-300">
                  Şəxsi məlumatlarınız üçüncü tərəflərə satılmır və icazəsiz məqsədlərlə ötürülmür.
                  Ödəniş təsdiqləri yalnız istifadəçinin təqdim etdiyi Transaction ID / qəbz kodu
                  əsasında yoxlanılır və bank kartı məlumatları saytda saxlanılmır.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold text-white">
                  3. İstifadəçi Hüquqları
                </h3>
                <p className="text-xs sm:text-sm text-slate-300">
                  Hesab məlumatlarınızın silinməsi və ya məxfiliklə bağlı suallar üçün saytdaxili{' '}
                  <button
                    type="button"
                    onClick={() => onSelectTopic('contact')}
                    className="text-amber-400 hover:text-amber-300 font-semibold underline cursor-pointer"
                  >
                    Bizimlə Əlaqə / Dəstək Formu
                  </button>{' '}
                  vasitəsilə müraciət edə bilərsiniz.
                </p>
              </div>
            </div>
          )}

          {topic === 'contact' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    Rəsmi Baş Admin &amp; Dəstək E-poçtu
                  </p>
                  <a
                    href={`mailto:${OFFICIAL_CONTACT_EMAIL}`}
                    className="text-sm sm:text-base font-bold text-white hover:text-amber-300 transition-colors break-all"
                  >
                    {OFFICIAL_CONTACT_EMAIL}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(OFFICIAL_CONTACT_EMAIL).catch(() => {});
                    setCopiedEmail(true);
                    window.setTimeout(() => setCopiedEmail(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-emerald-400/35 text-xs font-semibold text-emerald-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Kopyalandı</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Kopyala</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs sm:text-sm text-slate-300">
                Müəllif hüquqları ilə bağlı müraciətlər, texniki dəstək, təkliflər və şikayətlər
                üçün birbaşa{' '}
                <a
                  href={`mailto:${OFFICIAL_CONTACT_EMAIL}`}
                  className="text-amber-400 hover:text-amber-300 font-semibold underline"
                >
                  {OFFICIAL_CONTACT_EMAIL}
                </a>{' '}
                ünvanına yaza və ya aşağıdakı saytdaxili dəstək formunu doldura bilərsiniz.
              </p>

              {submitted ? (
                <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-5 text-center space-y-3">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <h3 className="font-display text-base font-bold text-white">
                    Müraciətiniz Göndərildi
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300">
                    Mesajınız PulTok dəstək komandasına uğurla çatdırıldı. Ən qısa zamanda
                    baxılacaq.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-4 py-2 rounded-xl border border-white/15 bg-[#0B0F19] text-xs font-semibold text-white hover:border-amber-400/50 cursor-pointer"
                  >
                    Yeni Mesaj Yaz
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Ad</label>
                      <input
                        type="text"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        required
                        placeholder="Adınız və soyadınız"
                        className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Mövzu
                      </label>
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        required
                        placeholder="Məs: Texniki dəstək / Təklif / Şikayət"
                        className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Mesaj</label>
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                      placeholder="Müraciətinizi ətraflı yazın..."
                      className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-semibold hover:bg-amber-300 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Dəstək Mesajını Göndər</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 text-white text-xs font-semibold hover:bg-white/15 cursor-pointer"
          >
            Bağla
          </button>
        </div>
      </div>
    </div>
  );
};
