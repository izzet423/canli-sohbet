import type {
  AdSenseConfig,
  AffiliateProduct,
  ApkConfig,
  AppNotification,
  CoinPackage,
  CoinTransaction,
  CoverThemeId,
  DirectMessage,
  GiftDefinition,
  GiftLogItem,
  LiveRoom,
  NativeSponsorConfig,
  NotificationPreferences,
  PaymentSettingsConfig,
  PostItem,
  PostReport,
  StoryItem,
  SupportMessage,
  UserProfile,
  YouTubeTask,
  ZegoCloudConfig,
} from '../types/pultok';

export const COVER_THEMES: Record<
  CoverThemeId,
  { label: string; gradient: string; accent: string; useBakuPhoto?: boolean }
> = {
  baku: {
    label: 'Bakı Gecəsi',
    gradient: 'from-slate-900 via-indigo-950 to-amber-950',
    accent: 'border-amber-400/50',
    useBakuPhoto: true,
  },
  indigo: {
    label: 'Neon İndiqo',
    gradient: 'from-slate-950 via-indigo-900 to-sky-900',
    accent: 'border-sky-400/60',
  },
  amber: {
    label: 'Qızılı Xəzər',
    gradient: 'from-stone-950 via-amber-900 to-orange-950',
    accent: 'border-amber-400/60',
  },
  emerald: {
    label: 'Zümrüd Şəfəq',
    gradient: 'from-slate-950 via-emerald-950 to-teal-900',
    accent: 'border-emerald-400/60',
  },
  crimson: {
    label: 'Alov Rəngi',
    gradient: 'from-zinc-950 via-rose-950 to-amber-950',
    accent: 'border-rose-400/60',
  },
};

export const IMAGES = {
  avatar: '/src/assets/images/pultok_vip_avatar_1796045013334.jpg',
  coverBaku: '/src/assets/images/pultok_cover_baku_1796045013063.jpg',
  postGaming: '/src/assets/images/pultok_post_gaming_1796045014330.jpg',
  postMusic: '/src/assets/images/pultok_post_music_1796045014426.jpg',
  postStream: '/src/assets/images/pultok_post_stream_1796045015700.jpg',
  affEarbuds: '/src/assets/images/aff_wireless_earbuds_1796058783414.jpg',
  affMic: '/src/assets/images/aff_creator_mic_1796058784611.jpg',
  affLightbar: '/src/assets/images/aff_led_lightbar_1796058785451.jpg',
  affWatch: '/src/assets/images/aff_smart_watch_1796058784876.jpg',
};

export const GUEST_PROFILE: UserProfile = {
  id: 'guest',
  email: '',
  fullName: 'Qonaq İstifadəçi',
  username: 'qonaq',
  bio: 'PulTok sosial şəbəkəsinə xoş gəlmisiniz. Paylaşım etmək, otaqlara qoşulmaq və sikkələr toplamaq üçün hesabınıza daxil olun.',
  city: 'Bakı, Azərbaycan',
  avatarUrl: IMAGES.avatar,
  coverTheme: 'baku',
  level: 1,
  xp: 0,
  isOnline: true,
  isVip: false,
  role: 'user',
  badges: ['Qonaq'],
  interests: ['#Oyun', '#Musiqi', '#CanlıYayım', '#BakıTech'],
  socialLinks: {
    instagram: '',
    tiktok: '',
    youtube: '',
  },
  stats: {
    posts: 0,
    followers: 0,
    following: 0,
    coinsEarned: 0,
  },
  coins: 0,
  withdrawableCoins: 0,
  referralCount: 0,
  referralCoinsEarned: 0,
  joinedAt: 'Bu gün',
};

export const INITIAL_POST_REPORTS: PostReport[] = [];

