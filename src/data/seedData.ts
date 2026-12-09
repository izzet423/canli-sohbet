import type {
  ChatThread,
  CoinPackage,
  FeedPost,
  GiftDefinition,
  InboxFriend,
  InboxNotification,
  LiveStreamRoom,
  PaymentSettingsConfig,
  SiteSettings,
  UserProfile,
  VoiceRoom,
} from '../types/pultok';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'PulTok',
  announcementBanner:
    'Xoş gəldiniz! Canlı yayımlarda və səsli otaqlarda hədiyyələr göndərərək reytinqdə yüksəlin ✨',
  siteRules:
    '1. Qarşılıqlı hörmət qaydalarına əməl edin.\n2. Spam, reklam və təhqiramiz paylaşımlar qadağandır.\n3. Qazanılan sikkələr minimum 500 sikkə olduqda çıxarıla bilər.',
};

export const ASSETS = {
  vipAvatar: '/src/assets/images/pultok_vip_avatar_1796045013334.jpg',
  coverBaku: '/src/assets/images/pultok_cover_baku_1796045013063.jpg',
  feedNightDrive: '/src/assets/images/feed_baku_night_drive_1796824091401.jpg',
  feedMusicStage: '/src/assets/images/feed_azeri_music_stage_1796824091295.jpg',
  avatarLeyla: '/src/assets/images/creator_portrait_leyla_1796824095894.jpg',
  avatarMurad: '/src/assets/images/creator_portrait_murad_1796824093382.jpg',
  avatarNarmin: '/src/assets/images/creator_portrait_narmin_1796824091838.jpg',
  postGaming: '/src/assets/images/pultok_post_gaming_1796045014330.jpg',
  postMusic: '/src/assets/images/pultok_post_music_1796045014426.jpg',
  postStream: '/src/assets/images/pultok_post_stream_1796045015700.jpg',
  roomBakuNight: '/src/assets/images/room_bg_baku_night_1796317992956.jpg',
  roomNeonParty: '/src/assets/images/room_bg_neon_party_1796317992417.jpg',
  roomRomanticCoast: '/src/assets/images/room_bg_romantic_coast_1796317993988.jpg',
  roomRoyalPalace: '/src/assets/images/room_bg_royal_palace_1796317993484.jpg',
  roomVipLounge: '/src/assets/images/room_bg_vip_lounge_1796317993980.jpg',
};

export const COINS_PER_AZN = 100;
export const MIN_WITHDRAWAL_COINS = 500;
export const DEFAULT_ADMIN_CARD_NUMBER = '4169 7388 0045 8912';

export const COIN_PACKAGES: CoinPackage[] = [
  { id: 'pkg-100', coins: 100, aznPrice: 2, usdtPrice: 1.2 },
  { id: 'pkg-500', coins: 500, aznPrice: 9, usdtPrice: 5.3, popular: true },
  { id: 'pkg-1500', coins: 1500, aznPrice: 25, usdtPrice: 14.7 },
  { id: 'pkg-5000', coins: 5000, aznPrice: 80, usdtPrice: 47.0 },
];

export const INITIAL_PAYMENT_SETTINGS: PaymentSettingsConfig = {
  m10Number: '+994773771896',
  cardNumber: DEFAULT_ADMIN_CARD_NUMBER,
  cardHolderName: 'PulTok Rəsmi Kart',
  binancePayId: '543306504',
  binanceAddress: '',
  binanceNetwork: 'USDT (TRC20 / BEP20)',
};

