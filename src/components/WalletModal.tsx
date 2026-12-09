import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  CreditCard,
  Globe,
  Info,
  MapPin,
  Send,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import {
  COIN_PACKAGES,
  COINS_PER_AZN,
  DEFAULT_BINANCE_PAY_ID,
  MIN_WITHDRAWAL_COINS,
} from '../data/mockData';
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
  paymentRequests: PaymentReceiptRequest[];
  withdrawalRequests: WithdrawalRequest[];
  onSubmitPaymentReceipt: (payload: {
    packageItem: CoinPackage;
    method: PaymentMethod;
    paymentChannel: PaymentChannel;
    region: PaymentRegion;
    transactionId: string;
    senderNote?: string;
  }) => { ok: boolean; error?: string };
  onSubmitWithdrawal: (payload: {
    amountCoins: number;
    method: PaymentMethod;
    destination: string;
  }) => { ok: boolean; error?: string };
  onInstantCardTopUp?: (payload: {
    packageItem: CoinPackage;
    cardNumber: string;
    expiry: string;
    cvv: string;
  }) => { ok: boolean; error?: string };
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const WalletModal: React.FC<WalletModalProps> = ({
  isOpen,
  initialTab = 'buy',
  onClose,
  profile,
  paymentSettings,
  paymentRequests,
  withdrawalRequests,
  onSubmitPaymentReceipt,
  onSubmitWithdrawal,
  onInstantCardTopUp,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'buy' | 'withdraw'>(initialTab);
  const [payChannelType, setPayChannelType] = useState<'card' | 'manual'>('card');
  const [region, setRegion] = useState<PaymentRegion>('az');
  const [selectedPackageId, setSelectedPackageId] = useState<string>(COIN_PACKAGES[1].id);
  const [globalMethod, setGlobalMethod] = useState<'binance_pay' | 'usdt_crypto'>('binance_pay');
  const [transactionId, setTransactionId] = useState('');
  const [senderNote, setSenderNote] = useState('');
  const [buyError, setBuyError] = useState('');
  const [copiedField, setCopiedField] = useState<'m10' | 'payid' | 'usdt' | null>(null);

  // Card payment form state
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [isProcessingCard, setIsProcessingCard] = useState(false);
  const [cardSuccessMsg, setCardSuccessMsg] = useState('');

  const withdrawableCoins = profile.withdrawableCoins ?? 0;
  const withdrawableAzn = (withdrawableCoins / COINS_PER_AZN).toFixed(2);
  const [withdrawMethod, setWithdrawMethod] = useState<PaymentMethod>('bank_card');
  const [withdrawCoins, setWithdrawCoins] = useState<number>(MIN_WITHDRAWAL_COINS);
  const [withdrawDestination, setWithdrawDestination] = useState('');
  const [withdrawError, setWithdrawError] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setBuyError('');
      setWithdrawError('');
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const selectedPackage =
    COIN_PACKAGES.find((p) => p.id === selectedPackageId) || COIN_PACKAGES[0];
  const myPaymentRequests = paymentRequests.filter((r) => r.userId === profile.id);
  const myWithdrawals = withdrawalRequests.filter((w) => w.userId === profile.id);

  const m10Number = paymentSettings.m10Number?.trim() || '+994773771896';
  const binancePayId = paymentSettings.binancePayId?.trim() || DEFAULT_BINANCE_PAY_ID;
  const usdtAddress = paymentSettings.binanceAddress?.trim() || '';
  const usdtNetwork = paymentSettings.binanceNetwork?.trim() || 'USDT (TRC20 / BEP20)';

  const handleCopyText = async (
    value: string,
    field: 'm10' | 'payid' | 'usdt',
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

  const handleCardNumberChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardNumber(formatted);
    setBuyError('');
  };

  const handleCardExpiryChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      setCardExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setCardExpiry(digits);
    }
    setBuyError('');
  };

  const handleCardCvvChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 3);
    setCardCvv(digits);
    setBuyError('');
  };

  const handleCardPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBuyError('');

    if (profile.id === 'guest') {
      setBuyError('Sikkə almaq üçün əvvəlcə hesabınıza daxil olun.');
      return;
    }

    const cleanCard = cardNumber.replace(/\s+/g, '');
    if (cleanCard.length !== 16) {
      setBuyError('16 rəqəmli bank kartı nömrəsini tam daxil edin.');
      return;
    }

    const cleanExpiry = cardExpiry.trim();
    if (!/^\d{2}\/\d{2}$/.test(cleanExpiry)) {
      setBuyError('Kartın bitmə tarixini düzgün daxil edin (MM/YY).');
      return;
    }

    const cleanCvv = cardCvv.trim();
    if (cleanCvv.length < 3) {
      setBuyError('Kartın arxasındakı 3 rəqəmli CVV kodunu daxil edin.');
      return;
    }

    setIsProcessingCard(true);

    /*
     * ========================================================
     * PRODUCTION PAYMENT GATEWAY INTEGRATION (Payriff / Kapital / Pasha / Stripe)
     * ========================================================
     * Connect your real online banking merchant endpoint here:
     * Example:
     * const response = await fetch('/api/payments/card-charge', {
     *   method: 'POST',
     *   headers: { 'Content-Type': 'application/json' },
     *   body: JSON.stringify({
     *     packageId: selectedPackage.id,
     *     coins: selectedPackage.coins,
     *     amountAzn: selectedPackage.aznPrice,
     *     cardNumber: cleanCard,
     *     expiry: cleanExpiry,
     *     cvv: cleanCvv,
     *   }),
     * });
     * const data = await response.json();
     * if (data.redirect3dsUrl) window.location.href = data.redirect3dsUrl;
     */

    // Simulate fast 3DS banking verification
    await new Promise((resolve) => setTimeout(resolve, 800));
    setIsProcessingCard(false);

    if (onInstantCardTopUp) {
      const res = onInstantCardTopUp({
        packageItem: selectedPackage,
        cardNumber: cleanCard,
        expiry: cleanExpiry,
        cvv: cleanCvv,
      });
      if (res && !res.ok) {
        setBuyError(res.error || 'Ödəniş icra oluna bilmədi.');
        return;
      }
    }

    setCardSuccessMsg(
      `Ödəniş uğurla tamamlandı! +${selectedPackage.coins} Sikkə (${selectedPackage.aznPrice}.00 AZN) balansınıza əlavə edildi.`
    );
    window.setTimeout(() => {
      onClose();
    }, 1600);
  };

  const handleReceiptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBuyError('');

    if (profile.id === 'guest') {
      setBuyError('Sikkə almaq üçün əvvəlcə hesabınıza daxil olun.');
      return;
    }

    const activeMethod: PaymentMethod = region === 'az' ? 'm10' : 'binance';
    const activeChannel: PaymentChannel = region === 'az' ? 'm10' : globalMethod;

    if (region === 'global' && globalMethod === 'usdt_crypto' && !usdtAddress) {
      setBuyError(
        `Hazırda Kripto USDT cüzdan ünvanı əlavə edilməyib. Binance Pay ID (${binancePayId}) ilə anında komissiyasız ödəniş edə bilərsiniz.`
      );
      return;
    }

    const cleanTx = transactionId.trim();
    if (cleanTx.length < 4) {
      setBuyError('Ödəniş qəbzini / Əməliyyat Kodunu (Order ID / TXID) düzgün daxil edin.');
      return;
    }

    const res = onSubmitPaymentReceipt({
      packageItem: selectedPackage,
      method: activeMethod,
      paymentChannel: activeChannel,
      region,
      transactionId: cleanTx,
      senderNote: senderNote.trim() || undefined,
    });

    if (!res.ok) {
      setBuyError(res.error || 'Sorğu göndərilə bilmədi.');
      return;
    }

    setTransactionId('');
    setSenderNote('');
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError('');

    if (profile.id === 'guest') {
      setWithdrawError('Pul çıxarmaq üçün əvvəlcə hesabınıza daxil olun.');
      return;
    }

    const coinsNum = Math.floor(Number(withdrawCoins) || 0);
    if (coinsNum < MIN_WITHDRAWAL_COINS) {
      setWithdrawError(
        `Minimum çıxarış məbləği ${MIN_WITHDRAWAL_COINS} qazanılmış sikkədir (5.00 AZN).`
      );
      return;
    }

    if (coinsNum > withdrawableCoins) {
      setWithdrawError(
        `Qazanılmış sikkə balansınız kifayət deyil (${withdrawableCoins} sikkə = ${withdrawableAzn} AZN).`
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
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Sikkə Al və Pul Çıxar"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#131A2A] overflow-hidden shadow-2xl my-4 max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#0B0F19] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-400 shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                PulTok Balans və Ödəniş Mərkəzi
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                VÖEN-siz ödəniş · Azərbaycan (M10 AZN) və Xarici Ölkələr (Binance Pay / USDT)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Balance Strip + Mode Switch */}
        <div className="px-5 pt-4 pb-3 border-b border-white/10 bg-[#0E1422] space-y-3 shrink-0">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-amber-400/25 bg-[#0B0F19] p-3">
              <p className="text-[11px] text-slate-400">Mövcud Balans</p>
              <p className="font-mono-num text-base sm:text-lg font-bold text-amber-400 flex items-center gap-1.5 mt-0.5">
                <Coins className="w-4 h-4 shrink-0" />
                <span>{profile.coins} Sikkə</span>
              </p>
            </div>
            <div className="rounded-xl border border-emerald-400/25 bg-[#0B0F19] p-3">
              <p className="text-[11px] text-slate-400">Qazanılmış (Çıxarıla bilən)</p>
              <p className="font-mono-num text-base sm:text-lg font-bold text-emerald-400 mt-0.5 truncate">
                {withdrawableCoins} Sikkə ({withdrawableAzn} AZN)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0B0F19] border border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('buy')}
              className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'buy'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Sikkə Al / Balans Artır</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('withdraw')}
              className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'withdraw'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>Pul Çıxar (Min 5 AZN)</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'buy' ? (
            <>
              {/* 0. Region Selector */}
              <div className="space-y-2">
                <h3 className="text-xs sm:text-sm font-bold text-white">
                  Region Seçimi (VÖEN-siz Ödəniş)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRegion('az');
                      setBuyError('');
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      region === 'az'
                        ? 'border-emerald-400 bg-emerald-500/15 text-white shadow-lg shadow-emerald-500/10'
                        : 'border-white/10 bg-[#0B0F19] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        region === 'az'
                          ? 'bg-emerald-400/20 text-emerald-300'
                          : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold truncate">
                        Azərbaycan (AZN — M10)
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        Yerli anlıq M10 köçürməsi
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRegion('global');
                      setBuyError('');
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      region === 'global'
                        ? 'border-amber-400 bg-amber-400/15 text-white shadow-lg shadow-amber-500/10'
                        : 'border-white/10 bg-[#0B0F19] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        region === 'global'
                          ? 'bg-amber-400/20 text-amber-300'
                          : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      <Globe className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold truncate">
                        Xarici Ölkələr (Rusiya / Türkiyə / Dünya — USD)
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        Binance Pay ID · USDT · SBP / Bank Kartı
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* 1. Coin Packages */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-white">
                    1. Sikkə Paketini Seçin
                  </h3>
                  <span className="text-[11px] text-amber-300 font-medium">
                    Anında Balansa Əlavə Edilir
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {COIN_PACKAGES.map((pkg) => {
                    const active = pkg.id === selectedPackage.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedPackageId(pkg.id)}
                        className={`relative rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-amber-400/15 shadow-lg shadow-amber-500/10'
                            : 'border-white/10 bg-[#0B0F19] hover:border-white/25'
                        }`}
                      >
                        {pkg.popular && (
                          <span className="absolute -top-2 right-2 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-extrabold">
                            POPULYAR
                          </span>
                        )}
                        <p className="font-mono-num text-sm sm:text-base font-extrabold text-white">
                          {pkg.coins} Sikkə
                        </p>
                        {region === 'az' ? (
                          <p className="font-mono-num text-xs sm:text-sm font-bold text-emerald-300 mt-1">
                            {pkg.aznPrice} AZN
                          </p>
                        ) : (
                          <p className="font-mono-num text-xs sm:text-sm font-bold text-amber-300 mt-1">
                            ${pkg.usdtPrice.toFixed(2)}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Payment Method Switcher: Card (Recommended/Instant) vs Manual Transfer */}
              <div className="space-y-2.5">
                <h3 className="text-xs sm:text-sm font-bold text-white">
                  2. Ödəniş Üsulunu Seçin
                </h3>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0B0F19] border border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      setPayChannelType('card');
                      setBuyError('');
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      payChannelType === 'card'
                        ? 'bg-amber-400 text-slate-950 shadow-md'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Bank Kartı (Anında)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPayChannelType('manual');
                      setBuyError('');
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      payChannelType === 'manual'
                        ? 'bg-emerald-400 text-slate-950 shadow-md'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>M10 / Binance (Qəbz)</span>
                  </button>
                </div>
              </div>

              {payChannelType === 'card' ? (
                /* Bank Card Payment Form with instant processing & clear integration comments */
                <form
                  onSubmit={handleCardPaymentSubmit}
                  className="rounded-2xl border border-amber-400/35 bg-gradient-to-b from-[#131A2A] to-[#0B0F19] p-4 sm:p-5 space-y-4 shadow-xl"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-amber-400" />
                      <h4 className="text-xs sm:text-sm font-bold text-white">
                        Bank Kartı ilə Təhlükəsiz Ödəniş
                      </h4>
                    </div>
                    <span className="text-[11px] font-extrabold text-amber-300 bg-amber-400/15 border border-amber-400/30 px-2.5 py-0.5 rounded-full">
                      {selectedPackage.coins} Sikkə · {selectedPackage.aznPrice}.00 AZN
                    </span>
                  </div>

                  {cardSuccessMsg && (
                    <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3 text-xs text-emerald-200 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{cardSuccessMsg}</span>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Kart Nömrəsi (16 rəqəm) *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={19}
                        value={cardNumber}
                        onChange={(e) => handleCardNumberChange(e.target.value)}
                        placeholder="4169 7388 1234 5678"
                        className="w-full rounded-xl border border-white/15 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num tracking-wider focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Bitmə Tarixi (MM/YY) *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) => handleCardExpiryChange(e.target.value)}
                          placeholder="12/28"
                          className="w-full rounded-xl border border-white/15 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num text-center focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          CVV Kodu (3 rəqəm) *
                        </label>
                        <input
                          type="password"
                          required
                          maxLength={3}
                          value={cardCvv}
                          onChange={(e) => handleCardCvvChange(e.target.value)}
                          placeholder="•••"
                          className="w-full rounded-xl border border-white/15 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num text-center tracking-widest focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Kart Sahibinin Adı (istəyə bağlı)
                      </label>
                      <input
                        type="text"
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="Məs: AD SOYAD"
                        className="w-full rounded-xl border border-white/15 bg-[#0B0F19] px-3.5 py-2 text-xs sm:text-sm text-white uppercase focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {buyError && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{buyError}</span>
                    </div>
                  )}

                  <div className="pt-1 space-y-2">
                    <button
                      type="submit"
                      disabled={isProcessingCard}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs sm:text-sm font-extrabold hover:brightness-105 transition-all inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20 disabled:opacity-60"
                    >
                      {isProcessingCard ? (
                        <>
                          <div className="w-4 h-4 rounded-full border-2 border-slate-950 border-t-transparent animate-spin" />
                          <span>Ödəniş Emal Edilir...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4 text-slate-950" />
                          <span>Ödəniş Et ({selectedPackage.aznPrice}.00 AZN)</span>
                        </>
                      )}
                    </button>
                    <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Simulyasiya rejimi aktivdir · 256-bit SSL Təhlükəsiz Ödəniş</span>
                    </p>
                  </div>
                </form>
              ) : (
                /* Manual M10 / Binance Pay Section */
                <>
                  {region === 'az' ? (
                <div className="space-y-3">
                  <h3 className="text-xs sm:text-sm font-bold text-white">
                    2. Ödəniş Üsulu — M10 (AZN)
                  </h3>

                  <div className="rounded-xl border border-emerald-400/35 bg-[#0B0F19] p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>M10 Nömrəsi (VÖEN-siz köçürmə)</span>
                        </p>
                        <p className="font-mono-num text-base sm:text-lg font-extrabold text-white mt-0.5">
                          {m10Number}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyText(m10Number, 'm10', 'M10 nömrəsi')}
                        className="px-3.5 py-2 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold hover:bg-emerald-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {copiedField === 'm10' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedField === 'm10' ? 'Kopyalandı' : 'Nömrəni Kopyala'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      M10 tətbiqindən <strong className="text-white">{selectedPackage.aznPrice} AZN</strong>{' '}
                      məbləğini yuxarıdakı nömrəyə göndərin, daha sonra əməliyyat qəbzindəki kodu aşağıya daxil edin.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <h3 className="text-xs sm:text-sm font-bold text-white">
                    2. Ödəniş Üsullarını Seçin (USD — VÖEN-siz)
                  </h3>

                  {/* a) Binance Pay ID (Komissiyasız anında USD) */}
                  <div
                    onClick={() => {
                      setGlobalMethod('binance_pay');
                      setBuyError('');
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setGlobalMethod('binance_pay');
                        setBuyError('');
                      }
                    }}
                    className={`rounded-xl border p-4 space-y-2.5 transition-all cursor-pointer ${
                      globalMethod === 'binance_pay'
                        ? 'border-amber-400 bg-amber-400/10'
                        : 'border-white/10 bg-[#0B0F19] hover:border-white/25'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] sm:text-xs text-amber-300 font-bold flex items-center gap-1.5">
                          <Coins className="w-3.5 h-3.5 shrink-0" />
                          <span>Binance Pay ID (Komissiyasız anında USD)</span>
                        </p>
                        <p className="font-mono-num text-base sm:text-lg font-extrabold text-white mt-0.5">
                          {binancePayId}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setGlobalMethod('binance_pay');
                          void handleCopyText(binancePayId, 'payid', 'Binance Pay ID');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {copiedField === 'payid' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedField === 'payid' ? 'Kopyalandı' : 'Pay ID Kopyala'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-300">
                      Binance tətbiqindən <strong className="text-white">Send → Pay ID</strong> bölməsinə{' '}
                      <strong className="text-amber-300">${selectedPackage.usdtPrice.toFixed(2)} USD</strong>{' '}
                      göndərin (0% komissiya).
                    </p>
                  </div>

                  {/* b) Kripto USDT (TRC20 / BEP20) */}
                  <div
                    onClick={() => {
                      setGlobalMethod('usdt_crypto');
                      setBuyError('');
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setGlobalMethod('usdt_crypto');
                        setBuyError('');
                      }
                    }}
                    className={`rounded-xl border p-4 space-y-2.5 transition-all cursor-pointer ${
                      globalMethod === 'usdt_crypto'
                        ? 'border-cyan-400 bg-cyan-500/10'
                        : 'border-white/10 bg-[#0B0F19] hover:border-white/25'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] sm:text-xs text-cyan-300 font-bold">
                          Kripto USDT ({usdtNetwork.replace(/^USDT\s*\(?|\)?$/gi, '') || 'TRC20 / BEP20'})
                        </p>
                        <p className="font-mono-num text-xs sm:text-sm font-bold text-white mt-1 break-all">
                          {usdtAddress ||
                            'Admin Paneldən USDT cüzdan ünvanı hələ əlavə edilməyib (yuxarıdakı Binance Pay ID ilə ödəyə bilərsiniz).'}
                        </p>
                      </div>
                      {usdtAddress && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setGlobalMethod('usdt_crypto');
                            void handleCopyText(usdtAddress, 'usdt', 'USDT cüzdan ünvanı');
                          }}
                          className="px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 text-xs font-bold hover:bg-cyan-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          {copiedField === 'usdt' ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedField === 'usdt' ? 'Kopyalandı' : 'Ünvanı Kopyala'}</span>
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-300">
                      Seçilmiş məbləğ:{' '}
                      <strong className="text-cyan-300">${selectedPackage.usdtPrice.toFixed(2)} USDT</strong>{' '}
                      ({usdtNetwork}).
                    </p>
                  </div>

                  {/* c) Rusiya (SBP / Bank Kartı) və Türkiyə (Kart / IBAN) təlimatı */}
                  <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-3.5 flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-sky-200">
                        Rusiya (SBP / Bank Kartı) və Türkiyə (Kart / IBAN) üçün Təlimat
                      </p>
                      <p className="text-slate-200 leading-relaxed">
                        Bank kartınızla birbaşa USDT almaq üçün BestChange və ya Telegram Wallet
                        vasitəsilə yuxarıdakı USDT ünvanına (və ya Binance Pay ID: {binancePayId})
                        ödəniş edib Əməliyyat Kodunu (Order ID / TXID) aşağıya yazın.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. Receipt / Transaction ID Form */}
              <form
                onSubmit={handleReceiptSubmit}
                className="rounded-xl border border-white/10 bg-[#0B0F19] p-4 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                  <h3 className="text-xs sm:text-sm font-bold text-white">
                    3. Ödəniş Qəbzini / Əməliyyat Kodunu Göndər
                  </h3>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Əməliyyat Kodu (Order ID / TXID) *
                  </label>
                  <input
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => {
                      setTransactionId(e.target.value);
                      setBuyError('');
                    }}
                    placeholder={
                      region === 'az'
                        ? 'Məs: M10-89431275 və ya qəbz nömrəsi'
                        : globalMethod === 'binance_pay'
                        ? 'Məs: Binance Pay Order ID (302948...)'
                        : 'Məs: 0x9f2a... və ya TRC20 / BEP20 TXID'
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Göndərən nömrə / əlavə qeyd (istəyə bağlı)
                  </label>
                  <input
                    type="text"
                    value={senderNote}
                    onChange={(e) => setSenderNote(e.target.value)}
                    placeholder={
                      region === 'az'
                        ? 'Məs: +99450... nömrəsindən göndərildi'
                        : 'Məs: SBP / Telegram Wallet / Binance hesab adı'
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                {buyError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{buyError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold hover:bg-amber-300 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {region === 'az'
                      ? `Qəbzi Göndər (${selectedPackage.coins} Sikkə · ${selectedPackage.aznPrice} AZN)`
                      : `Qəbzi Göndər (${selectedPackage.coins} Sikkə · $${selectedPackage.usdtPrice.toFixed(2)} USD)`}
                  </span>
                </button>
              </form>

              {/* My Receipt History */}
              {myPaymentRequests.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-300">
                    Son Sikkə Alışı Sorğularınız ({myPaymentRequests.length})
                  </h4>
                  <div className="space-y-2">
                    {myPaymentRequests.slice(0, 5).map((req) => {
                      const usdValue =
                        typeof req.amountUsd === 'number'
                          ? req.amountUsd
                          : Number((req.amountAzn * 0.6).toFixed(2));
                      const channelLabel =
                        req.method === 'm10'
                          ? 'M10'
                          : req.paymentChannel === 'usdt_crypto'
                          ? 'Kripto USDT'
                          : 'Binance Pay ID';
                      return (
                        <div
                          key={req.id}
                          className="rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-white truncate">
                              +{req.packageCoins} Sikkə (
                              {req.method === 'm10'
                                ? `${req.amountAzn} AZN`
                                : `$${usdValue.toFixed(2)} USD`}{' '}
                              · {channelLabel})
                            </p>
                            <p className="text-[11px] text-slate-400 font-mono-num truncate">
                              Kod: {req.transactionId} · {req.createdAt}
                            </p>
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
          )}
          </>
          ) : (
            <>
              {/* Withdraw Tab */}
              <div className="rounded-xl border border-emerald-400/25 bg-[#0B0F19] p-4 space-y-2">
                <p className="text-xs font-bold text-emerald-300">
                  Yaradıcı Qazancı Çıxarışı (Almaz / Sikkə Nağdlaşdırması)
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Canlı hədiyyələrdən və gələn görüntülü/səsli zənglərdən qazandığınız{' '}
                  <strong className="text-white">yaradıcı gəliri</strong> hesabınızda toplanır.{' '}
                  <strong className="text-emerald-300">100 Almaz (Qazanılmış Sikkə) = 1.00 AZN</strong>.{' '}
                  Minimum çıxarış:{' '}
                  <strong className="text-white">500 sikkə (5.00 AZN)</strong>.
                </p>
              </div>

              <form
                onSubmit={handleWithdrawSubmit}
                className="rounded-xl border border-white/10 bg-[#0B0F19] p-4 space-y-4"
              >
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setWithdrawMethod('bank_card');
                      setWithdrawError('');
                    }}
                    className={`p-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      withdrawMethod === 'bank_card'
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/10 bg-[#131A2A] text-slate-300'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5 shrink-0" />
                    <span>Bank Kartı</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWithdrawMethod('m10');
                      setWithdrawError('');
                    }}
                    className={`p-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      withdrawMethod === 'm10'
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/10 bg-[#131A2A] text-slate-300'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    <span>M10</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWithdrawMethod('binance');
                      setWithdrawError('');
                    }}
                    className={`p-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      withdrawMethod === 'binance'
                        ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                        : 'border-white/10 bg-[#131A2A] text-slate-300'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5 shrink-0" />
                    <span>Binance</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Çıxarılacaq Sikkə / Almaz (min {MIN_WITHDRAWAL_COINS})
                    </label>
                    <input
                      type="number"
                      min={MIN_WITHDRAWAL_COINS}
                      step={50}
                      value={withdrawCoins}
                      onChange={(e) => {
                        setWithdrawCoins(Number(e.target.value));
                        setWithdrawError('');
                      }}
                      className="w-full rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-emerald-400 focus:outline-none"
                    />
                    <p className="text-[11px] text-emerald-300 font-mono-num mt-1">
                      Məbləğ: {((Number(withdrawCoins) || 0) / COINS_PER_AZN).toFixed(2)} AZN
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      {withdrawMethod === 'bank_card'
                        ? '16 rəqəmli Bank Kartı Nömrəniz'
                        : withdrawMethod === 'm10'
                        ? 'M10 Mobil Nömrəniz'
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
                      className="w-full rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>

                {withdrawError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{withdrawError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={withdrawableCoins < MIN_WITHDRAWAL_COINS}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-400 text-slate-950 text-xs sm:text-sm font-extrabold hover:bg-emerald-300 disabled:opacity-45 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  <span>
                    Çıxarış Sorğusu Göndər (
                    {((Number(withdrawCoins) || 0) / COINS_PER_AZN).toFixed(2)} AZN)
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
                        className="rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">
                            {w.amountCoins} Sikkə ({w.amountAzn.toFixed(2)} AZN ·{' '}
                            {w.method === 'm10' ? 'M10' : 'Binance'})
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
