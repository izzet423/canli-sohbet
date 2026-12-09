export type AppTab =
  | 'discover'
  | 'rooms'
  | 'profile'
  | 'tasks'
  | 'games'
  | 'leaderboard'
  | 'recommendations'
  | 'admin';

export type ProfileContentTab = 'posts' | 'shorts' | 'live' | 'about';

export type CoverThemeId = 'baku' | 'indigo' | 'amber' | 'emerald' | 'crimson';

export interface SocialLinks {
  instagram: string;
  tiktok: string;
  youtube: string;
  __following_ids?: string;
}

export interface PostComment {
  id: string;
  authorName: string;
  authorUsername: string;
  text: string;
  createdAt: string;
}

export type UserRole = 'owner' | 'admin' | 'user';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  username: string;
  bio: string;
  city: string;
  avatarUrl: string;
  coverTheme: CoverThemeId;
  level: number;
  xp: number;
  isOnline: boolean;
  lastSeen?: string;
  isVip: boolean;
  vipExpiresAt?: string;
  role?: UserRole;
  isSuspended?: boolean;
  badges: string[];
  interests: string[];
  socialLinks: SocialLinks;
  stats: {
    posts: number;
    followers: number;
    following: number;
    coinsEarned: number;
  };
  coins: number;
  withdrawableCoins?: number;
  diamonds?: number;
  totalCoinsSpent?: number;
  referralCount: number;
  referralCoinsEarned: number;
  birthDate?: string;
  joinedAt: string;
}

export type LegalModalTopic = 'terms' | 'privacy' | 'contact';

export interface PostReport {
  id: string;
  postId: string;
  postTitle: string;
  postAuthorName: string;
  postAuthorUsername: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  status: 'Gözləmədə' | 'Silindi' | 'Rədd edildi';
  createdAt: string;
}

export type StudioFilterId = 'natural' | 'bright' | 'cinema' | 'night' | 'retro';

export interface PostItem {
  id: string;
  authorId?: string;
  authorName?: string;
  authorUsername?: string;
  authorAvatarUrl?: string;
  authorIsVip?: boolean;
  type: 'post' | 'short' | 'live';
  mediaKind?: 'image' | 'video' | 'text';
  title: string;
  caption: string;
  imageUrl?: string;
  carouselImages?: string[];
  videoUrl?: string;
  filterId?: StudioFilterId;
  textOverlay?: string;
  textOverlayPos?: 'top' | 'center' | 'bottom';
  audioTrack?: string;
  hashtags?: string[];
  category: string;
  likes: number;
  comments: number;
  commentsList?: PostComment[];
  views: string;
  viewCount?: number;
  giftsReceivedCoins?: number;
  duration?: string;
  isLiked?: boolean;
  isLiveNow?: boolean;
  isSeed?: boolean;
  createdAt: string;
}

export interface StoryItem {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl: string;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl?: string;
  text?: string;
  bgGradient?: string;
  createdAt: string;
}

export type RoomThemeId =
  | 'baku_night'
  | 'royal_palace'
  | 'neon_party'
  | 'vip_lounge'
  | 'romantic_coast';

export interface RoomSeat {
  seatNumber: number;
  occupantId?: string;
  occupantName?: string;
  occupantUsername?: string;
  occupantAvatarUrl?: string;
  occupantIsVip?: boolean;
  isMuted: boolean;
  isHost?: boolean;
  isLocked?: boolean;
  coinsEarned?: number;
}

export interface PkBattleState {
  isActive: boolean;
  startedAt: number;
  endsAt: number;
  durationSeconds: number;
  blueScore: number;
  pinkScore: number;
  blueTitle?: string;
  pinkTitle?: string;
  winner?: 'blue' | 'pink' | 'draw' | null;
}

export interface RoomChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  senderAvatarUrl?: string;
  senderIsVip?: boolean;
  text: string;
  type: 'chat' | 'system' | 'gift' | 'vip_entry' | 'game' | 'sfx';
  giftEmoji?: string;
  createdAt: string;
}

export type RoomType = 'voice' | 'video';

export interface LiveRoom {
  id: string;
  title: string;
  category: string;
  themeId?: RoomThemeId;
  roomType?: RoomType;
  isLiveVideoBroadcast?: boolean;
  isVipRoom?: boolean;
  hostMuted?: boolean;
  seatsLocked?: boolean;
  seatCount?: 8 | 12;
  hostCoinsEarned?: number;
  pkBattle?: PkBattleState;
  entryPrice?: number;
  maxParticipants?: number;
  totalGiftsCoins?: number;
  isActive?: boolean;
  isAdminCreated?: boolean;
  initialFilterId?: StudioFilterId;
  initialMirrored?: boolean;
  initialLightBoost?: boolean;
  ownerId: string;
  ownerName: string;
  ownerUsername: string;
  ownerAvatarUrl: string;
  participantCount: number;
  seats: RoomSeat[];
  messages: RoomChatMessage[];
  musicUrl?: string;
  musicTitle?: string;
  isMusicPlaying?: boolean;
  createdAt: string;
}