export const GIFT_CATALOG: GiftDefinition[] = [
  { id: 'flower', order: 1, name: 'Qızılgül', emoji: '🌹', cost: 10, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'coffee', order: 2, name: 'Qəhvə', emoji: '☕', cost: 15, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'heart', order: 3, name: 'Ürək', emoji: '💖', cost: 50, category: 'daily', categoryLabel: 'Gündəlik' },
  { id: 'mic', order: 4, name: 'Mikrofon', emoji: '🎤', cost: 80, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'crown', order: 5, name: 'Qızıl Tac', emoji: '👑', cost: 200, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'supercar', order: 6, name: 'İdman Maşını', emoji: '🏎️', cost: 500, category: 'luxury', categoryLabel: 'Lüks' },
  { id: 'baku_towers', order: 7, name: 'Alov Qülləsi', emoji: '🌆', cost: 1000, category: 'legendary', categoryLabel: 'Əfsanəvi' },
  { id: 'dragon', order: 8, name: 'Qızıl Əjdaha', emoji: '🐉', cost: 1500, category: 'legendary', categoryLabel: 'Əfsanəvi' },
];

export const OWNER_EMAIL = 'izzetnovruzov898@gmail.com';

export const DEFAULT_USER_PROFILE: UserProfile = {
  id: 'user_izzet_1',
  email: OWNER_EMAIL,
  fullName: 'İzzət Novruzov',
  username: 'izzet_baku',
  bio: 'Bakıdan canlı yayımlar, musiqi və yeni dostluqlar ✨',
  avatarUrl: ASSETS.vipAvatar,
  coins: 1000,
  withdrawableCoins: 1500,
  diamonds: 420,
  followersCount: 1240,
  followingCount: 186,
  likesCount: 18400,
  isVip: true,
  isOnline: true,
  role: 'owner',
  isBanned: false,
};

export const INITIAL_PLATFORM_USERS: UserProfile[] = [
  DEFAULT_USER_PROFILE,
  {
    id: 'creator_leyla',
    email: 'leyla@pultok.az',
    fullName: 'Leyla Əliyeva',
    username: 'leyla_vibes',
    bio: 'Bakı həyat tərzi və canlı sual-cavab yayımları ✨',
    avatarUrl: ASSETS.avatarLeyla,
    coins: 850,
    withdrawableCoins: 400,
    diamonds: 1280,
    followersCount: 3420,
    followingCount: 120,
    likesCount: 24500,
    isVip: true,
    isOnline: true,
    role: 'user',
    isBanned: false,
  },
  {
    id: 'creator_murad',
    email: 'murad@pultok.az',
    fullName: 'Murad DJ',
    username: 'murad_music',
    bio: 'DJ Setlər & Akustik sessiyalar 🎧',
    avatarUrl: ASSETS.avatarMurad,
    coins: 1450,
    withdrawableCoins: 900,
    diamonds: 2450,
    followersCount: 5180,
    followingCount: 95,
    likesCount: 31200,
    isVip: true,
    isOnline: true,
    role: 'admin',
    isBanned: false,
  },
  {
    id: 'creator_narmin',
    email: 'narmin@pultok.az',
    fullName: 'Nərmin Vokal',
    username: 'narmin_voice',
    bio: 'Canlı vokal və Xəzər axşamları 🎤',
    avatarUrl: ASSETS.avatarNarmin,
    coins: 620,
    withdrawableCoins: 300,
    diamonds: 980,
    followersCount: 2890,
    followingCount: 140,
    likesCount: 19800,
    isVip: false,
    isOnline: true,
    role: 'user',
    isBanned: false,
  },
  {
    id: 'creator_tural',
    email: 'tural@pultok.az',
    fullName: 'Tural GG',
    username: 'tural_gg',
    bio: 'Esport və turnir yayımları 🎮',
    avatarUrl: ASSETS.postGaming,
    coins: 410,
    withdrawableCoins: 150,
    diamonds: 320,
    followersCount: 980,
    followingCount: 210,
    likesCount: 7600,
    isVip: false,
    isOnline: false,
    role: 'user',
    isBanned: false,
  },
];