export const GIFT_CATALOG: GiftDefinition[] = [
  // 1-10: Gündəlik Hədiyyələr
  { id: 'coffee', order: 1, name: 'Qəhvə', emoji: '☕', cost: 5, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'flower', order: 2, name: 'Qızılgül', emoji: '🌹', cost: 10, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'heart', order: 3, name: 'Ürək', emoji: '💖', cost: 12, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'tea', order: 4, name: 'Armudu Çay', emoji: '🫖', cost: 15, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'star', order: 5, name: 'Parlaq Ulduz', emoji: '⭐', cost: 20, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'clap', order: 6, name: 'Alqış', emoji: '👏', cost: 25, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'mic', order: 7, name: 'Mikrofon', emoji: '🎤', cost: 30, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'confetti', order: 8, name: 'Zər Yağışı', emoji: '🎉', cost: 35, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'crystal_ring', order: 9, name: 'Büllur Üzük', emoji: '💍', cost: 45, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'gold_heart', order: 10, name: 'Qızıl Ürək', emoji: '💛', cost: 50, category: 'daily', categoryLabel: 'Gündəlik' },

  // 11-30: Lüks Hədiyyələr
  { id: 'perfume', order: 11, name: 'Lüks Ətir', emoji: '🍾', cost: 60, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'gold_watch', order: 12, name: 'Qızıl Saat', emoji: '⌚', cost: 75, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'electric_guitar', order: 13, name: 'Elektro Gitara', emoji: '🎸', cost: 90, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'neon_headset', order: 14, name: 'Neon Qulaqlıq', emoji: '🎧', cost: 100, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'sport_moto', order: 15, name: 'Sport Motosiklet', emoji: '🏍️', cost: 120, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'ship', order: 16, name: 'Gəmi', emoji: '🛥️', cost: 150, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'supercar', order: 17, name: 'Qızıl İdman Avtomobili', emoji: '🏎️', cost: 180, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'crown', order: 18, name: 'Şah Tacı', emoji: '👑', cost: 200, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'helicopter', order: 19, name: 'Helikopter', emoji: '🚁', cost: 240, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'private_jet', order: 20, name: 'Şəxsi Təyyarə', emoji: '🛩️', cost: 280, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'golden_violin', order: 21, name: 'Qızıl Skripka', emoji: '🎻', cost: 300, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'crystal_trophy', order: 22, name: 'Büllur Kubok', emoji: '🏆', cost: 320, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'diamond_chest', order: 23, name: 'Almaz Sandığı', emoji: '💎', cost: 350, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'baku_towers', order: 24, name: 'Alov Qülləsi', emoji: '🌆', cost: 380, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'limousine', order: 25, name: 'Limuzin', emoji: '🚘', cost: 400, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'rocket', order: 26, name: 'Kosmik Raket', emoji: '🚀', cost: 420, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'golden_cruiser', order: 27, name: 'Qızıl Kreyser', emoji: '🚢', cost: 450, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'grand_fireworks', order: 28, name: 'Böyük Atəşfəşanlıq', emoji: '🎆', cost: 470, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'champion_medal', order: 29, name: 'Çempion Medalı', emoji: '🥇', cost: 490, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'royal_horse', order: 30, name: 'Qarabağ Atı', emoji: '🐎', cost: 500, category: 'luxury', categoryLabel: 'Lüks' },

  // 31-45: Əfsanəvi Hədiyyələr
  { id: 'phoenix', order: 31, name: 'Simurq Quşu', emoji: '🦅', cost: 600, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'golden_lion', order: 32, name: 'Qızıl Şir', emoji: '🦁', cost: 750, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'bozqurd', order: 33, name: 'Boz Qurd', emoji: '🐺', cost: 850, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'flame_rocket', order: 34, name: 'Alov Qüllələri / Raket', emoji: '🚀', cost: 1000, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'galaxy_orbit', order: 35, name: 'Qalaktika Orbiti', emoji: '🌌', cost: 1200, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'golden_dragon', order: 36, name: 'Qızıl Əjdaha', emoji: '🐉', cost: 1500, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'diamond_castle', order: 37, name: 'Almaz Qala', emoji: '🏰', cost: 1800, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'solar_flare', order: 38, name: 'Günəş Tacı', emoji: '☀️', cost: 2000, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'emerald_palace', order: 39, name: 'Zümrüd Saray', emoji: '🕌', cost: 2300, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'meteor_shower', order: 40, name: 'Meteor Yağışı', emoji: '☄️', cost: 2600, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'platinum_throne', order: 41, name: 'Platin Taxt', emoji: '⚜️', cost: 3000, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'legend_swords', order: 42, name: 'Əfsanəvi Qılınc', emoji: '⚔️', cost: 3500, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'eternal_orb', order: 43, name: 'Əbədiyyət Kürəsi', emoji: '🔮', cost: 4000, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'universe_gem', order: 44, name: 'Kainatın Ürəyi', emoji: '💠', cost: 4500, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'emperor_crown', order: 45, name: 'İmperator Tacı', emoji: '👑', cost: 5000, category: 'legendary', categoryLabel: 'Əfsanəvi' },
];

export const INITIAL_POSTS: PostItem[] = [];

export const INITIAL_TRANSACTIONS: CoinTransaction[] = [];

export const INITIAL_PLATFORM_USERS: UserProfile[] = [];

export const INITIAL_GIFT_LOGS: GiftLogItem[] = [];

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  category: string;
}

