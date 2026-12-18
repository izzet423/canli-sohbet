import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  CreditCard,
  ExternalLink,
  ImagePlus,
  Loader2,
  MessageCircle,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  COIN_PACKAGES,
  COINS_PER_AZN,
  DEFAULT_ADMIN_CARD_NUMBER,
  MIN_WITHDRAWAL_COINS,
} from '../data/mockData';
import {
  syncRequestSilverWithdrawRpc,
  uploadImageToPultokServer,
} from '../lib/supabaseSync';
import type {
  CoinPackage,
  PaymentChannel,
  PaymentMethod,
  PaymentReceiptRequest,
  PaymentRegion,
  PaymentSettingsConfig,
  UserProfile,
  WithdrawalRequest,
} from '../types/pultok';

interface WalletModalProps {
  isOpen: boolean;
  initialTab?: 'buy' | 'withdraw';
  onClose: () => void;
  profile: UserProfile;
  paymentSettings: PaymentSettingsConfig;
  coinPackages?: CoinPackage[];
  paymentRequests: PaymentReceiptRequest[];
  withdrawalRequests: WithdrawalRequest[];
  onSubmitPaymentReceipt: (payload: {
    packageItem: CoinPackage;
    method: PaymentMethod;
    paymentChannel: PaymentChannel;
    region: PaymentRegion;
    transactionId: string;
    receiptUrl?: string;
    senderNote?: string;
  }) => { ok: boolean; error?: string };
  onSubmitWithdrawal: (payload: {
    amountCoins: number;
    method: PaymentMethod;
    destination: string;
  }) => { ok: boolean; error?: string };
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const WalletModal: React.FC<WalletModalProps> = ({
  isOpen,
  initialTab = 'buy',
  onClose,
  profile,
  paymentSettings,
  coinPackages,
  paymentRequests,
  withdrawalRequests,
  onSubmitPaymentReceipt,
  onSubmitWithdrawal,
  onNotify,
}) => {
  const safePaymentRequests = Array.isArray(paymentRequests) ? paymentRequests : [];
  const safeWithdrawalRequests = Array.isArray(withdrawalRequests)
    ? withdrawalRequests
    : [];
  const activePackages =
    Array.isArray(coinPackages) && coinPackages.length > 0
      ? coinPackages
      : COIN_PACKAGES;
  const [activeTab, setActiveTab] = useState<'buy' | 'withdraw'>(initialTab);
  const [buyMethod, setBuyMethod] = useState<'card_to_card' | 'm10' | 'global'>('card_to_card');
  const [rewardedBusy, setRewardedBusy] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    (activePackages[1] || activePackages[0]).id
  );
  const [senderProofInput, setSenderProofInput] = useState('');
  const [senderFullName, setSenderFullName] = useState('');
  const [senderNote, setSenderNote] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const receiptFileInputRef = useRef<HTMLInputElement | null>(null);
  const [buyError, setBuyError] = useState('');
  const [buySuccessMsg, setBuySuccessMsg] = useState('');
  const [copiedField, setCopiedField] = useState<'card' | 'm10' | null>(null);

  const withdrawableCoins = profile.withdrawableCoins ?? 0;
  const withdrawableAznNum =
    profile.withdrawableAzn !== undefined
      ? profile.withdrawableAzn
      : withdrawableCoins / COINS_PER_AZN;
  const withdrawableAzn = withdrawableAznNum.toFixed(2);
  const [withdrawMethod, setWithdrawMethod] = useState<PaymentMethod>('m10');
  const [withdrawMode, setWithdrawMode] = useState<'silver' | 'creator'>('silver');
  const [silverAmountInput, setSilverAmountInput] = useState<string>('1000');
  const [withdrawAznInput, setWithdrawAznInput] = useState<string>('5');
  const [withdrawDestination, setWithdrawDestination] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [withdrawSuccessMsg, setWithdrawSuccessMsg] = useState('');
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setBuyError('');
      setBuySuccessMsg('');
      setWithdrawError('');
      setWithdrawSuccessMsg('');
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const selectedPackage =
    activePackages.find((p) => p.id === selectedPackageId) || activePackages[0];
  const myPaymentRequests = safePaymentRequests.filter(
    (r) => r.userId === profile.id
  );
  const myWithdrawals = safeWithdrawalRequests.filter(
    (w) => w.userId === profile.id
  );
  const pendingWithdrawCoins = myWithdrawals
    .filter((w) => w.status === 'Gözləmədə')
    .reduce((sum, w) => sum + (w.amountCoins || 0), 0);
  const availableWithdrawableCoins = Math.max(
    0,
    withdrawableCoins - pendingWithdrawCoins
  );
  const availableWithdrawableAzn = (
    availableWithdrawableCoins / COINS_PER_AZN
  ).toFixed(2);
  const parsedWithdrawAzn = Math.max(0, Number(withdrawAznInput) || 0);
  const parsedWithdrawCoins = Math.round(parsedWithdrawAzn * COINS_PER_AZN);