export const INITIAL_FEED_POSTS: FeedPost[] = [
  {
    id: 'post_1',
    authorId: 'creator_elvin',
    authorName: 'Elvin Bakı',
    authorUsername: 'elvin_baku',
    authorAvatarUrl: ASSETS.avatarMurad,
    caption: 'Gecə yarısı Bulvar boyunca Alov Qüllələrinin işığında sürüş 🌃🔥 #BakıGecəsi #PulTok',
    mediaType: 'image',
    mediaUrl: ASSETS.feedNightDrive,
    audioTitle: 'Orijinal Səs · Bakı Gecə Miksi (Remix)',
    likesCount: 4820,
    commentsCount: 3,
    bookmarksCount: 642,
    sharesCount: 194,
    isLiked: false,
    isBookmarked: false,
    comments: [
      {
        id: 'c1',
        authorName: 'Leyla Əliyeva',
        authorUsername: 'leyla_vibes',
        authorAvatarUrl: ASSETS.avatarLeyla,
        text: 'Bakı gecələri həqiqətən möhtəşəm görünür!',
        createdAt: '14 dəq əvvəl',
      },
      {
        id: 'c2',
        authorName: 'Nərmin Səs',
        authorUsername: 'narmin_voice',
        authorAvatarUrl: ASSETS.avatarNarmin,
        text: 'Musiqi seçimi super uyğunlaşıb 👏',
        createdAt: '8 dəq əvvəl',
      },
    ],
    createdAt: '2 saat əvvəl',
  },
  {
    id: 'post_2',
    authorId: 'creator_murad',
    authorName: 'Murad Akustik',
    authorUsername: 'murad_music',
    authorAvatarUrl: ASSETS.avatarMurad,
    caption: 'Bu axşam saat 22:00-da Səsli Otaqda canlı akustik gitar ifası olacaq 🎸✨',
    mediaType: 'image',
    mediaUrl: ASSETS.feedMusicStage,
    audioTitle: 'Murad Live · Akustik Sessiya #12',
    likesCount: 3190,
    commentsCount: 2,
    bookmarksCount: 418,
    sharesCount: 95,
    isLiked: true,
    isBookmarked: false,
    comments: [
      {
        id: 'c3',
        authorName: 'Tural GG',
        authorUsername: 'tural_gg',
        authorAvatarUrl: ASSETS.vipAvatar,
        text: 'Axşam mütləq qoşulacağam qardaş!',
        createdAt: '22 dəq əvvəl',
      },
    ],
    createdAt: '4 saat əvvəl',
  },
  {
    id: 'post_3',
    authorId: 'creator_narmin',
    authorName: 'Nərmin Vokal',
    authorUsername: 'narmin_voice',
    authorAvatarUrl: ASSETS.avatarNarmin,
    caption: 'Xəzərə baxan terrasda gün batımı və yeni mahnımızdan kiçik parça 🎤🌅',
    mediaType: 'image',
    mediaUrl: ASSETS.avatarNarmin,
    audioTitle: 'Nərmin · Xəzər Axşamı (Demo)',
    likesCount: 6410,
    commentsCount: 2,
    bookmarksCount: 910,
    sharesCount: 312,
    isLiked: false,
    isBookmarked: true,
    comments: [
      {
        id: 'c4',
        authorName: 'Leyla Əliyeva',
        authorUsername: 'leyla_vibes',
        authorAvatarUrl: ASSETS.avatarLeyla,
        text: 'Səsinə qüvvət, möhtəşəm atmosfer 💖',
        createdAt: '41 dəq əvvəl',
      },
    ],
    createdAt: '6 saat əvvəl',
  },
  {
    id: 'post_4',
    authorId: 'creator_leyla',
    authorName: 'Leyla Vibes',
    authorUsername: 'leyla_vibes',
    authorAvatarUrl: ASSETS.avatarLeyla,
    caption: 'İçərişəhər səhər qəhvəsi və yeni layihə planları ☕✨ Siz hansı mövzuda canlı yayım istərdiniz?',
    mediaType: 'image',
    mediaUrl: ASSETS.postStream,
    audioTitle: 'Lo-Fi Sabah · Bakı Chill Beats',
    likesCount: 2840,
    commentsCount: 1,
    bookmarksCount: 305,
    sharesCount: 67,
    isLiked: false,
    isBookmarked: false,
    comments: [],
    createdAt: 'Dünən',
  },
  {
    id: 'post_5',
    authorId: 'creator_tural',
    authorName: 'Tural Gaming',
    authorUsername: 'tural_gg',
    authorAvatarUrl: ASSETS.postGaming,
    caption: 'Turnir finalı az sonra Canlı Yayım bölməsində başlayır! Kimlər burdadır? 🎮🏆',
    mediaType: 'image',
    mediaUrl: ASSETS.postGaming,
    audioTitle: 'Esport Arena · Synthwave Beat',
    likesCount: 1950,
    commentsCount: 1,
    bookmarksCount: 188,
    sharesCount: 54,
    isLiked: false,
    isBookmarked: false,
    comments: [],
    createdAt: 'Dünən',
  },
];