export const AZ_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: 'Azərbaycanın ən hündür memarlıq komplekslərindən olan Alov Qüllələri hansı şəhərdə yerləşir?',
    options: ['Gəncə', 'Bakı', 'Sumqayıt', 'Şəki'],
    correctIndex: 1,
    category: 'Coğrafiya',
  },
  {
    id: 2,
    question: 'Dünyanın ən böyük kompüter şəbəkəsi olan İnternetdə veb səhifələri açmaq üçün əsas hansı protokoldan istifadə olunur?',
    options: ['FTP', 'HTTPS', 'SMTP', 'SSH'],
    correctIndex: 1,
    category: 'Texnologiya',
  },
  {
    id: 3,
    question: 'Dünyanın sahəsinə görə ən böyük gölü hansıdır?',
    options: ['Baykal gölü', 'Xəzər dənizi', 'Viktoriya gölü', 'Aral gölü'],
    correctIndex: 1,
    category: 'Təbiət',
  },
  {
    id: 4,
    question: 'Şərqdə ilk opera olan "Leyli və Məcnun"un müəllifi kimdir?',
    options: ['Qara Qarayev', 'Fikrət Əmirov', 'Üzeyir Hacıbəyli', 'Niyazi'],
    correctIndex: 2,
    category: 'Mədəniyyət',
  },
  {
    id: 5,
    question: 'Şahmat taxtasında cəmi neçə xana var?',
    options: ['48', '56', '64', '72'],
    correctIndex: 2,
    category: 'Oyun',
  },
  {
    id: 6,
    question: 'Azərbaycanın mədəniyyət paytaxtı elan edilmiş şəhər hansıdır?',
    options: ['Şuşa', 'Quba', 'Lənkəran', 'Mingəçevir'],
    correctIndex: 0,
    category: 'Tarix',
  },
  {
    id: 7,
    question: 'HTML-də səhifənin əsas başlığını göstərmək üçün hansı teq istifadə olunur?',
    options: ['<p>', '<h1>', '<div>', '<span>'],
    correctIndex: 1,
    category: 'Texnologiya',
  },
  {
    id: 8,
    question: 'Günəş sistemində Yerə ən yaxın planet hansıdır?',
    options: ['Mars', 'Venera', 'Yupiter', 'Saturn'],
    correctIndex: 1,
    category: 'Elm',
  },
  {
    id: 9,
    question: 'Qobustan qayaüstü rəsmləri hansı beynəlxalq təşkilatın irs siyahısına daxildir?',
    options: ['UNICEF', 'UNESCO', 'WHO', 'FIFA'],
    correctIndex: 1,
    category: 'Tarix',
  },
  {
    id: 10,
    question: 'Bir bayt (Byte) neçə bitdən ibarətdir?',
    options: ['4 bit', '8 bit', '16 bit', '32 bit'],
    correctIndex: 1,
    category: 'Texnologiya',
  },
];

export const INITIAL_YOUTUBE_TASKS: YouTubeTask[] = [
  {
    id: 'yt-1',
    title: 'Zenflux AI Rəsmi YouTube Kanalına Abunə Ol',
    channelName: 'Zenflux AI',
    youtubeUrl: 'https://www.youtube.com/@ZenfluxAI',
    type: 'subscribe',
    rewardCoins: 15,
    durationSeconds: 5,
    createdAt: 'Bu gün',
  },
  {
    id: 'yt-2',
    title: 'Zenflux AI — Süni İntellekt və Yeni Texnologiyalar İcmalı',
    channelName: 'Zenflux AI',
    youtubeUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    type: 'watch',
    rewardCoins: 10,
    durationSeconds: 30,
    createdAt: 'Bu gün',
  },
  {
    id: 'yt-3',
    title: 'Bakı Gecə Turu və Alov Qüllələri 4K',
    channelName: 'PulTok Media',
    youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    type: 'watch',
    rewardCoins: 10,
    durationSeconds: 30,
    createdAt: 'Dünən',
  },
];

export const INITIAL_ADSENSE_CONFIG: AdSenseConfig = {
  publisherId: 'ca-pub-7306555788309091',
  feedSlotId: '4829103841',
  sidebarSlotId: '7391028475',
  enabled: true,
};

export const INITIAL_APK_CONFIG: ApkConfig = {
  apkUrl: 'https://gitlab.com/pultok-group/pultok-v2/-/raw/main/PulTok..apk?inline=false',
  version: 'v2.0',
  sizeLabel: '14.2 MB',
};

