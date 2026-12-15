import React, { useState } from 'react';
import { FileText, Shield, X, AlertTriangle, CheckCircle2, Lock, Camera, Mic, Clock } from 'lucide-react';

export type LegalTab = 'privacy' | 'terms';

interface LegalPolicyModalProps {
  isOpen: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
}

export const LegalPolicyModal: React.FC<LegalPolicyModalProps> = ({
  isOpen,
  initialTab = 'privacy',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-3xl border border-white/15 bg-[#101626] overflow-hidden shadow-2xl flex flex-col max-h-[90dvh]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#0A0E1A] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
              {activeTab === 'privacy' ? (
                <Shield className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2
                id="legal-modal-title"
                className="font-display text-base sm:text-lg font-black text-white"
              >
                {activeTab === 'privacy'
                  ? 'Məxfilik Siyasəti (Privacy Policy)'
                  : 'İstifadə Şərtləri və Qaydalar (18+)'}
              </h2>
              <p className="text-[11px] text-slate-400">
                Google Play Market və Beynəlxalq Təhlükəsizlik Standartları
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-5 pt-3 pb-2 border-b border-white/10 bg-[#0D1322] flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`flex-1 min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'privacy'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                : 'bg-white/6 text-slate-300 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Məxfilik Siyasəti</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`flex-1 min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'terms'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                : 'bg-white/6 text-slate-300 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>İstifadə Şərtləri (18+)</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs sm:text-sm text-slate-200 leading-relaxed">
          {activeTab === 'privacy' ? (
            <div className="space-y-4">
              <section className="rounded-2xl border border-white/10 bg-[#090D18] p-4 space-y-2">
                <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-400" />
                  1. Məlumatların Qorunması və Toplanması
                </h3>
                <p className="text-slate-300 text-xs">
                  PulTok tətbiqi istifadəçilərin şəxsi məlumatlarının təhlükəsizliyinə tam zəmanət verir.
                  Biz yalnız qeydiyyat üçün tələb olunan minimal məlumatları (ad, istifadəçi adı, e-poçt və profil şəkli) saxlayırıq.
                  Heç bir bank kartı şifrəsi və ya CVV kodu tətbiqimizdə yadda saxlanılmır və ya ötürülmür.
                </p>
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#090D18] p-4 space-y-2">
                <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                  <Mic className="w-4 h-4 text-cyan-400" />
                  2. Mikrofon və Kamera İcazələri
                </h3>
                <p className="text-slate-300 text-xs">
                  • <strong>Mikrofon İcazəsi:</strong> Yalnız istifadəçi səsli otağa qoşulduqda, səsli zəng etdikdə və ya çata səsli mesaj yazdıqda aktivləşdirilir. Arxa planda heç vaxt gizli səs qeydiyyatı aparılmır.<br />
                  • <strong>Kamera İcazəsi:</strong> Yalnız canlı yayım açıldıqda və ya video zəng zamanı istifadəçinin birbaşa razılığı ilə aktivləşir.
                </p>
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#090D18] p-4 space-y-2">
                <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-pink-400" />
                  3. Media Yükləmələri və Cloudflare R2 Yaddaşı
                </h3>
                <p className="text-slate-300 text-xs">
                  Paylaşılan foto və videolar şifrələnmiş təhlükəsiz Cloudflare R2 və Supabase Storage bulud yaddaşında saxlanılır.
                  İstifadəçi öz paylaşımlarını sildikdə media faylı sistemdən birdəfəlik silinir.
                </p>
              </section>

              <section className="rounded-2xl border border-emerald-400/30 bg-emerald-950/20 p-4 space-y-2">
                <h3 className="text-sm font-black text-emerald-300 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  4. 7 Günlük Avtomatik Mesaj Təmizliyi (Məxfilik Zəmanəti)
                </h3>
                <p className="text-emerald-100/90 text-xs">
                  İstifadəçi məxfiliyini ən yüksək səviyyədə qorumaq məqsədilə fərdi söhbətlərdəki (çat) bütün mesajlar, səslər və videolar <strong>7 gün sonra avtomatik olaraq bazadan tamamilə silinir</strong> və bərpa edilə bilməz.
                </p>
              </section>

              <section className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-4 space-y-2">
                <h3 className="text-sm font-black text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  5. Hesabın və Məlumatların Silinməsi Hüququ (Delete Account)
                </h3>
                <p className="text-rose-100/90 text-xs">
                  Google Play Market tələblərinə uyğun olaraq, hər bir istifadəçi Profil -&gt; Ayarlar bölməsindən <strong>"Hesabımı Həmişəlik Sil"</strong> düyməsinə toxunaraq hesabını, bütün şəxsi məlumatlarını və paylaşımlarını dərhal və geri qaytarılmaz şəkildə silmək hüququna malikdir.
                </p>
              </section>
            </div>
          ) : (
            <div className="space-y-4">
              <section className="rounded-2xl border border-amber-400/30 bg-amber-950/20 p-4 space-y-2">
                <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-400" />
                  1. Yaş Tələbi (18+)
                </h3>
                <p className="text-amber-100/90 text-xs">
                  PulTok tətbiqindən istifadə etmək, canlı yayımlarda və səsli otaqlarda iştirak etmək, həmçinin virtual sikkə əməliyyatları aparmaq üçün istifadəçinin <strong>ən azı 18 yaşı</strong> tamam olmalıdır. 18 yaşdan kiçik şəxslərin tətbiqdən istifadəsi qadağandır.
                </p>
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#090D18] p-4 space-y-2">
                <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  2. Sıfır Dözümlülük (Zero Tolerance Policy)
                </h3>
                <p className="text-slate-300 text-xs">
                  Tətbiqdə aşağıdakı fəaliyyətlər qəti şəkildə qadağandır və aşkar edildikdə hesab xəbərdarlıq edilmədən dərhal bloklanır:
                </p>
                <ul className="list-disc pl-5 text-xs text-slate-300 space-y-1">
                  <li>18+ erotik, intim və ya zorakılıq ehtiva edən video/foto paylaşımları;</li>
                  <li>Təhqir, nifrət nitqi, şantaj və ya digər istifadəçiləri təhdid etmək;</li>
                  <li>Fırıldaqçılıq, yalançı ödəniş qəbzləri təqdim etmək və ya saxta hesablar açmaq;</li>
                  <li>Müəllif hüquqlarını qəsdən pozan materialların yayılması.</li>
                </ul>
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#090D18] p-4 space-y-2">
                <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cyan-400" />
                  3. Virtual Sikkələr və Çıxarış Qaydaları
                </h3>
                <p className="text-slate-300 text-xs">
                  • <strong>Qızıl Sikkələr:</strong> Yayımçılara və dostlara canlı hədiyyələr göndərmək üçün nəzərdə tutulub.<br />
                  • <strong>Gümüş Sikkələr:</strong> Gündəlik bonuslar və tapşırıqlardan qazanılır, müəyyən edilmiş qaydalara əsasən çıxarış tələb edilə bilər (100 Gümüş = 1 AZN, minimum 1000 Gümüş).<br />
                  • Bütün çıxarış sorğuları sistem administratoru tərəfindən yoxlanılır və təsdiqlənir.
                </p>
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#090D18] p-4 space-y-2">
                <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  4. Şikayət və Bloklama Sistemi
                </h3>
                <p className="text-slate-300 text-xs">
                  Hər bir istifadəçi uyğunsuz məzmunu və ya istifadəçini birbaşa "Şikayət et" düyməsi ilə moderatorlara bildirə və həmin şəxsi dərhal bloklaya bilər. Şikayətlər 24 saat ərzində nəzərdən keçirilir.
                </p>
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-[#0A0E1A] flex items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-400">
            Son yenilənmə: Dekabr 2026 · PulTok Rəsmi
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer transition shadow"
          >
            Anladım
          </button>
        </div>
      </div>
    </div>
  );
};