function buildEightSeats(
  hostId: string,
  hostName: string,
  hostAvatar: string,
  guests: { seat: number; id: string; name: string; avatar: string; muted?: boolean }[]
) {
  return Array.from({ length: 8 }, (_, idx) => {
    const seatNumber = idx + 1;
    if (seatNumber === 1) {
      return {
        seatNumber: 1,
        occupantId: hostId,
        occupantName: hostName,
        occupantAvatarUrl: hostAvatar,
        isMuted: false,
        isHost: true,
      };
    }
    const g = guests.find((item) => item.seat === seatNumber);
    if (g) {
      return {
        seatNumber,
        occupantId: g.id,
        occupantName: g.name,
        occupantAvatarUrl: g.avatar,
        isMuted: Boolean(g.muted),
        isHost: false,
      };
    }
    return {
      seatNumber,
      isMuted: true,
      isHost: false,
    };
  });
}

export const INITIAL_VOICE_ROOMS: VoiceRoom[] = [
  {
    id: 'voice_baku_1',
    title: 'Bakı Gecə Söhbəti & Tanışlıq',
    coverUrl: ASSETS.roomBakuNight,
    countryFlag: '🇦🇿',
    countryName: 'Azərbaycan',
    category: 'Söhbət',
    ownerId: 'creator_leyla',
    ownerName: 'Leyla',
    ownerAvatarUrl: ASSETS.avatarLeyla,
    participantCount: 18,
    seats: buildEightSeats('creator_leyla', 'Leyla', ASSETS.avatarLeyla, [
      { seat: 2, id: 'creator_murad', name: 'Murad', avatar: ASSETS.avatarMurad, muted: false },
      { seat: 3, id: 'creator_narmin', name: 'Nərmin', avatar: ASSETS.avatarNarmin, muted: true },
      { seat: 5, id: 'guest_kamran', name: 'Kamran', avatar: ASSETS.vipAvatar, muted: false },
    ]),
    messages: [
      {
        id: 'vm_1',
        senderName: 'Sistem',
        text: 'Bakı Gecə Söhbəti otağına xoş gəlmisiniz! Boş oturacağa toxunub danışa bilərsiniz.',
        type: 'system',
        createdAt: 'İndi',
      },
      {
        id: 'vm_2',
        senderName: 'Murad',
        senderAvatarUrl: ASSETS.avatarMurad,
        text: 'Axşamınız xeyir dostlar, necəsiniz?',
        type: 'chat',
        createdAt: '2 dəq',
      },
    ],
  },
  {
    id: 'voice_music_2',
    title: 'Akustik Musiqi & Karaoke',
    coverUrl: ASSETS.roomNeonParty,
    countryFlag: '🇦🇿',
    countryName: 'Azərbaycan',
    category: 'Musiqi',
    ownerId: 'creator_murad',
    ownerName: 'Murad DJ',
    ownerAvatarUrl: ASSETS.avatarMurad,
    participantCount: 27,
    seats: buildEightSeats('creator_murad', 'Murad DJ', ASSETS.avatarMurad, [
      { seat: 2, id: 'creator_narmin', name: 'Nərmin', avatar: ASSETS.avatarNarmin, muted: false },
      { seat: 4, id: 'guest_ayla', name: 'Ayla', avatar: ASSETS.avatarLeyla, muted: true },
    ]),
    messages: [
      {
        id: 'vm_3',
        senderName: 'Sistem',
        text: 'Karaoke növbəsi açıqdır. Mikrofon götürmək üçün boş yerə klikləyin.',
        type: 'system',
        createdAt: 'İndi',
      },
    ],
  },
  {
    id: 'voice_tr_3',
    title: 'İstanbul · Bakı Qardaşlıq Otağı',
    coverUrl: ASSETS.roomVipLounge,
    countryFlag: '🇹🇷',
    countryName: 'Türkiyə',
    category: 'Dostluq',
    ownerId: 'creator_narmin',
    ownerName: 'Nərmin',
    ownerAvatarUrl: ASSETS.avatarNarmin,
    participantCount: 34,
    seats: buildEightSeats('creator_narmin', 'Nərmin', ASSETS.avatarNarmin, [
      { seat: 3, id: 'guest_emre', name: 'Emre', avatar: ASSETS.avatarMurad, muted: false },
    ]),
    messages: [
      {
        id: 'vm_4',
        senderName: 'Emre',
        senderAvatarUrl: ASSETS.avatarMurad,
        text: 'Bakü’ye sevgiler! Harika bir yayın oluyor.',
        type: 'chat',
        createdAt: '1 dəq',
      },
    ],
  },
  {
    id: 'voice_vip_4',
    title: 'VIP Kral Masası & Oyun',
    coverUrl: ASSETS.roomRoyalPalace,
    countryFlag: '🇦🇿',
    countryName: 'Azərbaycan',
    category: 'VIP',
    ownerId: 'creator_tural',
    ownerName: 'Tural',
    ownerAvatarUrl: ASSETS.vipAvatar,
    participantCount: 15,
    seats: buildEightSeats('creator_tural', 'Tural', ASSETS.vipAvatar, [
      { seat: 2, id: 'creator_leyla', name: 'Leyla', avatar: ASSETS.avatarLeyla, muted: false },
    ]),
    messages: [
      {
        id: 'vm_5',
        senderName: 'Sistem',
        text: 'VIP Masada hədiyyə göndərərək xal toplayın.',
        type: 'system',
        createdAt: 'İndi',
      },
    ],
  },
];