export const INITIAL_AFFILIATE_PRODUCTS: AffiliateProduct[] = [
  {
    id: 'aff-1',
    title: 'Pro ANC Simsiz Qulaqlıq (Bluetooth 5.3)',
    price: '$18.90',
    imageUrl: IMAGES.affEarbuds,
    affiliateUrl: 'https://www.temu.com/search_result.html?search_key=wireless%20earbuds',
    platform: 'Temu',
    createdAt: 'Bu gün',
  },
  {
    id: 'aff-2',
    title: 'USB-C Studiya Kondensator Mikrofonu (Yayım Üçün)',
    price: '$29.50',
    imageUrl: IMAGES.affMic,
    affiliateUrl: 'https://www.aliexpress.com/wholesale?SearchText=usb+condenser+microphone',
    platform: 'AliExpress',
    createdAt: 'Bu gün',
  },
  {
    id: 'aff-3',
    title: 'Alüminium Monitor LED İşıq Çubuğu və Masa Lampası',
    price: '$24.90',
    imageUrl: IMAGES.affLightbar,
    affiliateUrl: 'https://www.temu.com/search_result.html?search_key=monitor%20light%20bar',
    platform: 'Texnologiya',
    createdAt: 'Dünən',
  },
  {
    id: 'aff-4',
    title: 'AMOLED Ağıllı Saat (Titanium Korpus)',
    price: '$39.00',
    imageUrl: IMAGES.affWatch,
    affiliateUrl: 'https://www.aliexpress.com/wholesale?SearchText=amoled+smart+watch',
    platform: 'AliExpress',
    createdAt: 'Dünən',
  },
];

export const INITIAL_NATIVE_SPONSOR_CONFIG: NativeSponsorConfig = {
  nativeEnabled: true,
  nativeNetworkName: 'MGID / Adskeeper',
  nativeAdCode: '',
  sponsorEnabled: true,
  sponsorTitle: 'Zenflux AI · Rəsmi Texnologiya Kanalı',
  sponsorSubtitle:
    'Süni intellekt alətləri, yeni layihələr və rəqəmsal icmallar üçün Zenflux AI YouTube kanalını izləyin.',
  sponsorImageUrl: '',
  sponsorLinkUrl: 'https://www.youtube.com/@ZenfluxAI',
};

export const INITIAL_NOTIFICATION_PREFS: NotificationPreferences = {
  pushEnabled: true,
  oneSignalAppId: '',
  messages: true,
  posts: true,
  likesAndComments: true,
  follows: true,
  announcements: true,
};

export const INITIAL_ZEGOCLOUD_CONFIG: ZegoCloudConfig = {
  appId: '1609394970',
  serverSecret: 'b0771341b00bfb881c244a558802023a',
  enabled: true,
};

export const SITE_COMMISSION_RATE = 0.6;
export const CREATOR_SHARE_RATE = 0.4;
export const COINS_PER_AZN = 100;
export const MIN_WITHDRAWAL_COINS = 500;

export const VIP_MEMBERSHIP_COST = 500;
export const VIP_MEMBERSHIP_DAYS = 30;
export const LOCKED_MESSAGE_MEDIA_COST = 50;

export const CALL_RATES = {
  voice: 15,
  video: 30,
} as const;

export const COIN_PACKAGES: CoinPackage[] = [
  { id: 'pkg-100', coins: 100, aznPrice: 2, usdtPrice: 1.2 },
  { id: 'pkg-500', coins: 500, aznPrice: 9, usdtPrice: 5.3, popular: true },
  { id: 'pkg-1500', coins: 1500, aznPrice: 25, usdtPrice: 14.7 },
  { id: 'pkg-5000', coins: 5000, aznPrice: 80, usdtPrice: 47.0 },
];

export const DEFAULT_BINANCE_PAY_ID = '543306504';

export const DEFAULT_ADMIN_CARD_NUMBER = '4169 7388 0045 8912';

export const INITIAL_PAYMENT_SETTINGS: PaymentSettingsConfig = {
  m10Number: '+994773771896',
  cardNumber: DEFAULT_ADMIN_CARD_NUMBER,
  cardHolderName: 'PulTok Rəsmi Kart',
  binancePayId: DEFAULT_BINANCE_PAY_ID,
  binanceAddress: '',
  binanceNetwork: 'USDT (TRC20 / BEP20)',
};

export const INITIAL_FOLLOWING_IDS: string[] = [];
export const INITIAL_FOLLOWER_IDS: string[] = [];

export const INITIAL_DIRECT_MESSAGES: DirectMessage[] = [];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [];

export const INITIAL_SUPPORT_MESSAGES: SupportMessage[] = [];

export const INITIAL_PUBLIC_STORIES: StoryItem[] = [];

export const INITIAL_LIVE_ROOMS: LiveRoom[] = [];