  const adminCardNumber =
    paymentSettings.cardNumber?.trim() || DEFAULT_ADMIN_CARD_NUMBER;
  const adminCardHolder =
    paymentSettings.cardHolderName?.trim() || 'PulTok Rəsmi Kart';
  const m10Number = paymentSettings.m10Number?.trim() || '+994773771896';

  const handleCopyText = async (
    value: string,
    field: 'card' | 'm10',
    label: string
  ) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      onNotify(`${label} kopyalandı: ${value}`, 'success');
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      onNotify(`${label}: ${value}`, 'success');
    }
  };

  const handleSenderProofChange = (raw: string) => {
    setBuyError('');
    setBuySuccessMsg('');
    if (buyMethod === 'card_to_card') {
      const onlyDigitsAndSpaces = /^[\d\s]+$/.test(raw);
      if (onlyDigitsAndSpaces) {
        const digits = raw.replace(/\D/g, '').slice(0, 16);
        const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
        setSenderProofInput(formatted);
        return;
      }
    }
    setSenderProofInput(raw);
  };

  const handleReceiptFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setBuyError('Zəhmət olmasa yalnız şəkil faylı (PNG/JPG) seçin.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setBuyError('Çek şəkli maksimum 5 MB ola bilər.');
      return;
    }
    setBuyError('');
    setIsUploadingReceipt(true);
    try {
      const uploaded = await uploadImageToPultokServer(file);
      if (!uploaded || uploaded.startsWith('blob:')) {
        throw new Error('Çek şəkli yüklənə bilmədi.');
      }
      setReceiptUrl(uploaded);
      onNotify('Ödəniş çeki yükləndi! İndi təsdiqə göndərə bilərsiniz.', 'success');
    } catch (err) {
      setBuyError(
        err instanceof Error ? err.message : 'Çek şəkli yüklənərkən xəta baş verdi.'
      );
    } finally {
      setIsUploadingReceipt(false);
    }
  };

  const hasValidReceiptImage =
    Boolean(receiptUrl.trim()) && !receiptUrl.trim().startsWith('blob:');
  const hasValidProofCode = senderProofInput.trim().length >= 5;
  const hasValidFullName = senderFullName.trim().length >= 3;
  const isPaymentFormValid =
    hasValidReceiptImage &&
    hasValidProofCode &&
    hasValidFullName &&
    !isUploadingReceipt;

  const handleConfirmPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBuyError('');
    setBuySuccessMsg('');

    const rawProof = senderProofInput.trim();
    const rawFullName = senderFullName.trim();

    if (!hasValidReceiptImage) {
      setBuyError('Ödəniş çekinin şəkli (skreynşot) mütləq yüklənməlidir.');
      return;
    }

    if (rawProof.length < 5) {
      setBuyError(
        'Qəbz kodu və ya əməliyyat nömrəsi minimum 5 simvol olmalıdır.'
      );
      return;
    }

    if (rawFullName.length < 3) {
      setBuyError('Ad və Soyad minimum 3 simvol olmalıdır.');
      return;
    }

    if (isUploadingReceipt) {
      setBuyError('Çek şəkli hələ yüklənir, zəhmət olmasa gözləyin.');
      return;
    }

    const activeMethod: PaymentMethod =
      buyMethod === 'm10'
        ? 'm10'
        : buyMethod === 'global'
        ? 'binance'
        : 'bank_card';
    const activeChannel: PaymentChannel =
      buyMethod === 'm10'
        ? 'm10'
        : buyMethod === 'global'
        ? 'usdt_crypto'
        : 'card_to_card';

    const combinedNote = [rawFullName, senderNote.trim()]
      .filter(Boolean)
      .join(' · ');

    const res = onSubmitPaymentReceipt({
      packageItem: selectedPackage,
      method: activeMethod,
      paymentChannel: activeChannel,
      region: buyMethod === 'global' ? 'global' : 'az',
      transactionId: rawProof,
      receiptUrl: receiptUrl.trim(),
      senderNote: combinedNote,
    });

    if (!res.ok) {
      setBuyError(res.error || 'Sorğu göndərilə bilmədi.');
      return;
    }

    setSenderProofInput('');
    setSenderFullName('');
    setSenderNote('');
    setReceiptUrl('');
    setBuySuccessMsg(
      `Təsdiq sorğunuz Admin Panelinə göndərildi (+${selectedPackage.coins} Qızıl Sikkə · ${selectedPackage.aznPrice} AZN). Yoxlanıldıqdan dərhal sonra balansınıza yüklənəcək.`
    );
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError('');
    setWithdrawSuccessMsg('');

    if (withdrawMode === 'silver') {
      const silverAmount = Math.floor(Number(silverAmountInput) || 0);
      if (silverAmount < 1000) {
        setWithdrawError('Minimum çıxarış məbləği 1000 Gümüş Sikkədir (10.00 AZN).');
        return;
      }
      const mySilver = profile.silverCoins ?? 0;
      if (silverAmount > mySilver) {
        setWithdrawError(
          `Gümüş sikkə balansınız kifayət deyil. Balans: ${mySilver} Gümüş.`
        );
        return;
      }
      if (!withdrawDestination.trim()) {
        setWithdrawError(
          withdrawMethod === 'm10'
            ? 'Ödəniş alacağınız m10 mobil nömrəsini daxil edin.'
            : '16 rəqəmli bank kartı nömrənizi daxil edin.'
        );
        return;
      }

      setIsSubmittingWithdraw(true);
      try {
        const res = await syncRequestSilverWithdrawRpc({
          p_silver_amount: silverAmount,
          p_payment_method: withdrawMethod === 'm10' ? 'm10' : 'bank_card',
          p_account_details: withdrawDestination.trim(),
          user: profile,
        });

        if (!res.ok) {
          setWithdrawError(res.message);
          return;
        }

        setWithdrawSuccessMsg(res.message);
        setWithdrawDestination('');
        setSilverAmountInput('1000');
        onNotify(res.message, 'success');
      } catch (err) {
        setWithdrawError(
          err instanceof Error ? err.message : 'Çıxarış sorğusu göndərilə bilmədi.'
        );
      } finally {
        setIsSubmittingWithdraw(false);
      }
      return;
    }

    const aznNum = Number(withdrawAznInput);
    if (!Number.isFinite(aznNum) || aznNum < 5) {
      setWithdrawError(
        `Minimum çıxarış məbləği 5.00 AZN-dir (${MIN_WITHDRAWAL_COINS} qazanılmış sikkə).`
      );
      return;
    }

    const coinsNum = Math.round(aznNum * COINS_PER_AZN);
    if (coinsNum > availableWithdrawableCoins) {
      setWithdrawError(
        `Çıxarıla bilən balansınız kifayət deyil (${availableWithdrawableAzn} AZN · ${availableWithdrawableCoins} sikkə).`
      );
      return;
    }

    if (!withdrawDestination.trim()) {
      setWithdrawError(
        withdrawMethod === 'bank_card'
          ? '16 rəqəmli bank kartı nömrənizi daxil edin.'
          : withdrawMethod === 'm10'
          ? 'M10 mobil nömrənizi daxil edin.'
          : 'Binance USD / USDT cüzdan ünvanınızı daxil edin.'
      );
      return;
    }

    const res = onSubmitWithdrawal({
      amountCoins: coinsNum,
      method: withdrawMethod,
      destination: withdrawDestination.trim(),
    });

    if (!res.ok) {
      setWithdrawError(res.error || 'Çıxarış sorğusu göndərilə bilmədi.');
      return;
    }

    setWithdrawDestination('');
    setWithdrawAznInput('5');
    setWithdrawSuccessMsg('Çıxarış sorğunuz qeydə alındı! Admin təsdiqindən sonra ödəniləcək.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Sikkə Mağazası və Balans Mərkəzi"
    >
      <div className="w-full max-w-2xl rounded-3xl border border-white/15 bg-[#111728] overflow-hidden shadow-2xl my-2 max-h-[94dvh] flex flex-col">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/10 bg-[#0A0F1D] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-400 shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                PulTok Sikkə Mağazası &amp; Çıxarış
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Təhlükəsiz köçürmə · Kartdan-Karta və m10 (CVV tələb olunmur)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-white hover:bg-white/10 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Balance Strip + Mode Switch */}
        <div className="px-4 sm:px-5 pt-3.5 pb-3 border-b border-white/10 bg-[#0D1323] space-y-3 shrink-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <div className="rounded-xl border border-amber-400/25 bg-[#090E1A] p-3">
              <p className="text-[11px] text-amber-200/90">🪙 Qızıl Sikkə</p>
              <p className="font-mono-num text-sm sm:text-base font-bold text-amber-400 flex items-center gap-1.5 mt-0.5">
                <Coins className="w-4 h-4 shrink-0" />
                <span>{profile.coins}</span>
              </p>
            </div>
            <div className="rounded-xl border border-cyan-300/25 bg-[#090E1A] p-3">
              <p className="text-[11px] text-cyan-200/90">🥈 Gümüş Sikkə</p>
              <p className="font-mono-num text-sm sm:text-base font-bold text-cyan-300 flex items-center gap-1.5 mt-0.5">
                <Coins className="w-4 h-4 shrink-0" />
                <span>{profile.silverCoins ?? 0}</span>
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl border border-emerald-400/25 bg-[#090E1A] p-3">
              <p className="text-[11px] text-slate-400">Qazanc (Çıxarıla bilən)</p>
              <p className="font-mono-num text-sm sm:text-base font-bold text-emerald-400 mt-0.5 flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>{withdrawableCoins}</span>
                <span className="text-xs sm:text-sm font-bold text-emerald-300 whitespace-nowrap">
                  ({withdrawableAzn} AZN)
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#090E1A] border border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('buy')}
              className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'buy'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Sikkə Al</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('withdraw')}
              className={`min-h-[44px] py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'withdraw'
                  ? 'bg-emerald-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ArrowDownToLine className="w-4 h-4" />
              <span>Pul Çıxar (Min 5 AZN)</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {activeTab === 'buy' ? (
            <>
              {/* 1. Coin Packages */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-white">
                    1. Sikkə Paketini Seçin
                  </h3>
                  <span className="text-[11px] text-emerald-300 font-semibold inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>100% Təhlükəsiz</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {activePackages.map((pkg) => {
                    const active = pkg.id === selectedPackage.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedPackageId(pkg.id)}
                        className={`relative min-h-[76px] rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-amber-400/15 shadow-lg shadow-amber-500/10'
                            : 'border-white/10 bg-[#0A0F1D] hover:border-white/25'
                        }`}
                      >
                        {pkg.popular && (
                          <span className="absolute -top-2 right-2 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-extrabold">
                            POPULYAR
                          </span>
                        )}
                        <p className="font-mono-num text-sm sm:text-base font-extrabold text-white">
                          {pkg.coins} Qızıl
                        </p>
                        <p className="font-mono-num text-xs sm:text-sm font-bold text-emerald-300 mt-1">
                          {pkg.aznPrice}.00 AZN
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Direct Admin Top-up (WhatsApp & Telegram) */}
                <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-r from-amber-950/40 via-[#131B2E] to-emerald-950/40 p-3.5 sm:p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                      <ExternalLink className="w-4 h-4 text-amber-400" />
                      <span>Sürətli Admin Əlaqəsi ilə Alış (WhatsApp / Telegram)</span>
                    </p>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-bold">
                      Seçilən: {selectedPackage.coins} Qızıl ({selectedPackage.aznPrice} AZN)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Sikkələri birbaşa rəsmi adminlə yazışaraq saniyələr içində balansınıza yükləyin. İstifadəçi ID-niz avtomatik mesaja əlavə olunacaq: <strong className="text-amber-300 font-mono-num">{profile.id.slice(0, 14)}...</strong>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <a
                      href={`https://wa.me/${(paymentSettings.whatsappNumber || '994773771896').replace(/\D/g, '')}?text=${encodeURIComponent(
                        `Salam PulTok Admin! Mən ${selectedPackage.coins} Qızıl Sikkə (${selectedPackage.aznPrice} AZN) paketi almaq istəyirəm.\nİstifadəçi ID: ${profile.id}\nİstifadəçi Adı: @${profile.username || 'user'}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-2 shadow-md transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp ilə Sürətli Al ({selectedPackage.aznPrice} AZN)</span>
                    </a>
                    <a
                      href={`https://t.me/${(paymentSettings.telegramUsername || 'PulTok_Admin').replace(/^@/, '')}?text=${encodeURIComponent(
                        `Salam PulTok Admin! Mən ${selectedPackage.coins} Qızıl Sikkə (${selectedPackage.aznPrice} AZN) paketi almaq istəyirəm. İstifadəçi ID: ${profile.id}, İstifadəçi Adı: @${profile.username || 'user'}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-md transition-colors"
                    >
                      <Send className="w-4 h-4" />
                      <span>Telegram Admin (@{(paymentSettings.telegramUsername || 'PulTok_Admin').replace(/^@/, '')})</span>
                    </a>
                  </div>
                  <div className="pt-1 flex items-center justify-between gap-2 text-[11px] text-slate-300">
                    <span>Rəsmi elanlar və yeniliklər üçün kanalımız:</span>
                    <a
                      href={`https://t.me/${(paymentSettings.telegramChannel || 'pultok_official').replace(/^@/, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-300 hover:text-sky-200 font-bold inline-flex items-center gap-1 underline"
                    >
                      <span>@{(paymentSettings.telegramChannel || 'pultok_official').replace(/^@/, '')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>

              {/* APK AdMob Rewarded Ad (only visible inside Android APK / WebView) */}
              {typeof window !== 'undefined' &&
                Boolean(
                  (
                    window as unknown as {
                      __PULTOK_IN_APP__?: boolean;
                      PulTokMonetization?: { isApkEnvironment?: () => boolean };
                    }
                  ).__PULTOK_IN_APP__ ||
                    (
                      window as unknown as {
                        PulTokMonetization?: { isApkEnvironment?: () => boolean };
                      }
                    ).PulTokMonetization?.isApkEnvironment?.()
                ) && (
                  <div className="rounded-2xl border border-violet-400/35 bg-gradient-to-r from-violet-950/60 to-amber-950/40 p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-amber-200">
                        🎬 Reklam İzlə &amp; Bonus Qazan (APK AdMob)
                      </p>
                      <p className="text-[11px] text-slate-300">
                        Mükafatlı video reklamı tamamlayın (təsdiq server tərəfindən edilir).
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={rewardedBusy}
                      onClick={async () => {
                        setRewardedBusy(true);
                        try {
                          const mon = (
                            window as unknown as {
                              PulTokMonetization?: {
                                showRewardedAd?: () => Promise<{ ok: boolean }>;
                              };
                            }
                          ).PulTokMonetization;
                          const r = await mon?.showRewardedAd?.();
                          if (r?.ok) {
                            onNotify('Mükafatlı reklam tamamlandı! Sorğunuz göndərildi.', 'success');
                          }
                        } finally {
                          setRewardedBusy(false);
                        }
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold shrink-0 cursor-pointer"
                    >
                      {rewardedBusy ? 'Açılır...' : 'İzlə'}
                    </button>
                  </div>
                )}

              {/* 2. SECURE METHODS: Kartdan-Karta, m10, Qlobal (Lemon Squeezy / Kripto) */}
              <div className="space-y-2.5">
                <h3 className="text-xs sm:text-sm font-bold text-white">
                  2. Ödəniş Üsulunu Seçin
                </h3>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#0A0F1D] border border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      setBuyMethod('card_to_card');
                      setSenderProofInput('');
                      setBuyError('');
                      setBuySuccessMsg('');
                    }}
                    className={`min-h-[44px] py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      buyMethod === 'card_to_card'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-md'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Kart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBuyMethod('m10');
                      setSenderProofInput('');
                      setBuyError('');
                      setBuySuccessMsg('');
                    }}
                    className={`min-h-[44px] py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      buyMethod === 'm10'
                        ? 'bg-emerald-400 text-slate-950 shadow-md'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">m10</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBuyMethod('global');
                      setSenderProofInput('');
                      setBuyError('');
                      setBuySuccessMsg('');
                    }}
                    className={`min-h-[44px] py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      buyMethod === 'global'
                        ? 'bg-sky-400 text-slate-950 shadow-md'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Qlobal USD</span>
                  </button>
                </div>
              </div>

              {/* Destination Details + Confirmation Form */}
              <form
                onSubmit={handleConfirmPaymentSubmit}
                className="rounded-2xl border border-white/15 bg-gradient-to-b from-[#131A2D] to-[#0A0F1D] p-4 sm:p-5 space-y-4 shadow-xl"
              >
                {buyMethod === 'card_to_card' ? (
                  <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-purple-950/60 via-[#121629] to-amber-950/35 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 shrink-0" />
                          <span>Admin Bank Kartı ({adminCardHolder})</span>
                        </p>
                        <p className="font-mono-num text-base sm:text-xl font-extrabold text-white tracking-wider mt-1 select-all">
                          {adminCardNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(adminCardNumber, 'card', 'Kart nömrəsi')
                        }
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold hover:bg-amber-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow"
                      >
                        {copiedField === 'card' ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                        <span>{copiedField === 'card' ? 'Kopyalandı' : 'Kopyala'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Öz bank tətbiqinizdən (Birbank, ABB, Leo, Kapital və s.) yuxarıdakı
                      karta{' '}
                      <strong className="text-amber-300">
                        {selectedPackage.aznPrice}.00 AZN
                      </strong>{' '}
                      köçürün, sonra yalnız öz kart nömrənizi (və ya əməliyyat kodunu)
                      aşağıya daxil edin.
                    </p>
                  </div>
                ) : buyMethod === 'm10' ? (
                  <div className="rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-emerald-950/45 via-[#0E1826] to-[#0A0F1D] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 shrink-0" />
                          <span>Admin m10 Mobil Pul Kisəsi</span>
                        </p>
                        <p className="font-mono-num text-base sm:text-xl font-extrabold text-white tracking-wide mt-1 select-all">
                          {m10Number}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(m10Number, 'm10', 'm10 nömrəsi')
                        }
                        className="min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-400 text-slate-950 text-xs font-extrabold hover:bg-emerald-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow"
                      >
                        {copiedField === 'm10' ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                        <span>{copiedField === 'm10' ? 'Kopyalandı' : 'Kopyala'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      m10 tətbiqinizdən yuxarıdakı nömrəyə{' '}
                      <strong className="text-emerald-300">
                        {selectedPackage.aznPrice}.00 AZN
                      </strong>{' '}
                      köçürün, daha sonra telefon nömrənizi və ya qəbz kodunu aşağıya
                      yazın.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-sky-400/35 bg-gradient-to-br from-sky-950/45 via-[#0E1826] to-[#0A0F1D] p-4 space-y-2.5">
                    <p className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                      <ExternalLink className="w-4 h-4 shrink-0" />
                      <span>Qlobal Ödəniş (Lemon Squeezy / USD / USDT)</span>
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Beynəlxalq kart və ya USDT (TRC20) ilə{' '}
                      <strong className="text-sky-300">
                        ${(selectedPackage.aznPrice / 1.7).toFixed(2)} USD
                      </strong>{' '}
                      ödəniş çeki yükləyin. Balans yalnız server / Admin təsdiqindən sonra artırılır.
                    </p>
                  </div>
                )}

                <div className="space-y-3">
                  {/* Receipt Screenshot Upload */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      Ödəniş Çekinin Şəkli (Skreynşot) *
                    </label>
                    <input
                      ref={receiptFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleReceiptFileChange}
                      className="hidden"
                    />
                    {receiptUrl ? (
                      <div className="rounded-xl border border-emerald-400/40 bg-[#090E1A] p-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={receiptUrl}
                            alt="Yüklənmiş ödəniş çeki"
                            className="w-12 h-12 rounded-lg object-cover border border-white/15 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-emerald-300 truncate">
                              Ödəniş çeki yükləndi
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              Admin yoxlayıb balansınızı artıracaq
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReceiptUrl('')}
                          aria-label="Çeki sil"
                          className="min-w-[36px] min-h-[36px] rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 inline-flex items-center justify-center cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isUploadingReceipt}
                        onClick={() => receiptFileInputRef.current?.click()}
                        className="w-full min-h-[54px] rounded-xl border border-dashed border-amber-400/40 bg-[#090E1A] hover:bg-amber-400/5 px-3.5 py-2.5 text-xs text-slate-200 font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
                      >
                        {isUploadingReceipt ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                            <span>Çek yüklənir...</span>
                          </>
                        ) : (
                          <>
                            <ImagePlus className="w-4 h-4 text-amber-400" />
                            <span>Ödəniş Çekinin Şəklini Seçin (PNG / JPG)</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      {buyMethod === 'card_to_card'
                        ? 'Qəbz Kodu / Əməliyyat Nömrəsi * (min. 5 simvol)'
                        : 'Qəbz Kodu / Ödəniş Nömrəsi * (min. 5 simvol)'}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={5}
                      value={senderProofInput}
                      onChange={(e) => handleSenderProofChange(e.target.value)}
                      placeholder={
                        buyMethod === 'card_to_card'
                          ? 'Məs: TX-849201 və ya kart nömrəsi'
                          : 'Məs: m10 qəbz kodu və ya +99450XXXXXXX'
                      }
                      className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#090E1A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num tracking-wide focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      Ad və Soyad * (min. 3 simvol)
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={senderFullName}
                      onChange={(e) => {
                        setBuyError('');
                        setBuySuccessMsg('');
                        setSenderFullName(e.target.value);
                      }}
                      placeholder="Ödəniş edən şəxsin Ad və Soyadı"
                      className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090E1A] px-3.5 py-2 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Əlavə qeyd (istəyə bağlı)
                    </label>
                    <input
                      type="text"
                      value={senderNote}
                      onChange={(e) => setSenderNote(e.target.value)}
                      placeholder="Məs: Köçürmə saatı"
                      className="w-full min-h-[42px] rounded-xl border border-white/10 bg-[#090E1A] px-3.5 py-2 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  {/* 3-Step Mandatory Lock Checklist */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] font-bold">
                    <div
                      className={`px-2 py-1.5 rounded-lg border flex items-center gap-1 truncate ${
                        hasValidReceiptImage
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-400/30 text-rose-300'
                      }`}
                    >
                      <span>{hasValidReceiptImage ? '✓' : '•'}</span>
                      <span className="truncate">Çek şəkli</span>
                    </div>
                    <div
                      className={`px-2 py-1.5 rounded-lg border flex items-center gap-1 truncate ${
                        hasValidProofCode
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-400/30 text-rose-300'
                      }`}
                    >
                      <span>{hasValidProofCode ? '✓' : '•'}</span>
                      <span className="truncate">Kod (min 5)</span>
                    </div>
                    <div
                      className={`px-2 py-1.5 rounded-lg border flex items-center gap-1 truncate ${
                        hasValidFullName
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-400/30 text-rose-300'
                      }`}
                    >
                      <span>{hasValidFullName ? '✓' : '•'}</span>
                      <span className="truncate">Ad Soyad (min 3)</span>
                    </div>
                  </div>
                </div>

                {buySuccessMsg && (
                  <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-3 text-xs text-emerald-200 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{buySuccessMsg}</span>
                  </div>
                )}

                {buyError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{buyError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!isPaymentFormValid}
                  className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold hover:brightness-105 transition-all inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20 disabled:opacity-45 disabled:grayscale disabled:cursor-not-allowed"
                >
                  <ShieldCheck className="w-4 h-4 text-slate-950" />
                  <span>
                    {isPaymentFormValid
                      ? `Təsdiqə Göndər (${selectedPackage.coins} Qızıl · ${selectedPackage.aznPrice}.00 AZN)`
                      : 'Təsdiqə Göndər (3 sahəni tam doldurun)'}
                  </span>
                </button>

                <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>
                    CVV kodu və ya bitmə tarixi soruşulmur · Sorğu Admin Təsdiqinə göndərilir
                  </span>
                </p>
              </form>

              {/* My Receipt History */}
              {myPaymentRequests.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-300">
                    Son Sikkə Alışı Sorğularınız ({myPaymentRequests.length})
                  </h4>
                  <div className="space-y-2">
                    {myPaymentRequests.slice(0, 5).map((req) => {
                      const channelLabel =
                        req.method === 'm10'
                          ? 'm10'
                          : req.method === 'bank_card' ||
                            req.paymentChannel === 'card_to_card'
                          ? 'Kartdan-Karta'
                          : req.paymentChannel === 'usdt_crypto'
                          ? 'Kripto USDT'
                          : 'Binance Pay';
                      return (
                        <div
                          key={req.id}
                          className="rounded-xl border border-white/10 bg-[#0A0F1D] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {req.receiptUrl && (
                              <a
                                href={req.receiptUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0"
                                title="Çekə bax"
                              >
                                <img
                                  src={req.receiptUrl}
                                  alt="Çek"
                                  className="w-9 h-9 rounded-lg object-cover border border-white/15"
                                />
                              </a>
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-white truncate">
                                +{req.packageCoins} Sikkə ({req.amountAzn} AZN · {channelLabel})
                              </p>
                              <p className="text-[11px] text-slate-400 font-mono-num truncate">
                                {req.transactionId} · {req.createdAt}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 inline-flex items-center gap-1 ${
                              req.status === 'Təsdiqləndi'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : req.status === 'Rədd edildi'
                                ? 'bg-rose-500/15 text-rose-300'
                                : 'bg-amber-400/15 text-amber-300'
                            }`}
                          >
                            {req.status === 'Təsdiqləndi' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            <span>{req.status}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Withdraw Tab Mode Switch */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#0A0F1D] border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawMode('silver');
                    setWithdrawError('');
                    setWithdrawSuccessMsg('');
                  }}
                  className={`min-h-[44px] py-2 px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    withdrawMode === 'silver'
                      ? 'bg-cyan-400 text-slate-950 shadow-md'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Coins className="w-4 h-4 shrink-0 text-slate-950" />
                  <span className="truncate">🥈 Gümüş Sikkə Çıxar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWithdrawMode('creator');
                    setWithdrawError('');
                    setWithdrawSuccessMsg('');
                  }}
                  className={`min-h-[44px] py-2 px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    withdrawMode === 'creator'
                      ? 'bg-emerald-400 text-slate-950 shadow-md'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ArrowDownToLine className="w-4 h-4 shrink-0 text-slate-950" />
                  <span className="truncate">💎 Yaradıcı Gəliri (Almaz)</span>
                </button>
              </div>

              {withdrawMode === 'silver' ? (
                <div className="rounded-xl border border-cyan-400/30 bg-gradient-to-r from-cyan-950/40 to-[#0A0F1D] p-4 space-y-2">
                  <p className="text-xs font-bold text-cyan-300 flex items-center justify-between">
                    <span>Gümüş Sikkə Nağdlaşdırması</span>
                    <span className="font-mono-num text-cyan-200">Balans: {profile.silverCoins ?? 0} Gümüş</span>
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Yığdığınız gümüş sikkələri birbaşa m10 və ya Bank Kartınıza nağdlaşdırın.{' '}
                    <strong className="text-cyan-300">100 Gümüş = 1.00 AZN</strong>.{' '}
                    Minimum çıxarış: <strong className="text-white">1000 Gümüş (10.00 AZN)</strong>.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-400/25 bg-[#0A0F1D] p-4 space-y-2">
                  <p className="text-xs font-bold text-emerald-300 flex items-center justify-between">
                    <span>Yaradıcı Qazancı Çıxarışı (Almaz / Hədiyyələr)</span>
                    <span className="font-mono-num text-emerald-300">Balans: {withdrawableCoins} ({withdrawableAzn} AZN)</span>
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Canlı hədiyyələrdən və səsli zənglərdən toplanan qazancınız.{' '}
                    <strong className="text-emerald-300">100 Almaz = 1.00 AZN</strong>.{' '}
                    Minimum çıxarış: <strong className="text-white">500 Almaz (5.00 AZN)</strong>.
                  </p>
                </div>
              )}

              <form
                onSubmit={handleWithdrawSubmit}
                className="rounded-xl border border-white/10 bg-[#0A0F1D] p-4 space-y-4 shadow-lg"
              >
                {/* Method selector */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setWithdrawMethod('m10');
                      setWithdrawError('');
                    }}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      withdrawMethod === 'm10'
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/10 bg-[#131A2A] text-slate-300'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    <span>m10 Cüzdan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWithdrawMethod('bank_card');
                      setWithdrawError('');
                    }}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      withdrawMethod === 'bank_card'
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/10 bg-[#131A2A] text-slate-300'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5 shrink-0" />
                    <span>Bank Kartı</span>
                  </button>
                  {withdrawMode === 'creator' && (
                    <button
                      type="button"
                      onClick={() => {
                        setWithdrawMethod('binance');
                        setWithdrawError('');
                      }}
                      className={`min-h-[44px] p-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                        withdrawMethod === 'binance'
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : 'border-white/10 bg-[#131A2A] text-slate-300'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5 shrink-0" />
                      <span>Binance</span>
                    </button>
                  )}
                </div>

                {withdrawMode === 'silver' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Çıxarılacaq Gümüş Sikkə (min 1000 Gümüş)
                      </label>
                      <input
                        type="number"
                        min={1000}
                        step={100}
                        value={silverAmountInput}
                        onChange={(e) => {
                          setSilverAmountInput(e.target.value);
                          setWithdrawError('');
                        }}
                        placeholder="Məs: 1000"
                        className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-cyan-400 focus:outline-none"
                      />
                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <p className="text-[11px] text-cyan-300 font-mono-num">
                          = {((Number(silverAmountInput) || 0) / 100).toFixed(2)} AZN
                        </p>
                        <div className="flex items-center gap-1">
                          {[1000, 2500, 5000].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                setSilverAmountInput(String(preset));
                                setWithdrawError('');
                              }}
                              className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-cyan-400/20 text-[10px] font-bold text-slate-200 cursor-pointer"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        {withdrawMethod === 'bank_card'
                          ? '16 rəqəmli Bank Kartı Nömrəniz'
                          : 'm10 Mobil Nömrəniz'}
                      </label>
                      <input
                        type="text"
                        required
                        value={withdrawDestination}
                        onChange={(e) => {
                          setWithdrawDestination(e.target.value);
                          setWithdrawError('');
                        }}
                        placeholder={
                          withdrawMethod === 'bank_card'
                            ? 'Məs: 4169 7388 1234 5678'
                            : '+994XXXXXXXXX'
                        }
                        className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Çıxarılacaq Məbləğ (AZN · min 5 AZN)
                      </label>
                      <input
                        type="number"
                        min={5}
                        step="0.5"
                        value={withdrawAznInput}
                        onChange={(e) => {
                          setWithdrawAznInput(e.target.value);
                          setWithdrawError('');
                        }}
                        placeholder="Məs: 5"
                        className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-emerald-400 focus:outline-none"
                      />
                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <p className="text-[11px] text-emerald-300 font-mono-num">
                          {parsedWithdrawCoins} Almaz · Qalıq: {availableWithdrawableAzn} AZN
                        </p>
                        <div className="flex items-center gap-1">
                          {[5, 10, 25].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                setWithdrawAznInput(String(preset));
                                setWithdrawError('');
                              }}
                              className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-emerald-400/20 text-[10px] font-bold text-slate-200 cursor-pointer"
                            >
                              {preset}₼
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        {withdrawMethod === 'bank_card'
                          ? '16 rəqəmli Bank Kartı Nömrəniz'
                          : withdrawMethod === 'm10'
                          ? 'm10 Mobil Nömrəniz'
                          : 'Binance USDT Ünvanınız (TRC20/BEP20)'}
                      </label>
                      <input
                        type="text"
                        required
                        value={withdrawDestination}
                        onChange={(e) => {
                          setWithdrawDestination(e.target.value);
                          setWithdrawError('');
                        }}
                        placeholder={
                          withdrawMethod === 'bank_card'
                            ? 'Məs: 4169 7388 1234 5678'
                            : withdrawMethod === 'm10'
                            ? '+994XXXXXXXXX'
                            : 'T... / 0x...'
                        }
                        className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-emerald-400 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {withdrawError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{withdrawError}</span>
                  </div>
                )}

                {withdrawSuccessMsg && (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2.5 text-xs text-emerald-300 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                    <span>{withdrawSuccessMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    isSubmittingWithdraw ||
                    (withdrawMode === 'silver'
                      ? (profile.silverCoins ?? 0) < 1000
                      : availableWithdrawableCoins < MIN_WITHDRAWAL_COINS)
                  }
                  className={`w-full min-h-[46px] py-2.5 px-4 rounded-xl text-slate-950 text-xs sm:text-sm font-extrabold disabled:opacity-45 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer ${
                    withdrawMode === 'silver'
                      ? 'bg-cyan-400 hover:bg-cyan-300'
                      : 'bg-emerald-400 hover:bg-emerald-300'
                  }`}
                >
                  {isSubmittingWithdraw ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowDownToLine className="w-4 h-4" />
                  )}
                  <span>
                    {isSubmittingWithdraw
                      ? 'Sorğu Göndərilir...'
                      : withdrawMode === 'silver'
                      ? `Gümüş Çıxarış Sorğusu Göndər (${((Number(silverAmountInput) || 0) / 100).toFixed(2)} AZN)`
                      : `Çıxarış Sorğusu Göndər (${parsedWithdrawAzn.toFixed(2)} AZN)`}
                  </span>
                </button>
              </form>

              {myWithdrawals.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-300">
                    Çıxarış Sorğularınız ({myWithdrawals.length})
                  </h4>
                  <div className="space-y-2">
                    {myWithdrawals.map((w) => (
                      <div
                        key={w.id}
                        className="rounded-xl border border-white/10 bg-[#0A0F1D] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">
                            {w.amountCoins} Sikkə ({w.amountAzn.toFixed(2)} AZN ·{' '}
                            {w.method === 'm10'
                              ? 'm10'
                              : w.method === 'bank_card'
                              ? 'Bank Kartı'
                              : 'Binance'}
                            )
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono-num truncate">
                            {w.destination} · {w.createdAt}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                            w.status === 'Ödənildi'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : w.status === 'Rədd edildi'
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-amber-400/15 text-amber-300'
                          }`}
                        >
                          {w.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