export const INITIAL_LIVE_STREAMS: LiveStreamRoom[] = [
  {
    id: 'live_leyla_1',
    title: 'Bakıdan Canlı Sual-Cavab & Musiqi ✨',
    hostId: 'creator_leyla',
    hostName: 'Leyla Əliyeva',
    hostUsername: 'leyla_vibes',
    hostAvatarUrl: ASSETS.avatarLeyla,
    coverUrl: ASSETS.avatarLeyla,
    viewerCount: 342,
    totalDiamonds: 1280,
    messages: [
      {
        id: 'lm_1',
        senderName: 'Sistem',
        text: 'Canlı yayıma xoş gəldiniz! Xoş söhbətlər və hörmət qaydalarına əməl edin.',
        type: 'system',
        createdAt: 'İndi',
      },
      {
        id: 'lm_2',
        senderName: 'Murad',
        text: 'Salam Leyla! Çox gözəl yayım gedir 🔥',
        type: 'chat',
        createdAt: 'İndi',
      },
      {
        id: 'lm_3',
        senderName: 'Nərmin',
        text: 'Qızılgül göndərdi',
        type: 'gift',
        giftEmoji: '🌹',
        createdAt: 'İndi',
      },
    ],
  },
  {
    id: 'live_murad_2',
    title: 'Canlı DJ Set & Neon Party 🎧',
    hostId: 'creator_murad',
    hostName: 'Murad DJ',
    hostUsername: 'murad_music',
    hostAvatarUrl: ASSETS.avatarMurad,
    coverUrl: ASSETS.feedMusicStage,
    viewerCount: 518,
    totalDiamonds: 2450,
    messages: [
      {
        id: 'lm_4',
        senderName: 'Sistem',
        text: 'DJ Set canlı efirdədir!',
        type: 'system',
        createdAt: 'İndi',
      },
      {
        id: 'lm_5',
        senderName: 'Tural',
        text: 'Bu trekin adı nədir?',
        type: 'chat',
        createdAt: 'İndi',
      },
    ],
  },
  {
    id: 'live_narmin_3',
    title: 'Xəzər Terrasında Canlı Akustik 🎤',
    hostId: 'creator_narmin',
    hostName: 'Nərmin Vokal',
    hostUsername: 'narmin_voice',
    hostAvatarUrl: ASSETS.avatarNarmin,
    coverUrl: ASSETS.avatarNarmin,
    viewerCount: 289,
    totalDiamonds: 980,
    messages: [
      {
        id: 'lm_6',
        senderName: 'Leyla',
        text: 'Əla ifa edirsiniz! 👏',
        type: 'chat',
        createdAt: 'İndi',
      },
    ],
  },
  {
    id: 'live_baku_4',
    title: 'Alov Qüllələri Gecə Gəzintisi 🌃',
    hostId: 'creator_elvin',
    hostName: 'Elvin Bakı',
    hostUsername: 'elvin_baku',
    hostAvatarUrl: ASSETS.vipAvatar,
    coverUrl: ASSETS.feedNightDrive,
    viewerCount: 194,
    totalDiamonds: 640,
    messages: [
      {
        id: 'lm_7',
        senderName: 'Sistem',
        text: 'Bakı gecə turu canlı yayımda.',
        type: 'system',
        createdAt: 'İndi',
      },
    ],
  },
];

