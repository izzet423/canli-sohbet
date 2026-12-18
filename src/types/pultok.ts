export type MainTab = 'home' | 'search' | 'rooms' | 'inbox' | 'notifications' | 'profile';

export type GiftCategory = 'daily' | 'luxury' | 'legendary';

export interface GiftDefinition {
  id: string;
  order: number;
  name: string;
  emoji: string;
  cost: number;
  category: GiftCategory;
  categoryLabel: 'Gündəlik' | 'Lüks' | 'Əfsanəvi';
}

export interface GiftCelebrationEvent {
  id: string;
  senderName: string;
  creatorName: string;
  gift: GiftDefinition;
  isPreview?: boolean;
}

export type UserRole = 'owner' | 'superadmin' | 'admin' | 'user';

export interface ProfileSocialLinks {
  instagram?: string;
  tiktok?: string;
  youtube?: string;
  website?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  coverUrl?: string;
  socialLinks?: ProfileSocialLinks;
  coins: number;
  silverCoins: number;
  withdrawableCoins: number;
  withdrawableAzn?: number;
  diamonds: number;
  followersCount: number;
  followingCount: number;
  likesCount: number;
  isVip: boolean;
  isOnline: boolean;
  role?: UserRole;
  isBanned?: boolean;
  countryCode?: string;
  countryFlag?: string;
  phoneNumber?: string;
}

export interface FeedComment {
  id: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string;
  text: string;
  audioUrl?: string;
  gifUrl?: string;
  audioDurationSec?: number;
  createdAt: string;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string;
  caption: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  posterUrl?: string;
  audioTitle: string;
  originalAudioUrl?: string;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  sharesCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  likedByIds?: string[];
  comments: FeedComment[];
  createdAt: string;
}

export interface StoryItem {
  id: string;
  userId: string;
  userName: string;
  username: string;
  avatarUrl: string;
  noteText: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  isOnline: boolean;
  createdAt: string;
}

export interface VoiceSeat {
  seatNumber: number;
  occupantId?: string;
  occupantName?: string;
  occupantAvatarUrl?: string;
  isMuted: boolean;
  isCameraOn?: boolean;
  isHost?: boolean;
}

export type VoiceRoomTheme =
  | 'gold_palace'
  | 'neon_night'
  | 'ruby_vip'
  | 'emerald_night';

export interface PkBattleState {
  active: boolean;
  mode?: 'voice' | 'video';
  startedAtMs: number;
  durationSec: number;
  seat1Score: number;
  seat2Score: number;
  leftName?: string;
  rightName?: string;
  leftAvatar?: string;
  rightAvatar?: string;
  rightUserId?: string;
  winnerSide?: 'red' | 'blue' | 'draw';
  winnerName?: string;
  endedAtMs?: number;
}

export interface RoomChatMessage {
  id: string;
  senderName: string;
  senderAvatarUrl?: string;
  text: string;
  type: 'chat' | 'system' | 'gift';
  giftEmoji?: string;
  createdAt: string;
}

export interface VoiceRoom {
  id: string;
  title: string;
  coverUrl: string;
  countryFlag: string;
  countryName: string;
  category: string;
  ownerId: string;
  ownerName: string;
  ownerAvatarUrl: string;
  participantCount: number;
  seats: VoiceSeat[];
  messages: RoomChatMessage[];
  theme?: VoiceRoomTheme;
  musicUrl?: string;
  musicTitle?: string;
  musicLang?: 'az' | 'tr' | 'ru' | 'custom';
  pkState?: PkBattleState;
  isPrivate?: boolean;
  roomPin?: string;
}

export interface LiveStreamRoom {
  id: string;
  title: string;
  hostId: string;
  hostName: string;
  hostUsername: string;
  hostAvatarUrl: string;
  coverUrl: string;
  viewerCount: number;
  totalDiamonds: number;
  isHostSelf?: boolean;
  messages: RoomChatMessage[];
  pkState?: PkBattleState;
}

export interface InboxFriend {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  isOnline: boolean;
  noteText: string;
  lastSeen: string;
  countryFlag?: string;
}