export type GiftCategory = 'daily' | 'luxury' | 'legendary';

export type GiftType = string;

export interface GiftDefinition {
  id: GiftType;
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

export interface GiftLogItem {
  id: string;
  postId: string;
  postTitle: string;
  senderId: string;
  senderName: string;
  creatorId: string;
  creatorName: string;
  giftId: GiftType;
  giftName: string;
  coins: number;
  createdAt: string;
}

export type YouTubeTaskType = 'watch' | 'subscribe';

export interface YouTubeTask {
  id: string;
  title: string;
  channelName: string;
  youtubeUrl: string;
  type: YouTubeTaskType;
  rewardCoins: number;
  durationSeconds: number;
  createdAt: string;
}

export interface AdSenseConfig {
  publisherId: string;
  feedSlotId: string;
  sidebarSlotId: string;
  enabled: boolean;
}

export interface ApkConfig {
  apkUrl: string;
  version: string;
  sizeLabel: string;
}

export type AffiliatePlatform = 'Temu' | 'AliExpress' | 'Texnologiya';

export interface AffiliateProduct {
  id: string;
  title: string;
  price: string;
  imageUrl: string;
  affiliateUrl: string;
  platform: AffiliatePlatform;
  createdAt: string;
}

export interface NativeSponsorConfig {
  nativeEnabled: boolean;
  nativeNetworkName: string;
  nativeAdCode: string;
  sponsorEnabled: boolean;
  sponsorTitle: string;
  sponsorSubtitle: string;
  sponsorImageUrl: string;
  sponsorLinkUrl: string;
}

export interface ZegoCloudConfig {
  appId: string;
  serverSecret: string;
  enabled: boolean;
}

export type TransactionType =
  | 'game_reward'
  | 'game_bet'
  | 'gift_sent'
  | 'gift_received'
  | 'post_reward'
  | 'task_reward'
  | 'referral_reward'
  | 'admin_bonus'
  | 'room_entry'
  | 'coin_purchase'
  | 'call_charge'
  | 'call_earning'
  | 'vip_purchase'
  | 'media_unlock'
  | 'withdrawal';

export interface CoinTransaction {
  id: string;
  userId: string;
  userName: string;
  type: TransactionType;
  source: string;
  amount: number;
  createdAt: string;
}

export type NotificationType =
  | 'message'
  | 'post'
  | 'like'
  | 'comment'
  | 'follow'
  | 'gift'
  | 'call'
  | 'announcement';

export type NotificationTargetType = 'message' | 'post' | 'profile' | 'tab';

export interface AppNotification {
  id: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  actorUsername: string;
  type: NotificationType;
  title: string;
  body: string;
  targetType: NotificationTargetType;
  targetId: string;
  targetTab?: Exclude<AppTab, 'admin'>;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  pushEnabled: boolean;
  oneSignalAppId: string;
  messages: boolean;
  posts: boolean;
  likesAndComments: boolean;
  follows: boolean;
  announcements: boolean;
}

export interface GroupChat {
  id: string;
  name: string;
  creatorId: string;
  memberIds: string[];
  createdAt: string;
}

export interface DirectMessage {
  id: string;
  groupId?: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  receiverId: string;
  receiverName: string;
  text: string;
  mediaType?: 'image' | 'video' | 'audio';
  mediaUrl?: string;
  unlockCostCoins?: number;
  unlockedByIds?: string[];
  isRead?: boolean;
  createdAt: string;
}

export interface SupportMessage {
  id: string;
  senderName: string;
  senderUsername: string;
  subject: string;
  message: string;
  status: 'Yeni' | 'Oxundu';
  createdAt: string;
}

export type CallType = 'voice' | 'video';

export interface ActiveCallSession {
  callId: string;
  callType: CallType;
  role: 'caller' | 'callee';
  peerId: string;
  peerEmail?: string;
  peerName: string;
  peerUsername: string;
  peerAvatarUrl: string;
  ratePerMinute: number;
  status: 'ringing' | 'connected' | 'ended';
  endedReason?: string;
}

export interface IncomingCallInvite {
  callId: string;
  callType: CallType;
  callerId: string;
  callerEmail?: string;
  callerName: string;
  callerUsername: string;
  callerAvatarUrl: string;
  calleeId: string;
  calleeEmail?: string;
  ratePerMinute: number;
  createdAt: number;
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

export interface CommissionLogItem {
  id: string;
  sourceType: 'gift' | 'voice_call' | 'video_call' | 'vip' | 'media_unlock' | 'game_commission';
  sourceLabel: string;
  senderName: string;
  recipientName: string;
  grossCoins: number;
  siteShareCoins: number;
  creatorShareCoins: number;
  createdAt: string;
}