export const INITIAL_INBOX_FRIENDS: InboxFriend[] = [
  {
    id: 'creator_leyla',
    name: 'Leyla Əliyeva',
    username: 'leyla_vibes',
    avatarUrl: ASSETS.avatarLeyla,
    isOnline: true,
    noteText: 'Canlıdayam ✨',
    lastSeen: 'Onlayn',
  },
  {
    id: 'creator_murad',
    name: 'Murad DJ',
    username: 'murad_music',
    avatarUrl: ASSETS.avatarMurad,
    isOnline: true,
    noteText: 'Yeni miks 🎧',
    lastSeen: 'Onlayn',
  },
  {
    id: 'creator_narmin',
    name: 'Nərmin Vokal',
    username: 'narmin_voice',
    avatarUrl: ASSETS.avatarNarmin,
    isOnline: true,
    noteText: 'Mahnı oxuyuram 🎤',
    lastSeen: 'Onlayn',
  },
  {
    id: 'creator_tural',
    name: 'Tural GG',
    username: 'tural_gg',
    avatarUrl: ASSETS.postGaming,
    isOnline: false,
    noteText: 'Turnir axşam 🏆',
    lastSeen: '15 dəq əvvəl',
  },
  {
    id: 'creator_elvin',
    name: 'Elvin Bakı',
    username: 'elvin_baku',
    avatarUrl: ASSETS.vipAvatar,
    isOnline: true,
    noteText: 'Bulvarda 🌃',
    lastSeen: 'Onlayn',
  },
];

export const INITIAL_INBOX_NOTIFICATIONS: InboxNotification[] = [
  {
    id: 'notif_1',
    type: 'like',
    title: 'Yeni Bəyənmələr',
    body: 'Leyla və 14 nəfər paylaşımını bəyəndi',
    timeLabel: '5 dəq',
    unread: true,
  },
  {
    id: 'notif_2',
    type: 'follow',
    title: 'Yeni İzləyicilər',
    body: '@narmin_voice səni izləməyə başladı',
    timeLabel: '18 dəq',
    unread: true,
  },
  {
    id: 'notif_3',
    type: 'gift',
    title: 'Hədiyyə və Sistem',
    body: 'Xoş gəldin bonusu: +1000 Sikkə aktivdir',
    timeLabel: 'Bu gün',
    unread: false,
  },
];