export interface InboxNotification {
  id: string;
  userId?: string;
  actorId?: string;
  actorName?: string;
  actorAvatarUrl?: string;
  type: 'like' | 'comment' | 'follow' | 'gift' | 'bookmark' | 'share' | 'live' | 'system';
  title: string;
  body: string;
  postId?: string;
  timeLabel: string;
  unread: boolean;
}

export interface DirectChatMessage {
  id: string;
  senderId: string;
  text: string;
  mediaType: 'text' | 'image' | 'video' | 'audio' | 'gift' | 'post_share';
  mediaUrl?: string;
  audioDurationSec?: number;
  giftEmoji?: string;
  giftName?: string;
  giftCost?: number;
  isEdited?: boolean;
  sharedPostId?: string;
  sharedPostPreview?: {
    authorName: string;
    caption: string;
    mediaUrl: string;
    mediaType: 'image' | 'video';
  };
  createdAt: string;
  createdAtMs?: number;
  isRead: boolean;
}

export interface ChatThread {
  friendId: string;
  unreadCount: number;
  messages: DirectChatMessage[];
}

export type PaymentMethod = 'm10' | 'binance' | 'bank_card';
export type PaymentRegion = 'az' | 'global';
export type PaymentChannel = 'm10' | 'card_to_card' | 'binance_pay' | 'usdt_crypto';

export interface CoinPackage {
  id: string;
  coins: number;
  aznPrice: number;
  usdtPrice: number;
  popular?: boolean;
}

export interface PaymentSettingsConfig {
  m10Number: string;
  cardNumber?: string;
  cardHolderName?: string;
  whatsappNumber?: string;
  telegramUsername?: string;
  telegramChannel?: string;
  telegramBotToken?: string;
  telegramAdminChatId?: string;
  binancePayId?: string;
  binanceAddress: string;
  binanceNetwork: string;
}

export interface PaymentReceiptRequest {
  id: string;
  userId: string;
  userName: string;
  userUsername: string;
  packageCoins: number;
  amountAzn: number;
  amountUsd?: number;
  method: PaymentMethod;
  paymentChannel?: PaymentChannel;
  transactionId: string;
  normalizedTxId: string;
  receiptUrl?: string;
  sourceTable?: 'payment_receipts' | 'coin_orders';
  senderNote?: string;
  status: 'Gözləmədə' | 'Təsdiqləndi' | 'Rədd edildi';
  createdAt: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  userUsername: string;
  amountCoins: number;
  amountAzn: number;
  method: PaymentMethod;
  destination: string;
  status: 'Gözləmədə' | 'Ödənildi' | 'Rədd edildi';
  createdAt: string;
}

export interface ZegoCloudConfig {
  appId: string;
  serverSecret: string;
  enabled: boolean;
}

export interface SiteSettings {
  siteName: string;
  announcementBanner: string;
  siteRules: string;
}

export interface GiftLogEntry {
  id: string;
  senderName: string;
  recipientName: string;
  giftName: string;
  giftEmoji: string;
  cost: number;
  location: string;
  createdAt: string;
}

export interface PostReportItem {
  id: string;
  postId: string;
  postCaption: string;
  reason: string;
  reporterName: string;
  status: 'Açıq' | 'Həll edildi';
  createdAt: string;
}

export interface UserReportItem {
  id: string;
  reporterId: string;
  reporterName: string;
  reportedUserId: string;
  reportedUserName: string;
  reportedUserUsername?: string;
  reason: 'Spam' | 'Təhqir' | 'Saxta profil' | 'Digər' | string;
  details?: string;
  status: 'Açıq' | 'Həll edildi';
  createdAt: string;
}

export interface SupportMessageItem {
  id: string;
  userName: string;
  subject: string;
  message: string;
  status: 'Yeni' | 'Cavablandı';
  createdAt: string;
}

export interface YouTubeTaskItem {
  id: string;
  title: string;
  url: string;
  channelHandle?: string;
  rewardCoins: number;
  active: boolean;
}

export interface AffiliateProductItem {
  id: string;
  title: string;
  url: string;
  commissionLabel: string;
}

export interface PlatformIntegrationsConfig {
  adSenseClientId: string;
  adSenseEnabled: boolean;
  apkDownloadUrl: string;
  apkVersion: string;
  nativeSponsorTitle: string;
  nativeSponsorUrl: string;
  nativeSponsorActive: boolean;
  oneSignalAppId: string;
}