export const INITIAL_CHAT_THREADS: ChatThread[] = [
  {
    friendId: 'creator_leyla',
    unreadCount: 2,
    messages: [
      {
        id: 'dm_1',
        senderId: 'creator_leyla',
        text: 'Salam! Bu axşam səsli otağa gələcəksən?',
        mediaType: 'text',
        createdAt: '20:14',
        isRead: false,
      },
      {
        id: 'dm_2',
        senderId: 'creator_leyla',
        text: 'Hamı səni gözləyir ✨',
        mediaType: 'text',
        createdAt: '20:15',
        isRead: false,
      },
    ],
  },
  {
    friendId: 'creator_murad',
    unreadCount: 1,
    messages: [
      {
        id: 'dm_3',
        senderId: 'creator_murad',
        text: 'Yeni treki dinlədin? Fikrini yazarsan 🎧',
        mediaType: 'text',
        createdAt: '19:40',
        isRead: false,
      },
    ],
  },
  {
    friendId: 'creator_narmin',
    unreadCount: 0,
    messages: [
      {
        id: 'dm_4',
        senderId: 'user_izzet_1',
        text: 'Canlı ifa əla idi, uğurlar!',
        mediaType: 'text',
        createdAt: '17:20',
        isRead: true,
      },
      {
        id: 'dm_5',
        senderId: 'creator_narmin',
        text: 'Çox təşəkkür edirəm! 💖',
        mediaType: 'text',
        createdAt: '17:22',
        isRead: true,
      },
    ],
  },
  {
    friendId: 'creator_tural',
    unreadCount: 0,
    messages: [
      {
        id: 'dm_6',
        senderId: 'creator_tural',
        text: 'Axşam 21:00-da oyuna giririk!',
        mediaType: 'text',
        createdAt: 'Dünən',
        isRead: true,
      },
    ],
  },
];

export const INITIAL_GIFT_LOGS = [
  {
    id: 'glog_1',
    senderName: 'İzzət Novruzov',
    recipientName: 'Leyla Əliyeva',
    giftName: 'Qızılgül',
    giftEmoji: '🌹',
    cost: 10,
    location: 'Canlı Yayım',
    createdAt: '15 dəq əvvəl',
  },
  {
    id: 'glog_2',
    senderName: 'Murad DJ',
    recipientName: 'Nərmin Vokal',
    giftName: 'Qızıl Tac',
    giftEmoji: '👑',
    cost: 200,
    location: 'Səsli Otaq',
    createdAt: '40 dəq əvvəl',
  },
];

export const INITIAL_POST_REPORTS = [
  {
    id: 'rep_1',
    postId: 'post_1',
    postCaption: 'Gecə yarısı Bulvar boyunca...',
    reason: 'Reklam şübhəsi',
    reporterName: 'Tural GG',
    status: 'Açıq' as const,
    createdAt: '1 saat əvvəl',
  },
];

export const INITIAL_SUPPORT_MESSAGES = [
  {
    id: 'sup_1',
    userName: 'Nərmin Vokal',
    subject: 'Çıxarış sorğusu haqqında',
    message: 'Salam, m10 ilə çıxarış nə qədər müddətə köçürülür?',
    status: 'Yeni' as const,
    createdAt: '30 dəq əvvəl',
  },
];

export const INITIAL_YOUTUBE_TASKS = [
  {
    id: 'yt_1',
    title: 'PulTok Rəsmi Kanalına Abunə Ol',
    url: 'https://youtube.com',
    rewardCoins: 100,
    active: true,
  },
];

export const INITIAL_AFFILIATE_PRODUCTS = [
  {
    id: 'aff_1',
    title: 'Studio Mikrofon RGB Pro',
    url: 'https://example.com/mic',
    commissionLabel: '12% Komissiya',
  },
];

export const INITIAL_INTEGRATIONS_CONFIG = {
  adSenseClientId: '',
  adSenseEnabled: false,
  apkDownloadUrl: '',
  apkVersion: '1.0.0',
  nativeSponsorTitle: 'PulTok VIP Tərəfdaş',
  nativeSponsorUrl: '',
  nativeSponsorActive: false,
  oneSignalAppId: '',
};

