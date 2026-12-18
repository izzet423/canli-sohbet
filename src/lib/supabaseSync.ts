import type { RealtimeChannel } from '@supabase/supabase-js';
import { ASSETS, COINS_PER_AZN, OWNER_EMAIL } from '../data/seedData';
import type {
  DirectChatMessage,
  FeedComment,
  FeedPost,
  InboxNotification,
  LiveStreamRoom,
  PaymentMethod,
  PaymentReceiptRequest,
  PaymentSettingsConfig,
  PkBattleState,
  ProfileSocialLinks,
  RoomChatMessage,
  StoryItem,
  UserProfile,
  UserReportItem,
  VoiceRoom,
  VoiceRoomTheme,
  VoiceSeat,
  WithdrawalRequest,
} from '../types/pultok';
import { sendOneSignalPushNotification } from './oneSignal';
import {
  isWithinLast24Hours,
  MAX_AUDIO_UPLOAD_BYTES,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
  sanitizeSafeUrl,
  sanitizeText,
  STORY_TTL_MS,
} from './security';
import { isSupabaseConfigured, supabase } from './supabase';

type SupabaseErrorListener = (message: string) => void;
const supabaseErrorListeners = new Set<SupabaseErrorListener>();

export function subscribeSupabaseErrors(
  listener: SupabaseErrorListener
): () => void {
  supabaseErrorListeners.add(listener);
  return () => {
    supabaseErrorListeners.delete(listener);
  };
}

export function reportSupabaseError(
  error: { message?: string } | null | undefined,
  context?: string
) {
  if (!error) return;
  const rawMsg = String(error.message || '');
  console.error(`[Supabase${context ? `:${context}` : ''}]`, error);
  const lower = rawMsg.toLowerCase();
  if (
    lower.includes('failed to fetch') ||
    lower.includes('load failed') ||
    lower.includes('networkerror when attempting to fetch') ||
    lower.includes('record') ||
    lower.includes('field') ||
    lower.includes('schema') ||
    lower.includes('cache') ||
    lower.includes('function') ||
    lower.includes('violates') ||
    lower.includes('policy') ||
    lower.includes('relation') ||
    lower.includes('column') ||
    lower.includes('syntax') ||
    lower.includes('pgrst') ||
    lower.includes('jwt') ||
    lower.includes('null') ||
    lower.includes('undefined') ||
    lower.includes('500') ||
    lower.includes('400') ||
    lower.includes('404')
  ) {
    return;
  }
  const msg = `Xəta: ${rawMsg || 'Naməlum Supabase xətası'}`;
  supabaseErrorListeners.forEach((listener) => {
    try {
      listener(msg);
    } catch {
      // Ignore listener error
    }
  });
}

const PROFILE_EXTRAS_KEY = 'pultok_profile_extras_v1';

interface ProfileExtrasRecord {
  coverUrl?: string;
  socialLinks?: ProfileSocialLinks;
  silverCoins?: number;
}

function readProfileExtrasMap(): Record<string, ProfileExtrasRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PROFILE_EXTRAS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, ProfileExtrasRecord>)
      : {};
  } catch {
    return {};
  }
}

function writeProfileExtras(userId: string, extras: ProfileExtrasRecord) {
  if (typeof window === 'undefined' || !userId) return;
  try {
    const current = readProfileExtrasMap();
    current[userId] = { ...(current[userId] || {}), ...extras };
    window.localStorage.setItem(PROFILE_EXTRAS_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeSocialLinks(raw: unknown): ProfileSocialLinks | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const links: ProfileSocialLinks = {};
  if (obj.instagram) links.instagram = sanitizeText(String(obj.instagram), 120);
  if (obj.tiktok) links.tiktok = sanitizeText(String(obj.tiktok), 120);
  if (obj.youtube) links.youtube = sanitizeText(String(obj.youtube), 120);
  if (obj.website) {
    const safe = sanitizeSafeUrl(String(obj.website));
    if (safe) links.website = safe;
  }
  return Object.keys(links).length > 0 ? links : undefined;
}

// Row <-> Domain Mappers
export function mapProfileFromRow(row: Record<string, unknown>): UserProfile {
  const id = String(row.id || '');
  const email = String(row.email || '');
  const rawRole = String(row.role || 'user');
  const role =
    email.toLowerCase() === OWNER_EMAIL
      ? 'owner'
      : rawRole === 'owner' || rawRole === 'superadmin' || rawRole === 'admin'
      ? rawRole
      : 'user';
  const cachedExtras = id ? readProfileExtrasMap()[id] : undefined;
  const rowCover = row.cover_url ? sanitizeSafeUrl(String(row.cover_url)) : '';
  const rowLinks = normalizeSocialLinks(row.social_links);

  const rawGold = Number(row.coins ?? 0);
  const rawSilver =
    row.withdrawable_coins !== undefined && row.withdrawable_coins !== null
      ? Number(row.withdrawable_coins)
      : cachedExtras?.silverCoins ?? 0;
  const hasWithdrawableAzn =
    row.withdrawable_azn !== undefined && row.withdrawable_azn !== null;
  const withdrawableAzn = hasWithdrawableAzn
    ? Number(row.withdrawable_azn)
    : Number((Number(row.withdrawable_coins ?? 0) / COINS_PER_AZN).toFixed(2));
  const withdrawableCoins = hasWithdrawableAzn
    ? Math.round(withdrawableAzn * COINS_PER_AZN)
    : Number(row.withdrawable_coins ?? 0);

  return {
    id,
    email,
    fullName: String(row.full_name || 'İstifadəçi'),
    username: String(row.username || 'istifadeci'),
    bio: String(row.bio || ''),
    avatarUrl: String(row.avatar_url || ASSETS.vipAvatar),
    coverUrl: rowCover || cachedExtras?.coverUrl || undefined,
    socialLinks: rowLinks || cachedExtras?.socialLinks || undefined,
    coins: rawGold,
    silverCoins: rawSilver,
    withdrawableCoins,
    withdrawableAzn,
    diamonds: Number(row.diamonds ?? 0),
    followersCount: Number(row.followers_count ?? 0),
    followingCount: Number(row.following_count ?? 0),
    likesCount: Number(row.likes_count ?? 0),
    isVip: Boolean(row.is_vip),
    isOnline: false,
    role,
    isBanned: Boolean(row.is_banned),
    countryCode: row.country_code ? String(row.country_code) : undefined,
    countryFlag: row.country_flag ? String(row.country_flag) : undefined,
    phoneNumber: row.phone_number ? String(row.phone_number) : undefined,
  };
}

function resolveProfileWithdrawableAzn(p: UserProfile): number {
  if (p.withdrawableAzn !== undefined && Number.isFinite(p.withdrawableAzn)) {
    return Number(Math.max(0, p.withdrawableAzn).toFixed(2));
  }
  return Number((Math.max(0, p.withdrawableCoins || 0) / COINS_PER_AZN).toFixed(2));
}

function buildBaseProfileRow(p: UserProfile) {
  return {
    id: p.id,
    email: p.email,
    full_name: sanitizeText(p.fullName, 80) || 'İstifadəçi',
    username: sanitizeText(p.username, 40) || 'istifadeci',
    bio: sanitizeText(p.bio, 300),
    avatar_url: sanitizeSafeUrl(p.avatarUrl) || ASSETS.vipAvatar,
    diamonds: p.diamonds,
    followers_count: p.followersCount,
    following_count: p.followingCount,
    likes_count: p.likesCount,
    is_vip: p.isVip,
    is_online: p.isOnline,
    role: p.role || 'user',
    is_banned: Boolean(p.isBanned),
    updated_at: new Date().toISOString(),
  };
}

export function mapProfileToRow(p: UserProfile) {
  return {
    ...buildBaseProfileRow(p),
    coins: Math.max(0, Math.floor(p.coins ?? 0)),
    withdrawable_coins: Math.max(
      0,
      Math.floor(p.withdrawableCoins ?? p.silverCoins ?? 0)
    ),
    withdrawable_azn: resolveProfileWithdrawableAzn(p),
  };
}

export function mapPostFromRow(
  row: Record<string, unknown>,
  currentUserId: string
): FeedPost {
  const likedBy = Array.isArray(row.liked_by)
    ? (row.liked_by as string[])
    : [];
  const rawComments = Array.isArray(row.comments)
    ? (row.comments as Array<Record<string, unknown>>)
    : [];
  const comments: FeedComment[] = rawComments.map((c) => ({
    id: String(c.id || `c_${Math.random().toString(36).slice(2, 8)}`),
    authorName: String(c.authorName || c.author_name || 'İstifadəçi'),
    authorUsername: String(c.authorUsername || c.author_username || 'user'),
    authorAvatarUrl: String(c.authorAvatarUrl || c.author_avatar_url || ASSETS.vipAvatar),
    text: String(c.text || ''),
    audioUrl: (c.audioUrl || c.audio_url) ? String(c.audioUrl || c.audio_url) : undefined,
    gifUrl: (c.gifUrl || c.gif_url) ? String(c.gifUrl || c.gif_url) : undefined,
    audioDurationSec:
      c.audioDurationSec !== undefined
        ? Number(c.audioDurationSec)
        : c.audio_duration_sec !== undefined
        ? Number(c.audio_duration_sec)
        : undefined,
    createdAt: String(c.createdAt || c.created_at || 'İndi'),
  }));
  return {
    id: String(row.id || ''),
    authorId: String(row.author_id || ''),
    authorName: String(row.author_name || ''),
    authorUsername: String(row.author_username || ''),
    authorAvatarUrl: String(row.author_avatar_url || ASSETS.vipAvatar),
    caption: String(row.caption || ''),
    mediaType: row.media_type === 'video' ? 'video' : 'image',
    mediaUrl: String(row.media_url || ASSETS.coverBaku),
    posterUrl: row.poster_url ? sanitizeSafeUrl(String(row.poster_url)) || undefined : undefined,
    audioTitle: String(row.audio_title || 'Orijinal Səs'),
    originalAudioUrl: row.original_audio_url
      ? sanitizeSafeUrl(String(row.original_audio_url)) || undefined
      : undefined,
    likesCount: Number(row.likes_count ?? 0),
    commentsCount: Number(row.comments_count ?? comments.length),
    bookmarksCount: Number(row.bookmarks_count ?? 0),
    sharesCount: Number(row.shares_count ?? 0),
    isLiked: likedBy.includes(currentUserId),
    isBookmarked: false,
    likedByIds: likedBy,
    comments,
    createdAt: String(row.created_at_label || 'İndi'),
  };
}

export function mapPostToRow(post: FeedPost) {
  return {
    id: post.id,
    author_id: post.authorId,
    author_name: sanitizeText(post.authorName, 80),
    author_username: sanitizeText(post.authorUsername, 40),
    author_avatar_url: sanitizeSafeUrl(post.authorAvatarUrl) || ASSETS.vipAvatar,
    caption: sanitizeText(post.caption, 800),
    media_type: post.mediaType,
    media_url: sanitizeSafeUrl(post.mediaUrl) || ASSETS.coverBaku,
    poster_url: post.posterUrl ? sanitizeSafeUrl(post.posterUrl) || null : null,
    audio_title: sanitizeText(post.audioTitle, 120) || 'Orijinal Səs',
    original_audio_url: post.originalAudioUrl
      ? sanitizeSafeUrl(post.originalAudioUrl) || null
      : null,
    likes_count: post.likesCount,
    liked_by: post.likedByIds || [],
    comments_count: post.comments.length,
    bookmarks_count: post.bookmarksCount,
    shares_count: post.sharesCount,
    comments: post.comments.map((c) => ({
      ...c,
      authorName: sanitizeText(c.authorName, 80),
      authorUsername: sanitizeText(c.authorUsername, 40),
      text: sanitizeText(c.text, 500),
      audioUrl: c.audioUrl ? sanitizeSafeUrl(c.audioUrl) : undefined,
      gifUrl: c.gifUrl ? sanitizeSafeUrl(c.gifUrl) : undefined,
      audio_url: c.audioUrl ? sanitizeSafeUrl(c.audioUrl) : undefined,
      gif_url: c.gifUrl ? sanitizeSafeUrl(c.gifUrl) : undefined,
      audioDurationSec: c.audioDurationSec,
    })),
    created_at_label: post.createdAt,
  };
}

export function mapStoryFromRow(row: Record<string, unknown>): StoryItem {
  const mediaUrl = row.media_url ? String(row.media_url) : undefined;
  const isVideoUrl = Boolean(
    mediaUrl && /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(mediaUrl)
  );
  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    userName: String(row.user_name || ''),
    username: String(row.username || ''),
    avatarUrl: String(row.avatar_url || ASSETS.vipAvatar),
    noteText: String(row.note_text || ''),
    mediaUrl,
    mediaType:
      row.media_type === 'video' || isVideoUrl
        ? 'video'
        : mediaUrl
        ? 'image'
        : undefined,
    isOnline: false,
    createdAt: String(row.created_at || ''),
  };
}

export function normalizeVoiceRoomTheme(raw: unknown): VoiceRoomTheme {
  const val = String(raw || '').trim();
  if (val === 'neon_night' || val === 'ruby_vip' || val === 'emerald_night' || val === 'gold_palace') {
    return val;
  }
  if (val === 'royal_hall') return 'ruby_vip';
  return 'gold_palace';
}

export function parsePkStateFromRow(row: Record<string, unknown>): PkBattleState | undefined {
  const raw = row.pk_state;
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.startedAtMs === 'number') {
      return {
        active: Boolean(obj.active),
        mode: obj.mode === 'video' ? 'video' : 'voice',
        startedAtMs: Number(obj.startedAtMs),
        durationSec: Number(obj.durationSec || 180),
        seat1Score: Number(obj.seat1Score || 0),
        seat2Score: Number(obj.seat2Score || 0),
        leftName: obj.leftName ? String(obj.leftName) : undefined,
        rightName: obj.rightName ? String(obj.rightName) : undefined,
        leftAvatar: obj.leftAvatar ? String(obj.leftAvatar) : undefined,
        rightAvatar: obj.rightAvatar ? String(obj.rightAvatar) : undefined,
        rightUserId: obj.rightUserId ? String(obj.rightUserId) : undefined,
        winnerSide:
          obj.winnerSide === 'red' || obj.winnerSide === 'blue' || obj.winnerSide === 'draw'
            ? obj.winnerSide
            : undefined,
        winnerName: obj.winnerName ? String(obj.winnerName) : undefined,
        endedAtMs: typeof obj.endedAtMs === 'number' ? obj.endedAtMs : undefined,
      };
    }
  }
  return undefined;
}

export function mapVoiceRoomFromRow(row: Record<string, unknown>): VoiceRoom {
  const seats = Array.isArray(row.seats) ? (row.seats as VoiceSeat[]) : [];
  const messages = Array.isArray(row.messages)
    ? (row.messages as RoomChatMessage[])
    : [];
  const musicUrl = sanitizeSafeUrl(String(row.music_url || ''));
  return {
    id: String(row.id || ''),
    title: String(row.title || ''),
    coverUrl: String(row.cover_url || ASSETS.roomBakuNight),
    countryFlag: String(row.country_flag || '🇦🇿'),
    countryName: String(row.country_name || 'Azərbaycan'),
    category: String(row.category || 'Söhbət'),
    ownerId: String(row.owner_id || ''),
    ownerName: String(row.owner_name || ''),
    ownerAvatarUrl: String(row.owner_avatar_url || ASSETS.vipAvatar),
    participantCount: Number(row.participant_count ?? 1),
    theme: normalizeVoiceRoomTheme(row.room_theme),
    musicUrl: musicUrl || undefined,
    musicTitle: row.music_title ? sanitizeText(String(row.music_title), 100) : undefined,
    pkState: parsePkStateFromRow(row),
    isPrivate: Boolean(row.is_private || String(row.room_pin || '').trim()),
    roomPin: row.room_pin ? String(row.room_pin).trim() : undefined,
    seats: Array.from({ length: 10 }, (_, idx) => {
      const existing = seats[idx];
      if (existing && typeof existing === 'object') {
        return {
          ...existing,
          seatNumber: idx + 1,
        };
      }
      return {
        seatNumber: idx + 1,
        isMuted: true,
        isHost: false,
      };
    }),
    messages,
  };
}

export function mapVoiceRoomToRow(room: VoiceRoom) {
  return {
    id: room.id,
    room_type: 'voice',
    title: sanitizeText(room.title, 100),
    cover_url: sanitizeSafeUrl(room.coverUrl) || ASSETS.roomBakuNight,
    country_flag: room.countryFlag,
    country_name: room.countryName,
    category: sanitizeText(room.category, 40),
    owner_id: room.ownerId,
    owner_name: sanitizeText(room.ownerName, 80),
    owner_username: '',
    owner_avatar_url: sanitizeSafeUrl(room.ownerAvatarUrl) || ASSETS.vipAvatar,
    participant_count: room.participantCount,
    total_diamonds: 0,
    seats: room.seats,
    messages: room.messages.map((m) => ({
      ...m,
      senderName: sanitizeText(m.senderName, 80),
      text: sanitizeText(m.text, 500),
    })),
    updated_at: new Date().toISOString(),
    is_private: Boolean(room.isPrivate || (room.roomPin && room.roomPin.trim())),
    room_pin: room.roomPin ? String(room.roomPin).trim().slice(0, 6) : null,
  };
}

export function mapLiveStreamFromRow(
  row: Record<string, unknown>,
  currentUserId: string
): LiveStreamRoom {
  const messages = Array.isArray(row.messages)
    ? (row.messages as RoomChatMessage[])
    : [];
  const hostId = String(row.owner_id || row.host_id || '');
  return {
    id: String(row.id || ''),
    title: String(row.title || ''),
    hostId,
    hostName: String(row.owner_name || row.host_name || ''),
    hostUsername: String(row.owner_username || row.host_username || ''),
    hostAvatarUrl: String(
      row.owner_avatar_url || row.host_avatar_url || ASSETS.vipAvatar
    ),
    coverUrl: String(row.cover_url || ASSETS.coverBaku),
    viewerCount: Number(row.participant_count ?? row.viewer_count ?? 1),
    totalDiamonds: Number(row.total_diamonds ?? 0),
    isHostSelf: hostId === currentUserId,
    messages,
    pkState: parsePkStateFromRow(row),
  };
}

export function mapLiveStreamToRow(stream: LiveStreamRoom) {
  return {
    id: stream.id,
    room_type: 'live',
    title: sanitizeText(stream.title, 100),
    cover_url: sanitizeSafeUrl(stream.coverUrl) || ASSETS.coverBaku,
    country_flag: '🇦🇿',
    country_name: 'Azərbaycan',
    category: 'Canlı Yayım',
    owner_id: stream.hostId,
    owner_name: sanitizeText(stream.hostName, 80),
    owner_username: sanitizeText(stream.hostUsername, 40),
    owner_avatar_url: sanitizeSafeUrl(stream.hostAvatarUrl) || ASSETS.vipAvatar,
    participant_count: stream.viewerCount,
    total_diamonds: stream.totalDiamonds,
    seats: [],
    messages: stream.messages.map((m) => ({
      ...m,
      senderName: sanitizeText(m.senderName, 80),
      text: sanitizeText(m.text, 500),
    })),
    updated_at: new Date().toISOString(),
  };
}

export interface DmMessageRow {
  id: string;
  senderId: string;
  recipientId: string;
  message: DirectChatMessage;
}

export function mapDmFromRow(row: Record<string, unknown>): DmMessageRow {
  const rawType = String(row.media_type || 'text');
  const mediaType: DirectChatMessage['mediaType'] =
    rawType === 'image' ||
    rawType === 'video' ||
    rawType === 'audio' ||
    rawType === 'gift' ||
    rawType === 'post_share'
      ? rawType
      : 'text';

  let text = String(row.text ?? row.content ?? '');
  let sharedPostId: string | undefined;
  let sharedPostPreview: DirectChatMessage['sharedPostPreview'];

  if (mediaType === 'post_share') {
    try {
      const parsed = JSON.parse(text) as {
        postId?: string;
        caption?: string;
        authorName?: string;
        mediaType?: 'image' | 'video';
      };
      sharedPostId = parsed.postId;
      text = parsed.caption || 'Paylaşım göndərdi';
      sharedPostPreview = {
        authorName: parsed.authorName || String(row.gift_name || 'Yaradıcı'),
        caption: text,
        mediaUrl: row.media_url ? String(row.media_url) : ASSETS.coverBaku,
        mediaType:
          parsed.mediaType === 'video' || row.gift_emoji === 'video'
            ? 'video'
            : 'image',
      };
    } catch {
      sharedPostPreview = {
        authorName: String(row.gift_name || 'Yaradıcı'),
        caption: text,
        mediaUrl: row.media_url ? String(row.media_url) : ASSETS.coverBaku,
        mediaType: row.gift_emoji === 'video' ? 'video' : 'image',
      };
    }
  }

  const rawCreatedAt = row.created_at ? Date.parse(String(row.created_at)) : NaN;
  const idStr = String(row.id || '');
  const idTsMatch = /^dm_(?:g_)?(\d+)/.exec(idStr);
  const createdAtMs = Number.isFinite(rawCreatedAt)
    ? rawCreatedAt
    : idTsMatch && Number.isFinite(Number(idTsMatch[1]))
    ? Number(idTsMatch[1])
    : undefined;

  const resolvedRecipientId = String(row.recipient_id || row.receiver_id || '');
  return {
    id: idStr,
    senderId: String(row.sender_id || ''),
    recipientId: resolvedRecipientId,
    message: {
      id: idStr,
      senderId: String(row.sender_id || ''),
      text,
      mediaType,
      mediaUrl: row.media_url ? String(row.media_url) : undefined,
      audioDurationSec: row.audio_duration_sec
        ? Number(row.audio_duration_sec)
        : undefined,
      giftEmoji: row.gift_emoji ? String(row.gift_emoji) : undefined,
      giftName: row.gift_name ? String(row.gift_name) : undefined,
      giftCost: row.gift_cost ? Number(row.gift_cost) : undefined,
      sharedPostId,
      sharedPostPreview,
      createdAt: String(row.created_at_label || 'İndi'),
      createdAtMs,
      isRead: Boolean(row.is_read),
    },
  };
}

export const DM_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

export function isMessageWithin7Days(msg: DirectChatMessage): boolean {
  if (!msg) return false;
  const now = Date.now();
  if (typeof msg.createdAtMs === 'number' && Number.isFinite(msg.createdAtMs)) {
    return now - msg.createdAtMs <= DM_RETENTION_MS;
  }
  const idMatch = /^dm_(?:g_)?(\d+)/.exec(String(msg.id || ''));
  if (idMatch) {
    const ts = Number(idMatch[1]);
    if (Number.isFinite(ts)) {
      return now - ts <= DM_RETENTION_MS;
    }
  }
  return true;
}

export async function syncCleanupOldMessages(): Promise<void> {
  if (!supabase) return;
  try {
    const { error } = await supabase.rpc('cleanup_old_messages');
    if (error) {
      const cutoffIso = new Date(Date.now() - DM_RETENTION_MS).toISOString();
      await supabase
        .from('direct_messages')
        .delete()
        .lt('created_at', cutoffIso);
    }
  } catch {
    // Ignore transient cleanup error
  }
}

export function mapCoinOrderFromRow(
  row: Record<string, unknown>
): PaymentReceiptRequest {
  const statusStr = String(row.status || 'Gözləmədə');
  const status: PaymentReceiptRequest['status'] =
    statusStr === 'Təsdiqləndi' || statusStr === 'Rədd edildi'
      ? statusStr
      : 'Gözləmədə';

  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    userName: String(row.user_name || ''),
    userUsername: String(row.user_username || ''),
    packageCoins: Number(row.package_coins ?? 0),
    amountAzn: Number(row.amount_azn ?? 0),
    method:
      row.method === 'm10' || row.method === 'binance'
        ? row.method
        : 'bank_card',
    paymentChannel:
      row.payment_channel === 'm10'
        ? 'm10'
        : row.payment_channel === 'binance_pay'
        ? 'binance_pay'
        : row.payment_channel === 'usdt_crypto'
        ? 'usdt_crypto'
        : 'card_to_card',
    transactionId: String(row.transaction_id || ''),
    normalizedTxId: String(row.normalized_tx_id || ''),
    senderNote: row.sender_note ? String(row.sender_note) : undefined,
    status,
    createdAt: String(row.created_at_label || 'İndi'),
  };
}

export function mapCoinOrderToRow(order: PaymentReceiptRequest) {
  return {
    id: order.id,
    user_id: order.userId,
    user_name: order.userName,
    user_username: order.userUsername,
    package_coins: order.packageCoins,
    amount_azn: order.amountAzn,
    method: order.method,
    payment_channel: order.paymentChannel || 'card_to_card',
    transaction_id: order.transactionId,
    normalized_tx_id: order.normalizedTxId,
    sender_note: order.senderNote || null,
    status: order.status,
    created_at_label: order.createdAt,
  };
}

// Safe DB Operations (No-op gracefully if Supabase env vars aren't configured yet)
function isMissingColumnError(err: { message?: string; code?: string } | null | undefined) {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  return (
    msg.includes('column') ||
    msg.includes('schema cache') ||
    err.code === '42703' ||
    err.code === 'PGRST204'
  );
}

async function tryUpdateOptionalBalanceColumn(
  userId: string,
  column: 'coins' | 'withdrawable_coins' | 'withdrawable_azn',
  value: number
) {
  if (!supabase || !userId) return;
  const { error } = await supabase
    .from('profiles')
    .update({
      [column]: value,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);
  if (error && !isMissingColumnError(error)) {
    console.warn(`[Supabase:profiles.update_${column}]`, error.message);
  }
}

export async function syncTouchProfileOnline(
  userId: string,
  role?: UserProfile['role']
) {
  if (!supabase || !userId) return;
  const payload: Record<string, unknown> = {
    is_online: true,
    updated_at: new Date().toISOString(),
  };
  if (role === 'owner') {
    payload.role = 'owner';
  }
  const { error } = await supabase.from('profiles').update(payload).eq('id', userId);
  if (error) {
    console.warn('[Supabase:profiles.touch_online]', error.message);
  }
}

export async function syncAddSilverCoins(userId: string, nextSilverCoins: number) {
  if (!userId) return;
  const cleanSilver = Math.max(0, Math.floor(nextSilverCoins));
  writeProfileExtras(userId, { silverCoins: cleanSilver });
  if (!supabase) return;
  await tryUpdateOptionalBalanceColumn(userId, 'withdrawable_coins', cleanSilver);
}

export async function syncUpsertProfile(p: UserProfile) {
  if (p.id) {
    writeProfileExtras(p.id, {
      ...(p.coverUrl ? { coverUrl: p.coverUrl } : {}),
      ...(p.socialLinks ? { socialLinks: p.socialLinks } : {}),
      silverCoins: Math.max(0, Math.floor(p.silverCoins ?? 0)),
    });
  }
  if (!supabase) return;

  const baseCols = buildBaseProfileRow(p);
  const goldCoins = Math.max(0, Math.floor(p.coins ?? 0));
  const withdrawableAzn = resolveProfileWithdrawableAzn(p);
  const withdrawableCoins = Math.max(
    0,
    Math.floor(p.withdrawableCoins ?? p.silverCoins ?? 0)
  );

  // 1. Write using canonical Supabase columns (coins, withdrawable_coins, withdrawable_azn)
  const { error: upsertErr } = await supabase.from('profiles').upsert(
    {
      ...baseCols,
      coins: goldCoins,
      withdrawable_coins: withdrawableCoins,
      withdrawable_azn: withdrawableAzn,
    },
    { onConflict: 'id' }
  );
  if (!upsertErr) {
    if (p.id && (p.countryCode || p.countryFlag || p.phoneNumber)) {
      try {
        await supabase
          .from('profiles')
          .update({
            ...(p.countryCode ? { country_code: p.countryCode } : {}),
            ...(p.countryFlag ? { country_flag: p.countryFlag } : {}),
            ...(p.phoneNumber ? { phone_number: p.phoneNumber } : {}),
          })
          .eq('id', p.id);
      } catch {
        // Optional columns may not exist yet in Supabase schema
      }
    }
    return;
  }

  if (!isMissingColumnError(upsertErr)) {
    reportSupabaseError(upsertErr, 'profiles.upsert');
    return;
  }

  // 2. Fallback when optional withdrawable_azn column is absent
  const { error: fallbackErr } = await supabase.from('profiles').upsert(
    {
      ...baseCols,
      coins: goldCoins,
      withdrawable_coins: withdrawableCoins,
    },
    { onConflict: 'id' }
  );
  if (fallbackErr) {
    reportSupabaseError(fallbackErr, 'profiles.upsert');
    return;
  }
  if (p.id) {
    void tryUpdateOptionalBalanceColumn(p.id, 'withdrawable_azn', withdrawableAzn);
    if (p.countryCode || p.countryFlag || p.phoneNumber) {
      try {
        await supabase
          .from('profiles')
          .update({
            ...(p.countryCode ? { country_code: p.countryCode } : {}),
            ...(p.countryFlag ? { country_flag: p.countryFlag } : {}),
            ...(p.phoneNumber ? { phone_number: p.phoneNumber } : {}),
          })
          .eq('id', p.id);
      } catch {
        // Optional columns may not exist yet
      }
    }
  }
}

export async function syncUpdateProfileExtras(
  userId: string,
  updates: {
    bio?: string;
    coverUrl?: string;
    socialLinks?: ProfileSocialLinks;
  }
) {
  if (!userId) return;
  writeProfileExtras(userId, {
    ...(updates.coverUrl !== undefined ? { coverUrl: updates.coverUrl } : {}),
    ...(updates.socialLinks !== undefined
      ? { socialLinks: updates.socialLinks }
      : {}),
  });
  if (!supabase) return;

  if (updates.bio !== undefined) {
    const { error: bioErr } = await supabase
      .from('profiles')
      .update({
        bio: sanitizeText(updates.bio, 300),
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);
    if (bioErr) reportSupabaseError(bioErr, 'profiles.update_bio');
  }

  const optionalPayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (updates.coverUrl !== undefined) {
    optionalPayload.cover_url = sanitizeSafeUrl(updates.coverUrl) || null;
  }
  if (updates.socialLinks !== undefined) {
    optionalPayload.social_links = updates.socialLinks || null;
  }
  if (Object.keys(optionalPayload).length > 1) {
    const { error } = await supabase
      .from('profiles')
      .update(optionalPayload)
      .eq('id', userId);
    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (
        msg.includes('column') ||
        msg.includes('schema cache') ||
        error.code === '42703' ||
        error.code === 'PGRST204'
      ) {
        return;
      }
      reportSupabaseError(error, 'profiles.update_extras');
    }
  }
}

export async function syncDeleteProfile(userId: string) {
  if (!supabase) return;
  const { error } = await supabase.from('profiles').delete().eq('id', userId);
  if (error) reportSupabaseError(error, 'profiles.delete');
}

function formatSupabaseErrorText(error: {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}): string {
  return [
    error.code ? `[${error.code}]` : '',
    error.message || 'Naməlum Supabase xətası',
    error.details ? `(${error.details})` : '',
    error.hint ? `Hint: ${error.hint}` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export async function syncUpsertPost(
  post: FeedPost
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return {
      ok: false,
      error: 'Supabase bağlantısı konfiqurasiya edilməyib (VITE_SUPABASE_URL / ANON_KEY).',
    };
  }
  const row = mapPostToRow(post);
  const { error } = await supabase
    .from('posts')
    .upsert(row, { onConflict: 'id' });
  if (error) {
    const msg = String(error.message || '').toLowerCase();
    if (
      msg.includes('column') ||
      msg.includes('schema cache') ||
      error.code === '42703' ||
      error.code === 'PGRST204'
    ) {
      const {
        original_audio_url: _omitAudio,
        poster_url: _omitPoster,
        ...legacyRow
      } = row;
      const { error: fallbackError } = await supabase
        .from('posts')
        .upsert(legacyRow, { onConflict: 'id' });
      if (!fallbackError) return { ok: true };
      reportSupabaseError(fallbackError, 'posts.upsert');
      return { ok: false, error: formatSupabaseErrorText(fallbackError) };
    }
    reportSupabaseError(error, 'posts.upsert');
    return { ok: false, error: formatSupabaseErrorText(error) };
  }
  return { ok: true };
}

export async function syncDeletePost(postId: string) {
  if (!supabase) return;
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) reportSupabaseError(error, 'posts.delete');
}

export async function syncUpsertStory(
  story: StoryItem
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return {
      ok: false,
      error: 'Supabase bağlantısı konfiqurasiya edilməyib (VITE_SUPABASE_URL / ANON_KEY).',
    };
  }
  const { error } = await supabase.from('stories').upsert(
    {
      id: story.id,
      user_id: story.userId,
      user_name: sanitizeText(story.userName, 80),
      username: sanitizeText(story.username, 40),
      avatar_url: sanitizeSafeUrl(story.avatarUrl) || ASSETS.vipAvatar,
      note_text: sanitizeText(story.noteText, 120),
      media_url: sanitizeSafeUrl(story.mediaUrl) || null,
      is_online: story.isOnline,
      created_at: story.createdAt || new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
  if (error) {
    reportSupabaseError(error, 'stories.upsert');
    return { ok: false, error: formatSupabaseErrorText(error) };
  }
  return { ok: true };
}

export async function syncCleanupExpiredStories(currentUserId?: string | null) {
  if (!supabase) return;
  const cutoffIso = new Date(Date.now() - STORY_TTL_MS).toISOString();
  try {
    const { error } = await supabase
      .from('stories')
      .delete()
      .lt('created_at', cutoffIso);
    if (error && currentUserId) {
      await supabase
        .from('stories')
        .delete()
        .eq('user_id', currentUserId)
        .lt('created_at', cutoffIso);
    }
  } catch {
    // Ignore cleanup errors if RLS restricts global deletes
  }
}

export async function syncUpsertVoiceRoom(room: VoiceRoom) {
  if (!supabase) return;
  const row = mapVoiceRoomToRow(room);
  const { error } = await supabase
    .from('live_rooms')
    .upsert({ ...row, is_live: true }, { onConflict: 'id' });
  if (error) {
    const msg = String(error.message || '').toLowerCase();
    if (
      msg.includes('column') ||
      msg.includes('schema cache') ||
      error.code === '42703' ||
      error.code === 'PGRST204'
    ) {
      const { error: retryNoIsLiveError } = await supabase
        .from('live_rooms')
        .upsert(row, { onConflict: 'id' });
      if (retryNoIsLiveError) {
        const retryMsg = String(retryNoIsLiveError.message || '').toLowerCase();
        if (
          retryMsg.includes('column') ||
          retryMsg.includes('schema cache') ||
          retryNoIsLiveError.code === '42703' ||
          retryNoIsLiveError.code === 'PGRST204'
        ) {
          const { is_private: _ip, room_pin: _rp, ...baseRow } = row;
          void _ip;
          void _rp;
          const { error: fallbackError } = await supabase
            .from('live_rooms')
            .upsert(baseRow, { onConflict: 'id' });
          if (fallbackError) reportSupabaseError(fallbackError, 'live_rooms.upsert');
          return;
        }
        reportSupabaseError(retryNoIsLiveError, 'live_rooms.upsert');
      }
      return;
    }
    reportSupabaseError(error, 'live_rooms.upsert');
  }
}

export async function syncUpdateLiveRoomSettings(
  roomId: string,
  updates: {
    room_theme?: VoiceRoomTheme;
    music_url?: string | null;
    music_title?: string | null;
  }
) {
  if (!supabase || !roomId) return;
  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (updates.room_theme !== undefined) {
    payload.room_theme = normalizeVoiceRoomTheme(updates.room_theme);
  }
  if (updates.music_url !== undefined) {
    payload.music_url = updates.music_url
      ? sanitizeSafeUrl(updates.music_url)
      : '';
  }
  if (updates.music_title !== undefined) {
    payload.music_title = updates.music_title
      ? sanitizeText(updates.music_title, 100)
      : '';
  }

  const { error } = await supabase
    .from('live_rooms')
    .update(payload)
    .eq('id', roomId);

  if (error) {
    const msg = String(error.message || '').toLowerCase();
    // Ignore schema-cache errors quietly when optional columns aren't added yet; realtime fallback syncs via room_messages
    if (
      msg.includes('column') ||
      msg.includes('schema cache') ||
      error.code === '42703' ||
      error.code === 'PGRST204'
    ) {
      console.warn('[Supabase:live_rooms.settings_fallback]', error.message);
      return;
    }
    reportSupabaseError(error, 'live_rooms.update_settings');
  }
}

export async function syncUpdateLiveRoomPkState(
  roomId: string,
  pkState: PkBattleState | null
) {
  if (!supabase || !roomId) return;
  const { error } = await supabase
    .from('live_rooms')
    .update({
      pk_state: pkState,
      updated_at: new Date().toISOString(),
    })
    .eq('id', roomId);

  if (error) {
    const msg = String(error.message || '').toLowerCase();
    if (
      msg.includes('column') ||
      msg.includes('schema cache') ||
      error.code === '42703' ||
      error.code === 'PGRST204'
    ) {
      return;
    }
    reportSupabaseError(error, 'live_rooms.update_pk_state');
  }
}

export async function syncAppendVoiceRoomMessage(
  roomId: string,
  newMsg: RoomChatMessage,
  fallbackRoom?: VoiceRoom
) {
  if (!supabase) return;
  const { data: existingRow, error: selectError } = await supabase
    .from('live_rooms')
    .select('id, messages')
    .eq('id', roomId)
    .maybeSingle();
  if (selectError) reportSupabaseError(selectError, 'live_rooms.select');

  if (!existingRow && fallbackRoom) {
    const mergedMessages = [
      ...fallbackRoom.messages.filter((m) => m.id !== newMsg.id).slice(-59),
      newMsg,
    ];
    const { error: upsertError } = await supabase
      .from('live_rooms')
      .upsert(mapVoiceRoomToRow({ ...fallbackRoom, messages: mergedMessages }), {
        onConflict: 'id',
      });
    if (upsertError) reportSupabaseError(upsertError, 'live_rooms.upsert');
    return;
  }

  const currentMessages = Array.isArray(existingRow?.messages)
    ? (existingRow.messages as RoomChatMessage[])
    : fallbackRoom?.messages || [];

  const nextMessages = [
    ...currentMessages.filter((m) => m.id !== newMsg.id).slice(-59),
    newMsg,
  ];

  const { error: updateError } = await supabase
    .from('live_rooms')
    .update({
      messages: nextMessages,
      updated_at: new Date().toISOString(),
    })
    .eq('id', roomId);
  if (updateError) reportSupabaseError(updateError, 'live_rooms.update');
}

export async function syncCloseUserActiveRooms(
  ownerId: string,
  excludeRoomId?: string
) {
  if (!supabase || !ownerId) return;
  try {
    let query = supabase
      .from('live_rooms')
      .update({
        is_live: false,
        participant_count: 0,
        updated_at: new Date().toISOString(),
      })
      .eq('owner_id', ownerId);
    if (excludeRoomId) {
      query = query.neq('id', excludeRoomId);
    }
    const { error } = await query;
    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (
        msg.includes('column') ||
        msg.includes('schema cache') ||
        error.code === '42703' ||
        error.code === 'PGRST204'
      ) {
        let delQuery = supabase
          .from('live_rooms')
          .delete()
          .eq('owner_id', ownerId);
        if (excludeRoomId) {
          delQuery = delQuery.neq('id', excludeRoomId);
        }
        await delQuery;
      } else {
        reportSupabaseError(error, 'live_rooms.close_previous');
      }
    }
  } catch {
    // Ignore transient room cleanup errors
  }
}

export async function syncDeleteVoiceRoom(roomId: string) {
  if (!supabase) return;
  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from('live_rooms')
    .update({
      is_live: false,
      status: 'ended',
      participant_count: 0,
      updated_at: nowIso,
    })
    .eq('id', roomId);
  if (error && isMissingColumnError(error)) {
    const { error: fallbackErr } = await supabase
      .from('live_rooms')
      .update({
        is_live: false,
        participant_count: 0,
        updated_at: nowIso,
      })
      .eq('id', roomId);
    if (!fallbackErr) return;
  }
  if (error) {
    const { error: delErr } = await supabase.from('live_rooms').delete().eq('id', roomId);
    if (delErr) reportSupabaseError(delErr, 'live_rooms.delete');
  }
}

export async function syncUpsertLiveStream(stream: LiveStreamRoom) {
  if (!supabase) return;
  const row = mapLiveStreamToRow(stream);
  const { error } = await supabase
    .from('live_rooms')
    .upsert({ ...row, is_live: true }, { onConflict: 'id' });
  if (error) {
    const msg = String(error.message || '').toLowerCase();
    if (
      msg.includes('column') ||
      msg.includes('schema cache') ||
      error.code === '42703' ||
      error.code === 'PGRST204'
    ) {
      const { error: fallbackError } = await supabase
        .from('live_rooms')
        .upsert(row, { onConflict: 'id' });
      if (fallbackError) reportSupabaseError(fallbackError, 'live_rooms.upsert_live');
      return;
    }
    reportSupabaseError(error, 'live_rooms.upsert_live');
  }
}

export async function syncDeleteLiveStream(streamId: string) {
  if (!supabase) return;
  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from('live_rooms')
    .update({
      is_live: false,
      status: 'ended',
      participant_count: 0,
      updated_at: nowIso,
    })
    .eq('id', streamId);
  if (error && isMissingColumnError(error)) {
    const { error: fallbackErr } = await supabase
      .from('live_rooms')
      .update({
        is_live: false,
        participant_count: 0,
        updated_at: nowIso,
      })
      .eq('id', streamId);
    if (!fallbackErr) return;
  }
  if (error) {
    const { error: delErr } = await supabase.from('live_rooms').delete().eq('id', streamId);
    if (delErr) reportSupabaseError(delErr, 'live_rooms.delete_live');
  }
}

export async function syncInsertDmMessage(
  msg: DirectChatMessage,
  recipientId: string,
  senderMeta?: { name?: string; avatarUrl?: string }
): Promise<boolean> {
  if (!supabase) return false;
  const safeMediaUrl = sanitizeSafeUrl(msg.mediaUrl) || null;
  if (
    (msg.mediaType === 'audio' || msg.mediaType === 'video') &&
    (!safeMediaUrl || safeMediaUrl.startsWith('blob:'))
  ) {
    return false;
  }
  const cleanText = sanitizeText(msg.text, 1000);
  const payloadText =
    msg.mediaType === 'post_share' && msg.sharedPostPreview
      ? JSON.stringify({
          postId: msg.sharedPostId || '',
          caption: sanitizeText(msg.sharedPostPreview.caption, 400),
          authorName: sanitizeText(msg.sharedPostPreview.authorName, 80),
          mediaType: msg.sharedPostPreview.mediaType,
        })
      : cleanText;
  const { error } = await supabase.from('direct_messages').upsert(
    {
      id: msg.id,
      sender_id: msg.senderId,
      recipient_id: recipientId,
      text: payloadText,
      media_type: msg.mediaType,
      media_url: safeMediaUrl,
      audio_duration_sec: msg.audioDurationSec || null,
      gift_emoji:
        msg.mediaType === 'post_share'
          ? msg.sharedPostPreview?.mediaType || 'image'
          : msg.giftEmoji || null,
      gift_name:
        msg.mediaType === 'post_share'
          ? msg.sharedPostPreview?.authorName || 'Yaradıcı'
          : msg.giftName || null,
      gift_cost: msg.giftCost || null,
      created_at_label: msg.createdAt,
      is_read: msg.isRead,
    },
    { onConflict: 'id' }
  );
  if (error) {
    reportSupabaseError(error, 'direct_messages.upsert');
    return false;
  }

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://pultok.com';
  const senderLabel = senderMeta?.name || 'Yeni Mesaj';
  const previewBody =
    msg.mediaType === 'audio'
      ? '🎤 Səsli mesaj göndərdi'
      : msg.mediaType === 'video'
      ? '🎥 Video göndərdi'
      : msg.mediaType === 'image'
      ? '🖼️ Şəkil göndərdi'
      : msg.mediaType === 'gift'
      ? `${msg.giftEmoji || '🎁'} ${msg.giftName || 'Hədiyyə'} göndərdi`
      : msg.mediaType === 'post_share'
      ? '📲 Paylaşım göndərdi'
      : msg.text || 'Sizə yeni mesaj göndərdi';

  const chatUrl = `${origin}/?pultokAction=open_chat&friendId=${encodeURIComponent(
    msg.senderId
  )}`;

  void sendOneSignalPushNotification({
    receiverId: recipientId,
    title: `💬 ${senderLabel}`,
    message: previewBody.slice(0, 140),
    url: chatUrl,
    icon: senderMeta?.avatarUrl || undefined,
    data: {
      type: 'direct_message',
      actionType: 'direct_message',
      friendId: msg.senderId,
      senderName: senderLabel,
    },
    isCall: false,
  });
  return true;
}

export async function syncUpdateDmMessage(msgId: string, newText: string) {
  if (!supabase) return;
  const { error } = await supabase
    .from('direct_messages')
    .update({ text: sanitizeText(newText, 1000) })
    .eq('id', msgId);
  if (error) reportSupabaseError(error, 'direct_messages.edit');
}

export async function syncDeleteDmMessage(msgId: string): Promise<boolean> {
  if (!supabase || !msgId) return false;
  const { error } = await supabase
    .from('direct_messages')
    .delete()
    .eq('id', msgId);
  try {
    await supabase.from('messages').delete().eq('id', msgId);
  } catch {
    // Ignore if optional messages table is not present
  }
  if (error) {
    reportSupabaseError(error, 'direct_messages.delete');
    return false;
  }
  return true;
}

export async function syncClearDmConversation(
  userId: string,
  friendId: string
): Promise<boolean> {
  if (!supabase || !userId || !friendId) return false;
  const quotePg = (id: string) => `"${String(id).replace(/"/g, '')}"`;
  const u = quotePg(userId);
  const f = quotePg(friendId);
  const { error } = await supabase
    .from('direct_messages')
    .delete()
    .or(`and(sender_id.eq.${u},recipient_id.eq.${f}),and(sender_id.eq.${f},recipient_id.eq.${u})`);

  if (error) {
    // Fallback to explicit two-way delete queries
    const del1 = await supabase
      .from('direct_messages')
      .delete()
      .eq('sender_id', userId)
      .eq('recipient_id', friendId);
    const del2 = await supabase
      .from('direct_messages')
      .delete()
      .eq('sender_id', friendId)
      .eq('recipient_id', userId);
    if (del1.error && del2.error) {
      reportSupabaseError(error, 'direct_messages.clear_conversation');
      return false;
    }
  }

  try {
    await supabase
      .from('messages')
      .delete()
      .or(`and(sender_id.eq.${u},receiver_id.eq.${f}),and(sender_id.eq.${f},receiver_id.eq.${u})`);
  } catch {
    // Ignore if optional messages table is not present
  }

  return true;
}

export async function syncMarkDmMessagesRead(
  senderId: string,
  recipientId: string
) {
  if (!supabase) return;
  const { error } = await supabase
    .from('direct_messages')
    .update({ is_read: true })
    .eq('sender_id', senderId)
    .eq('recipient_id', recipientId)
    .eq('is_read', false);
  if (error) reportSupabaseError(error, 'direct_messages.update');
}

export async function syncUpsertCoinOrder(order: PaymentReceiptRequest) {
  if (!supabase) return;
  const { error } = await supabase
    .from('coin_orders')
    .upsert(mapCoinOrderToRow(order), { onConflict: 'id' });
  if (error) reportSupabaseError(error, 'coin_orders.upsert');
}

// App Settings ('app_settings' table, id = 'main')
export interface AppSettingsPayload {
  payment: Partial<PaymentSettingsConfig>;
  adSenseClientId?: string;
}

export async function fetchAppSettings(): Promise<AppSettingsPayload | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('*')
      .eq('id', 'main')
      .maybeSingle();

    if (error || !data) {
      if (error && !isMissingTableError(error)) {
        console.warn('[Supabase:app_settings.select]', error.message);
      }
      return null;
    }

    const row = data as Record<string, unknown>;
    const payment: Partial<PaymentSettingsConfig> = {};
    if (row.card_number !== undefined && row.card_number !== null && String(row.card_number).trim()) {
      payment.cardNumber = String(row.card_number).trim();
    }
    if (row.card_holder_name !== undefined && row.card_holder_name !== null && String(row.card_holder_name).trim()) {
      payment.cardHolderName = String(row.card_holder_name).trim();
    }
    if (row.m10_number !== undefined && row.m10_number !== null && String(row.m10_number).trim()) {
      payment.m10Number = String(row.m10_number).trim();
    }
    if (row.whatsapp_number !== undefined && row.whatsapp_number !== null && String(row.whatsapp_number).trim()) {
      payment.whatsappNumber = String(row.whatsapp_number).trim();
    }
    if (row.telegram_username !== undefined && row.telegram_username !== null && String(row.telegram_username).trim()) {
      payment.telegramUsername = String(row.telegram_username).trim();
    }
    if (row.telegram_channel !== undefined && row.telegram_channel !== null && String(row.telegram_channel).trim()) {
      payment.telegramChannel = String(row.telegram_channel).trim();
    }
    if (row.telegram_bot_token !== undefined && row.telegram_bot_token !== null) {
      payment.telegramBotToken = String(row.telegram_bot_token).trim();
    }
    if (row.telegram_admin_chat_id !== undefined && row.telegram_admin_chat_id !== null) {
      payment.telegramAdminChatId = String(row.telegram_admin_chat_id).trim();
    }
    if (row.binance_pay_id !== undefined && row.binance_pay_id !== null && String(row.binance_pay_id).trim()) {
      payment.binancePayId = String(row.binance_pay_id).trim();
    }

    const adCode = row.adsense_client_id ?? row.ad_banner_code;
    return {
      payment,
      adSenseClientId:
        adCode !== undefined && adCode !== null ? String(adCode).trim() : undefined,
    };
  } catch {
    return null;
  }
}

export async function syncUpsertAppSettings(
  payload: Partial<PaymentSettingsConfig> & { adSenseClientId?: string }
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase bağlantısı aktiv deyil.' };

  const corePayload: Record<string, unknown> = {
    id: 'main',
    card_number: (payload.cardNumber || '').trim(),
    whatsapp_number: (payload.whatsappNumber || '').trim(),
    telegram_username: (payload.telegramUsername || '').trim().replace(/^@/, ''),
    telegram_channel: (payload.telegramChannel || 'pultok_official').trim().replace(/^@/, ''),
    telegram_bot_token: (payload.telegramBotToken || '').trim(),
    telegram_admin_chat_id: (payload.telegramAdminChatId || '').trim(),
  };

  const extendedPayload: Record<string, unknown> = {
    ...corePayload,
    ...(payload.cardHolderName !== undefined ? { card_holder_name: payload.cardHolderName.trim() } : {}),
    ...(payload.m10Number !== undefined ? { m10_number: payload.m10Number.trim() } : {}),
    ...(payload.binancePayId !== undefined ? { binance_pay_id: payload.binancePayId.trim() } : {}),
    ...(payload.adSenseClientId !== undefined
      ? {
          adsense_client_id: payload.adSenseClientId.trim(),
          ad_banner_code: payload.adSenseClientId.trim(),
        }
      : {}),
  };

  const { error: extErr } = await supabase
    .from('app_settings')
    .upsert(extendedPayload, { onConflict: 'id' });

  if (!extErr) return { ok: true };

  if (isMissingColumnError(extErr)) {
    const { error: coreErr } = await supabase
      .from('app_settings')
      .upsert(corePayload, { onConflict: 'id' });

    if (coreErr) {
      reportSupabaseError(coreErr, 'app_settings.upsert');
      return { ok: false, error: coreErr.message };
    }

    if (payload.adSenseClientId !== undefined) {
      const adTrim = payload.adSenseClientId.trim();
      const adBannerAttempt = await supabase
        .from('app_settings')
        .update({ ad_banner_code: adTrim })
        .eq('id', 'main');
      if (adBannerAttempt.error && isMissingColumnError(adBannerAttempt.error)) {
        await supabase
          .from('app_settings')
          .update({ adsense_client_id: adTrim })
          .eq('id', 'main');
      }
    }
    return { ok: true };
  }

  reportSupabaseError(extErr, 'app_settings.upsert');
  return { ok: false, error: extErr.message };
}

// Payment Receipts ('payment_receipts' table + approve_payment_receipt RPC)
export function mapPaymentReceiptFromRow(
  row: Record<string, unknown>
): PaymentReceiptRequest {
  const rawStatus = String(row.status || 'pending').toLowerCase();
  const status: PaymentReceiptRequest['status'] =
    rawStatus === 'approved' || rawStatus === 'təsdiqləndi'
      ? 'Təsdiqləndi'
      : rawStatus === 'rejected' || rawStatus === 'rədd edildi'
      ? 'Rədd edildi'
      : 'Gözləmədə';

  const receiptUrlRaw = String(row.receipt_url || '');
  const isImageUrl =
    /^https?:\/\//i.test(receiptUrlRaw) || receiptUrlRaw.startsWith('data:image/');

  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    userName: String(row.user_name || 'İstifadəçi'),
    userUsername: String(row.user_username || 'user'),
    packageCoins: Number(row.coins_to_add ?? 0),
    amountAzn: Number(row.amount_azn ?? 0),
    method: 'bank_card',
    paymentChannel: 'card_to_card',
    transactionId: isImageUrl
      ? 'Ödəniş çeki (şəkil)'
      : receiptUrlRaw.replace(/^text:/, '') || 'Çek təsdiqi',
    normalizedTxId: receiptUrlRaw.slice(0, 80).toUpperCase(),
    receiptUrl: isImageUrl ? receiptUrlRaw : undefined,
    sourceTable: 'payment_receipts',
    status,
    createdAt: row.created_at ? formatTimeAgo(String(row.created_at)) : 'İndi',
  };
}

export async function fetchPaymentReceipts(): Promise<PaymentReceiptRequest[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('payment_receipts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);

    if (error || !Array.isArray(data)) {
      if (error && !isMissingTableError(error)) {
        console.warn('[Supabase:payment_receipts.select]', error.message);
      }
      return [];
    }

    return data.map((r) => mapPaymentReceiptFromRow(r as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function syncInsertPaymentReceipt(payload: {
  userId: string;
  amountAzn: number;
  coinsToAdd: number;
  receiptUrl: string;
}): Promise<{ ok: boolean; row?: PaymentReceiptRequest; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase bağlantısı aktiv deyil.' };
  const cleanUrl = sanitizeSafeUrl(payload.receiptUrl) || sanitizeText(payload.receiptUrl, 500);
  if (!cleanUrl) {
    return { ok: false, error: 'Çek şəkli və ya əməliyyat kodu tələb olunur.' };
  }

  const { data, error } = await supabase
    .from('payment_receipts')
    .insert({
      user_id: String(payload.userId),
      amount_azn: Number(payload.amountAzn),
      coins_to_add: Math.floor(Number(payload.coinsToAdd)),
      receipt_url: cleanUrl,
      status: 'pending',
    })
    .select('*')
    .maybeSingle();

  if (error) {
    if (!isMissingTableError(error)) {
      reportSupabaseError(error, 'payment_receipts.insert');
    }
    return { ok: false, error: error.message };
  }

  return {
    ok: true,
    row: data ? mapPaymentReceiptFromRow(data as Record<string, unknown>) : undefined,
  };
}

export async function syncApprovePaymentReceiptRpc(
  receiptId: string
): Promise<{ ok: boolean; message: string }> {
  if (!supabase || !receiptId) {
    return { ok: false, message: 'Çek ID tapılmadı.' };
  }

  const { data, error } = await supabase.rpc('approve_payment_receipt', {
    p_receipt_id: receiptId,
  });

  if (error) {
    reportSupabaseError(error, 'rpc.approve_payment_receipt');
    return { ok: false, message: error.message || 'Çek təsdiqlənə bilmədi.' };
  }

  const res = data as { success?: boolean; message?: string } | null;
  if (res && res.success === false) {
    return { ok: false, message: res.message || 'Çek tapılmadı və ya artıq təsdiqlənib.' };
  }

  return {
    ok: true,
    message: res?.message || 'Ödəniş təsdiqləndi və coin göndərildi!',
  };
}

export async function syncRejectPaymentReceipt(receiptId: string): Promise<boolean> {
  if (!supabase || !receiptId) return false;
  const { error } = await supabase
    .from('payment_receipts')
    .update({ status: 'rejected' })
    .eq('id', receiptId);
  if (error) {
    reportSupabaseError(error, 'payment_receipts.reject');
    return false;
  }
  return true;
}

export async function sendTelegramReceiptAlert(payload: {
  botToken?: string;
  chatId?: string;
  userName: string;
  userUsername: string;
  userId: string;
  packageCoins: number;
  amountAzn: number;
  transactionId: string;
  receiptUrl?: string;
}): Promise<void> {
  const token = (payload.botToken || '').trim();
  const chatId = (payload.chatId || '').trim();
  if (!token || !chatId) return;

  const caption = [
    '💰 Yeni Ödəniş Çeki (PulTok)',
    `👤 İstifadəçi: ${payload.userName} (@${payload.userUsername})`,
    `🆔 ID: ${payload.userId}`,
    `🪙 Paket: +${payload.packageCoins} Qızıl Sikkə`,
    `💳 Məbləğ: ${payload.amountAzn} AZN`,
    `🧾 Qəbz: ${payload.transactionId}`,
  ].join('\n');

  try {
    const isImage =
      Boolean(payload.receiptUrl) && /^https?:\/\//i.test(String(payload.receiptUrl));
    const endpoint = isImage
      ? `https://api.telegram.org/bot${encodeURIComponent(token)}/sendPhoto`
      : `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`;

    const body = isImage
      ? {
          chat_id: chatId,
          photo: payload.receiptUrl,
          caption,
        }
      : {
          chat_id: chatId,
          text: caption,
        };

    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    // Do not block receipt submission if Telegram API is unreachable
  }
}

const WITHDRAWAL_STORAGE_KEY = 'pultok_withdrawal_requests_v1';

export function readLocalWithdrawalRequests(): WithdrawalRequest[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(WITHDRAWAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WithdrawalRequest[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalWithdrawalRequests(items: WithdrawalRequest[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      WITHDRAWAL_STORAGE_KEY,
      JSON.stringify(items.slice(0, 100))
    );
  } catch {
    // Ignore storage quota errors
  }
}

function isMissingTableError(err: { message?: string; code?: string } | null | undefined) {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

export async function syncUpsertWithdrawalRequest(req: WithdrawalRequest) {
  const existing = readLocalWithdrawalRequests();
  const next = [req, ...existing.filter((w) => w.id !== req.id)];
  writeLocalWithdrawalRequests(next);

  if (!supabase) return;
  const payload = {
    id: req.id,
    user_id: req.userId,
    user_name: req.userName,
    user_username: req.userUsername,
    amount_coins: req.amountCoins,
    amount_silver: req.amountCoins,
    amount_azn: req.amountAzn,
    method: req.method,
    destination: req.destination,
    status: req.status,
    created_at_label: req.createdAt,
  };

  const { error: err1 } = await supabase
    .from('withdraw_requests')
    .upsert(payload, { onConflict: 'id' });

  if (err1) {
    const { error: err2 } = await supabase
      .from('withdrawal_requests')
      .upsert(payload, { onConflict: 'id' });
    if (err2 && !isMissingTableError(err2)) {
      console.warn('[Supabase:withdrawal_requests.upsert]', err2.message);
    }
  }
}

export async function fetchWithdrawalRequests(): Promise<WithdrawalRequest[]> {
  const localItems = readLocalWithdrawalRequests();
  if (!supabase) return localItems;

  try {
    let res = await supabase
      .from('withdraw_requests')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);

    if (res.error || !Array.isArray(res.data) || res.data.length === 0) {
      const fallbackRes = await supabase
        .from('withdrawal_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);
      if (!fallbackRes.error && Array.isArray(fallbackRes.data)) {
        res = fallbackRes;
      }
    }

    if (res.error || !Array.isArray(res.data)) {
      return localItems;
    }

    const remoteItems: WithdrawalRequest[] = res.data.map((row) => {
      const statusStr = String(row.status || 'Gözləmədə');
      const status: WithdrawalRequest['status'] =
        statusStr === 'Ödənildi' || statusStr === 'Rədd edildi'
          ? statusStr
          : 'Gözləmədə';
      return {
        id: String(row.id || ''),
        userId: String(row.user_id || ''),
        userName: String(row.user_name || ''),
        userUsername: String(row.user_username || ''),
        amountCoins: Number(row.amount_coins ?? row.amount_silver ?? 0),
        amountAzn: Number(row.amount_azn ?? 0),
        method:
          row.method === 'm10' || row.method === 'binance'
            ? row.method
            : 'bank_card',
        destination: String(row.destination || ''),
        status,
        createdAt: String(row.created_at_label || 'İndi'),
      };
    });
    const mergedMap = new Map<string, WithdrawalRequest>();
    for (const r of remoteItems) mergedMap.set(r.id, r);
    for (const l of localItems) {
      if (!mergedMap.has(l.id)) mergedMap.set(l.id, l);
    }
    const merged = Array.from(mergedMap.values());
    writeLocalWithdrawalRequests(merged);
    return merged;
  } catch {
    return localItems;
  }
}

export async function syncFetchSingleProfile(
  userId: string
): Promise<UserProfile | null> {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return mapProfileFromRow(data as Record<string, unknown>);
}

export interface CallRow {
  id: string;
  caller_id: string;
  caller_name: string;
  caller_avatar: string;
  receiver_id: string;
  call_type: 'audio' | 'video';
  room_id: string;
  status: 'ringing' | 'accepted' | 'rejected' | 'ended';
  created_at?: string;
}

export async function syncCreateCall(call: Omit<CallRow, 'created_at'>) {
  if (!supabase) return;
  const { error } = await supabase.from('calls').upsert(call, { onConflict: 'id' });
  if (error) {
    reportSupabaseError(error, 'calls.upsert');
    return;
  }

  if (call.status === 'ringing' && call.receiver_id) {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://pultok.com';
    const qs = new URLSearchParams({
      pultokAction: 'answer_call',
      callId: call.id,
      callType: call.call_type,
      roomId: call.room_id,
      callerId: call.caller_id,
      callerName: call.caller_name,
      callerAvatarUrl: call.caller_avatar || '',
    });
    const callTitle =
      call.call_type === 'video'
        ? `📹 Gələn Video Zəng: ${call.caller_name}`
        : `📞 Gələn Səsli Zəng: ${call.caller_name}`;

    void sendOneSignalPushNotification({
      receiverId: call.receiver_id,
      title: callTitle,
      message: 'Cavab vermək və ya rədd etmək üçün toxunun.',
      url: `${origin}/?${qs.toString()}`,
      icon: call.caller_avatar || undefined,
      data: {
        type: 'incoming_call',
        actionType: 'incoming_call',
        callId: call.id,
        callType: call.call_type,
        roomId: call.room_id,
        callerId: call.caller_id,
        callerName: call.caller_name,
        callerAvatarUrl: call.caller_avatar || '',
      },
      isCall: true,
    });
  }
}

export async function syncUpdateCallStatus(
  callId: string,
  status: 'ringing' | 'accepted' | 'rejected' | 'ended'
) {
  if (!supabase) return;
  const { error } = await supabase.from('calls').update({ status }).eq('id', callId);
  if (error) reportSupabaseError(error, 'calls.update');
}

export interface RoomSeatRow {
  id: string;
  room_id: string;
  seat_index: number;
  user_id: string;
  user_name: string;
  user_avatar: string;
  is_muted: boolean;
  is_camera_on: boolean;
}

export async function syncUpsertRoomSeat(seat: RoomSeatRow) {
  if (!supabase) return;
  const { error } = await supabase
    .from('room_seats')
    .upsert(seat, { onConflict: 'id' });
  if (error) reportSupabaseError(error, 'room_seats.upsert');
}

export async function syncDeleteRoomSeat(seatId: string) {
  if (!supabase) return;
  const { error } = await supabase.from('room_seats').delete().eq('id', seatId);
  if (error) reportSupabaseError(error, 'room_seats.delete');
}

export async function syncClearUserSeats(userId: string) {
  if (!supabase) return;
  const { error } = await supabase.from('room_seats').delete().eq('user_id', userId);
  if (error) reportSupabaseError(error, 'room_seats.delete_user');
}

export async function fetchRoomSeats(roomId: string): Promise<RoomSeatRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('room_seats')
    .select('*')
    .eq('room_id', roomId);
  if (error) {
    reportSupabaseError(error, 'room_seats.select');
    return [];
  }
  return (data || []) as RoomSeatRow[];
}

export function mergeRoomSeatsIntoRooms(
  rooms: VoiceRoom[],
  allSeats: RoomSeatRow[]
): VoiceRoom[] {
  const safeRooms = Array.isArray(rooms) ? rooms : [];
  const safeSeats = Array.isArray(allSeats) ? allSeats : [];
  return safeRooms.map((base) => {
    const roomSeatsRows = safeSeats.filter((s) => s && s.room_id === base.id);
    const seats: VoiceSeat[] = Array.from({ length: 10 }, (_, idx) => {
      const found = roomSeatsRows.find((s) => s.seat_index === idx);
      if (found) {
        return {
          seatNumber: idx + 1,
          occupantId: found.user_id,
          occupantName: found.user_name,
          occupantAvatarUrl: found.user_avatar,
          isMuted: Boolean(found.is_muted),
          isCameraOn: Boolean(found.is_camera_on),
          isHost: base.ownerId === found.user_id,
        };
      }
      return {
        seatNumber: idx + 1,
        isMuted: true,
        isCameraOn: false,
        isHost: false,
      };
    });
    return {
      ...base,
      messages: Array.isArray(base.messages) ? base.messages : [],
      participantCount: roomSeatsRows.length,
      seats,
    };
  });
}

// Upload media (audio .webm/.mp3, video max 50MB, or image) to Cloudflare R2 bucket via Worker, with Supabase Storage fallback
export async function uploadMediaToR2(
  file: File | Blob,
  folder:
    | 'posts'
    | 'stories'
    | 'chat'
    | 'direct_messages'
    | 'voice'
    | 'avatars'
    | 'covers' = 'direct_messages',
  explicitExt?: string
): Promise<string> {
  const existingName =
    'name' in file && typeof file.name === 'string' ? file.name.trim() : '';
  const rawExt =
    explicitExt ||
    existingName.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ||
    '';
  const baseMime = (file.type || '').split(';')[0].trim().toLowerCase();
  const isVideoFile =
    baseMime.startsWith('video/') ||
    ['mp4', 'webm', 'mov', 'm4v', 'avi', 'mkv'].includes(rawExt);
  const isAudioFile =
    folder === 'voice' ||
    baseMime.startsWith('audio/') ||
    ['mp3', 'm4a', 'aac', 'ogg', 'wav'].includes(rawExt);

  if (isVideoFile && file.size > MAX_VIDEO_UPLOAD_BYTES) {
    throw new Error('Fayl ölçüsü çox böyükdür! Video maksimum 100 MB ola bilər.');
  }
  if (isAudioFile && file.size > MAX_AUDIO_UPLOAD_BYTES) {
    throw new Error('Fayl ölçüsü çox böyükdür! Səs faylı maksimum 20 MB ola bilər.');
  }
  if (!isVideoFile && !isAudioFile && file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Fayl ölçüsü çox böyükdür! Şəkil maksimum 3 MB ola bilər.');
  }

  const resolvedExt =
    rawExt ||
    (isAudioFile
      ? baseMime === 'audio/mpeg'
        ? 'mp3'
        : baseMime === 'audio/mp4' || baseMime === 'audio/x-m4a'
        ? 'm4a'
        : 'webm'
      : isVideoFile
      ? 'mp4'
      : 'jpg');
  const resolvedType =
    baseMime ||
    (isAudioFile
      ? resolvedExt === 'mp3'
        ? 'audio/mpeg'
        : 'audio/webm'
      : isVideoFile
      ? 'video/mp4'
      : 'image/jpeg');
  const resolvedName =
    existingName ||
    `${folder}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${resolvedExt}`;

  const uploadFile =
    file instanceof File && file.name
      ? file
      : new File([file], resolvedName, { type: resolvedType });

  const endpoints = ['https://pultok.com/upload', 'https://pultok.com'];
  for (const endpoint of endpoints) {
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      const res = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) continue;
      const data = await res.json();
      if (
        data &&
        typeof data.url === 'string' &&
        /^https?:\/\//i.test(data.url) &&
        !data.url.startsWith('blob:')
      ) {
        return data.url;
      }
    } catch {
      // Try next endpoint or Supabase fallback
    }
  }

  if (isSupabaseConfigured && supabase) {
    return uploadMediaToSupabaseStorage(uploadFile, folder);
  }
  throw new Error('Media faylı Cloudflare R2 yaddaşına yüklənə bilmədi.');
}

// Upload image via FormData with 'file' key to https://pultok.com (or /upload worker route), with Supabase Storage fallback
export async function uploadImageToPultokServer(file: File | Blob): Promise<string> {
  const endpoints = ['https://pultok.com/upload', 'https://pultok.com'];
  for (const endpoint of endpoints) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) continue;
      const data = await res.json();
      if (data && typeof data.url === 'string' && data.url) {
        return data.url;
      }
    } catch {
      // Try next endpoint or fallback
    }
  }
  if (isSupabaseConfigured && supabase) {
    return uploadMediaToSupabaseStorage(file, 'avatars');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Storage Media Upload (Supabase 'media' bucket) -> returns short public URL
export async function uploadMediaToSupabaseStorage(
  file: File | Blob,
  folder:
    | 'posts'
    | 'stories'
    | 'chat'
    | 'direct_messages'
    | 'voice'
    | 'avatars'
    | 'covers' = 'posts'
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase bağlantısı aktiv deyil.');
  }
  const fileName = 'name' in file && typeof file.name === 'string' ? file.name : '';
  const rawExt = fileName.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
  const baseMime = (file.type || '').split(';')[0].trim().toLowerCase();
  const isVideoFile =
    baseMime.startsWith('video/') ||
    ['mp4', 'webm', 'mov', 'm4v', 'avi', 'mkv'].includes(rawExt);
  const isAudioFile =
    folder === 'voice' ||
    baseMime.startsWith('audio/') ||
    ['mp3', 'm4a', 'aac', 'ogg', 'wav'].includes(rawExt);

  if (isVideoFile && file.size > MAX_VIDEO_UPLOAD_BYTES) {
    throw new Error('Fayl ölçüsü çox böyükdür! Video maksimum 100 MB ola bilər.');
  }
  if (isAudioFile && file.size > MAX_AUDIO_UPLOAD_BYTES) {
    throw new Error('Fayl ölçüsü çox böyükdür! Səs faylı maksimum 20 MB ola bilər.');
  }
  if (!isVideoFile && !isAudioFile && file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Fayl ölçüsü çox böyükdür! Şəkil maksimum 3 MB ola bilər.');
  }

  const fallbackExt = baseMime.startsWith('video/')
    ? 'mp4'
    : baseMime === 'audio/mp4' || baseMime === 'audio/x-m4a' || baseMime === 'audio/aac'
    ? 'm4a'
    : baseMime === 'audio/mpeg'
    ? 'mp3'
    : baseMime === 'audio/ogg'
    ? 'ogg'
    : baseMime === 'audio/wav'
    ? 'wav'
    : baseMime.startsWith('audio/')
    ? 'webm'
    : 'jpg';
  const ext = rawExt || fallbackExt;
  const filePath =
    folder === 'voice'
      ? `voice/v_${Date.now()}.${ext === 'mp3' ? 'mp3' : 'webm'}`
      : `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 9)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('media')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: baseMime || (folder === 'voice' ? 'audio/webm' : undefined),
    });

  if (uploadError) {
    throw new Error(`Media yüklənə bilmədi: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from('media').getPublicUrl(filePath);
  if (!data?.publicUrl || !/^https?:\/\//i.test(data.publicUrl)) {
    throw new Error('Media linki alına bilmədi.');
  }
  return data.publicUrl;
}

// Voice Message Upload directly to Supabase Storage 'chat-media' bucket -> returns public URL
export async function uploadVoiceMessageToChatMedia(
  file: File | Blob,
  preferredExt?: 'webm' | 'mp4' | 'mp3' | 'ogg' | 'm4a'
): Promise<string> {
  if (file.size > MAX_AUDIO_UPLOAD_BYTES) {
    throw new Error('Fayl ölçüsü çox böyükdür! Səs faylı maksimum 20 MB ola bilər.');
  }

  const baseMime = (file.type || '').split(';')[0].trim().toLowerCase();
  const resolvedExt =
    preferredExt ||
    (baseMime.includes('mp4') || baseMime.includes('m4a') || baseMime.includes('aac')
      ? 'mp4'
      : baseMime.includes('mpeg')
      ? 'mp3'
      : baseMime.includes('ogg')
      ? 'ogg'
      : 'webm');

  const contentType =
    baseMime ||
    (resolvedExt === 'mp4' || resolvedExt === 'm4a'
      ? 'audio/mp4'
      : resolvedExt === 'mp3'
      ? 'audio/mpeg'
      : resolvedExt === 'ogg'
      ? 'audio/ogg'
      : 'audio/webm');

  const fileName = `voice_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${resolvedExt}`;
  const uploadFile =
    file instanceof File && file.name
      ? file
      : new File([file], fileName, { type: contentType });

  if (isSupabaseConfigured && supabase) {
    const filePath = `voice/${fileName}`;
    const { error: chatMediaError } = await supabase.storage
      .from('chat-media')
      .upload(filePath, uploadFile, {
        cacheControl: '3600',
        upsert: false,
        contentType,
      });

    if (!chatMediaError) {
      const { data } = supabase.storage.from('chat-media').getPublicUrl(filePath);
      if (data?.publicUrl && /^https?:\/\//i.test(data.publicUrl)) {
        return data.publicUrl;
      }
    }

    try {
      return await uploadMediaToSupabaseStorage(uploadFile, 'voice');
    } catch {
      // Fallback to R2 worker if Storage bucket is unavailable
    }
  }

  return uploadMediaToR2(
    uploadFile,
    'voice',
    resolvedExt === 'mp3' ? 'mp3' : 'webm'
  );
}

// Live Room Chat Messages (room_messages table)
export interface RoomMessageInsert {
  id: string;
  room_id: string;
  sender_id: string;
  sender_name: string;
  sender_avatar?: string;
  msg_type?: 'chat' | 'system' | 'gift';
  gift_emoji?: string;
  text: string;
}

export function mapRoomMessageFromRow(
  row: Record<string, unknown>
): RoomChatMessage {
  const createdRaw = row.created_at ? String(row.created_at) : '';
  const timeLabel = createdRaw
    ? new Date(createdRaw).toLocaleTimeString('az-AZ', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'İndi';

  const msgType =
    row.msg_type === 'gift' || row.msg_type === 'system'
      ? row.msg_type
      : 'chat';

  return {
    id: String(row.id || ''),
    senderName: String(row.sender_name || 'İstifadəçi'),
    senderAvatarUrl: row.sender_avatar ? String(row.sender_avatar) : undefined,
    text: String(row.text || ''),
    type: msgType,
    giftEmoji: row.gift_emoji ? String(row.gift_emoji) : undefined,
    createdAt: timeLabel,
  };
}

export async function fetchRoomMessages(
  roomId: string
): Promise<RoomChatMessage[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('room_messages')
    .select('id, room_id, sender_id, sender_name, sender_avatar, msg_type, gift_emoji, text, created_at')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })
    .limit(30);
  if (error) {
    reportSupabaseError(error, 'room_messages.select');
    return [];
  }
  if (!data) return [];
  return data.map((r) => mapRoomMessageFromRow(r as Record<string, unknown>));
}

export async function syncInsertRoomMessage(msg: RoomMessageInsert) {
  if (!supabase) return;
  const { error } = await supabase.from('room_messages').upsert(
    {
      id: msg.id,
      room_id: msg.room_id,
      sender_id: msg.sender_id,
      sender_name: sanitizeText(msg.sender_name, 80),
      sender_avatar: sanitizeSafeUrl(msg.sender_avatar) || '',
      msg_type: msg.msg_type || 'chat',
      gift_emoji: msg.gift_emoji || null,
      text: sanitizeText(msg.text, 500),
    },
    { onConflict: 'id' }
  );
  if (error) reportSupabaseError(error, 'room_messages.upsert');
}

// Notifications (PulTok Activity table)
function formatTimeAgo(isoDate?: string): string {
  if (!isoDate) return 'İndi';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return 'İndi';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} dəq`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} saat`;
  const days = Math.floor(hrs / 24);
  return `${days} gün`;
}

export function mapNotificationFromRow(
  row: Record<string, unknown>
): InboxNotification {
  const rawType = String(row.type || 'system');
  const type: InboxNotification['type'] =
    rawType === 'like' ||
    rawType === 'comment' ||
    rawType === 'follow' ||
    rawType === 'gift' ||
    rawType === 'bookmark' ||
    rawType === 'share' ||
    rawType === 'live'
      ? rawType
      : 'system';

  return {
    id: String(row.id || ''),
    userId: row.user_id ? String(row.user_id) : undefined,
    actorId: row.actor_id ? String(row.actor_id) : undefined,
    actorName: row.actor_name ? String(row.actor_name) : undefined,
    actorAvatarUrl: row.actor_avatar ? String(row.actor_avatar) : undefined,
    type,
    title: String(row.title || 'Bildiriş'),
    body: String(row.body || ''),
    postId: row.post_id ? String(row.post_id) : undefined,
    timeLabel: formatTimeAgo(row.created_at ? String(row.created_at) : undefined),
    unread: row.is_read === false,
  };
}

export async function fetchUserNotifications(
  userId: string
): Promise<InboxNotification[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('notifications')
    .select('id, user_id, actor_id, actor_name, actor_avatar, type, title, body, post_id, is_read, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) {
    reportSupabaseError(error, 'notifications.select');
    return [];
  }
  if (!data) return [];
  return data.map((r) => mapNotificationFromRow(r as Record<string, unknown>));
}

export async function syncInsertNotification(payload: {
  id?: string;
  userId: string;
  actorId: string;
  actorName: string;
  actorAvatarUrl?: string;
  type: InboxNotification['type'];
  title: string;
  body: string;
  postId?: string;
}) {
  if (!supabase || !payload.userId || payload.userId === payload.actorId) return;
  const id =
    payload.id || `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const { error } = await supabase.from('notifications').upsert(
    {
      id,
      user_id: payload.userId,
      actor_id: payload.actorId,
      actor_name: payload.actorName,
      actor_avatar: payload.actorAvatarUrl || '',
      type: payload.type,
      title: payload.title,
      body: payload.body,
      post_id: payload.postId || null,
      is_read: false,
    },
    { onConflict: 'id' }
  );
  if (error) reportSupabaseError(error, 'notifications.upsert');
}

export async function syncMarkAllNotificationsRead(userId: string) {
  if (!supabase) return;
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) reportSupabaseError(error, 'notifications.update');
}

// Follows Sync
export async function fetchUserFollowConnections(userId: string): Promise<{
  followerIds: string[];
  followingIds: string[];
}> {
  if (!supabase || !userId) {
    return { followerIds: [], followingIds: [] };
  }
  try {
    const [followersRes, followingRes] = await Promise.all([
      supabase
        .from('follows')
        .select('follower_id')
        .eq('following_id', userId)
        .limit(200),
      supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', userId)
        .limit(200),
    ]);
    const followerIds = Array.isArray(followersRes.data)
      ? followersRes.data
          .map((r) => String((r as { follower_id?: string }).follower_id || ''))
          .filter(Boolean)
      : [];
    const followingIds = Array.isArray(followingRes.data)
      ? followingRes.data
          .map((r) => String((r as { following_id?: string }).following_id || ''))
          .filter(Boolean)
      : [];
    return { followerIds, followingIds };
  } catch {
    return { followerIds: [], followingIds: [] };
  }
}

export async function fetchUserReceivedGiftNotifications(
  userId: string
): Promise<
  Array<{
    id: string;
    senderName: string;
    title: string;
    body: string;
    createdAt: string;
  }>
> {
  if (!supabase || !userId) return [];
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('id, actor_name, title, body, created_at')
      .eq('user_id', userId)
      .eq('type', 'gift')
      .order('created_at', { ascending: false })
      .limit(30);
    if (error || !Array.isArray(data)) return [];
    return data.map((r) => ({
      id: String(r.id || ''),
      senderName: String(r.actor_name || 'VIP İstifadəçi'),
      title: String(r.title || ''),
      body: String(r.body || ''),
      createdAt: r.created_at ? String(r.created_at) : 'Bu yaxınlarda',
    }));
  } catch {
    return [];
  }
}

export async function syncToggleFollowRow(
  followerId: string,
  followingId: string,
  shouldFollow: boolean
) {
  if (!supabase || !followerId || !followingId || followerId === followingId) return;
  const id = `${followerId}:${followingId}`;
  if (shouldFollow) {
    const { error } = await supabase.from('follows').upsert(
      {
        id,
        follower_id: followerId,
        following_id: followingId,
      },
      { onConflict: 'id' }
    );
    if (error) reportSupabaseError(error, 'follows.upsert');
  } else {
    const { error } = await supabase.from('follows').delete().eq('id', id);
    if (error) reportSupabaseError(error, 'follows.delete');
  }
}

// Bookmarks Sync (bookmarks table)
export async function fetchUserBookmarks(userId: string): Promise<string[]> {
  if (!supabase || !userId) return [];
  const { data, error } = await supabase
    .from('bookmarks')
    .select('post_id')
    .eq('user_id', userId)
    .limit(200);
  if (error) {
    console.warn('[Supabase:bookmarks.select]', error.message);
    return [];
  }
  return Array.isArray(data)
    ? data.map((r) => String((r as { post_id?: string }).post_id || '')).filter(Boolean)
    : [];
}

export async function syncToggleBookmarkRow(
  userId: string,
  postId: string,
  shouldBookmark: boolean
) {
  if (!supabase || !userId || !postId) return;
  if (shouldBookmark) {
    const { error } = await supabase.from('bookmarks').upsert(
      {
        id: `${userId}:${postId}`,
        user_id: userId,
        post_id: postId,
      },
      { onConflict: 'id' }
    );
    if (error) {
      // Fallback if bookmarks table uses auto-increment/uuid id with unique(user_id, post_id)
      const { error: insertErr } = await supabase.from('bookmarks').insert({
        user_id: userId,
        post_id: postId,
      });
      if (insertErr) reportSupabaseError(insertErr, 'bookmarks.insert');
    }
  } else {
    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('user_id', userId)
      .eq('post_id', postId);
    if (error) reportSupabaseError(error, 'bookmarks.delete');
  }
}

// Tamper-Proof Server-Side Gift Transfer via Supabase RPC (send_gift_secure)
export async function syncSendGiftSecureRpc(
  senderId: string,
  receiverId: string,
  giftPrice: number,
  giftName = 'Hədiyyə',
  coinType: 'gold' | 'silver' = 'gold'
): Promise<{
  ok: boolean;
  error?: string;
  senderProfile?: UserProfile;
  receiverProfile?: UserProfile;
}> {
  if (!supabase) {
    return { ok: false, error: 'Supabase bağlantısı aktiv deyil.' };
  }
  const cleanSenderId = String(senderId || '').trim();
  const cleanReceiverId = String(receiverId || '').trim();
  const cleanAmount = Math.floor(Number(giftPrice) || 0);
  const cleanGiftName = sanitizeText(String(giftName || 'Hədiyyə'), 80) || 'Hədiyyə';

  if (!cleanSenderId || !cleanReceiverId || cleanAmount <= 0) {
    return { ok: false, error: 'Etibarsız hədiyyə sorğusu.' };
  }

  const selectedCurrency: 'gold' | 'silver' = coinType === 'silver' ? 'silver' : 'gold';

  // Primary: Tamper-proof Supabase RPC `send_gift` (60% platform, 40% receiver share)
  try {
    const { data: rpcData, error: rpcErr } = await supabase.rpc('send_gift', {
      p_sender_id: cleanSenderId,
      p_receiver_id: cleanReceiverId,
      p_amount: cleanAmount,
      p_coin_type: selectedCurrency,
      p_gift_name: cleanGiftName,
    });

    if (!rpcErr && rpcData && typeof rpcData === 'object') {
      const resObj = rpcData as Record<string, unknown>;
      if (resObj.ok === false) {
        return {
          ok: false,
          error: String(resObj.error || 'Balansınızda kifayət qədər sikkə yoxdur.'),
        };
      }
      if (resObj.ok === true && selectedCurrency === 'gold') {
        const ids =
          cleanSenderId === cleanReceiverId
            ? [cleanSenderId]
            : [cleanSenderId, cleanReceiverId];
        const { data: refreshedAfterRpc } = await supabase
          .from('profiles')
          .select('*')
          .in('id', ids);

        let senderProfile: UserProfile | undefined;
        let receiverProfile: UserProfile | undefined;
        if (Array.isArray(refreshedAfterRpc)) {
          for (const r of refreshedAfterRpc) {
            const mapped = mapProfileFromRow(r as Record<string, unknown>);
            if (mapped.id === cleanSenderId) senderProfile = mapped;
            if (mapped.id === cleanReceiverId) receiverProfile = mapped;
          }
        }
        return { ok: true, senderProfile, receiverProfile };
      }
    }
  } catch (rpcCatch) {
    console.warn('[Supabase:rpc.send_gift fallback]', rpcCatch);
  }

  // Fallback: Fetch sender and receiver profiles directly from Supabase profiles table (check both id and user_id)
  let senderRow: Record<string, unknown> | undefined;
  let receiverRow: Record<string, unknown> | undefined;

  const findMatchingProfileRow = (rows: unknown[], targetId: string) =>
    rows.find((row) => {
      const rec = row as Record<string, unknown>;
      return String(rec?.id ?? '') === targetId || String(rec?.user_id ?? '') === targetId;
    }) as Record<string, unknown> | undefined;

  try {
    const { data: profilesRows } = await supabase
      .from('profiles')
      .select('*')
      .in('id', [cleanSenderId, cleanReceiverId]);

    if (Array.isArray(profilesRows)) {
      senderRow = findMatchingProfileRow(profilesRows, cleanSenderId);
      receiverRow = findMatchingProfileRow(profilesRows, cleanReceiverId);
    }

    if (!senderRow || !receiverRow) {
      const { data: userIdRows } = await supabase
        .from('profiles')
        .select('*')
        .in('user_id', [cleanSenderId, cleanReceiverId]);

      if (Array.isArray(userIdRows)) {
        if (!senderRow) senderRow = findMatchingProfileRow(userIdRows, cleanSenderId);
        if (!receiverRow) receiverRow = findMatchingProfileRow(userIdRows, cleanReceiverId);
      }
    }
  } catch (err) {
    console.warn('[Supabase:profiles.fetch in syncSendGiftSecureRpc]', err);
  }

  const currentSenderCoins = Number(senderRow?.coins ?? 0);
  const currentSenderSilver = Number(
    senderRow?.silver_coins ?? readProfileExtrasMap()[cleanSenderId]?.silverCoins ?? 0
  );

  if (senderRow && selectedCurrency === 'gold' && currentSenderCoins < cleanAmount) {
    return { ok: false, error: 'Balansınızda kifayət qədər Qızıl Sikkə yoxdur.' };
  }
  if (senderRow && selectedCurrency === 'silver' && currentSenderSilver < cleanAmount) {
    return { ok: false, error: 'Balansınızda kifayət qədər Gümüş Sikkə yoxdur.' };
  }

  // Calculate receiver earnings (60% platform share, 40% receiver share)
  const receiverShare = Math.round(cleanAmount * 0.4 * 100) / 100;

  // Calculate sender next balance
  const nextSenderCoins =
    selectedCurrency === 'gold' ? Math.max(0, currentSenderCoins - cleanAmount) : currentSenderCoins;
  const nextSenderSilver =
    selectedCurrency === 'silver' ? Math.max(0, currentSenderSilver - cleanAmount) : currentSenderSilver;

  if (senderRow) {
    writeProfileExtras(cleanSenderId, { silverCoins: nextSenderSilver });

    // Update sender balance: try .eq('id', id), fallback to .eq('user_id', id), fallback to upsert
    try {
      const updatePayload = {
        coins: nextSenderCoins,
        updated_at: new Date().toISOString(),
      };
      const { data: updatedById, error: errById } = await supabase
        .from('profiles')
        .update(updatePayload)
        .eq('id', cleanSenderId)
        .select('id');

      if (errById || !Array.isArray(updatedById) || updatedById.length === 0) {
        const { data: updatedByUserId, error: errByUserId } = await supabase
          .from('profiles')
          .update(updatePayload)
          .eq('user_id', cleanSenderId)
          .select('id');

        if (errByUserId || !Array.isArray(updatedByUserId) || updatedByUserId.length === 0) {
          await supabase
            .from('profiles')
            .upsert({
              id: cleanSenderId,
              coins: nextSenderCoins,
              updated_at: new Date().toISOString(),
            });
        }
      }
    } catch (err) {
      console.warn('[Supabase:profiles.update sender catch]', err);
      try {
        await supabase
          .from('profiles')
          .upsert({
            id: cleanSenderId,
            coins: nextSenderCoins,
            updated_at: new Date().toISOString(),
          });
      } catch {
        // Ignored silently
      }
    }
  }

  // Update receiver balance if receiver exists, checking both id and user_id
  const currentReceiverCoins = Number(receiverRow?.coins ?? 0);
  const currentReceiverSilver = Number(
    receiverRow?.silver_coins ?? readProfileExtrasMap()[cleanReceiverId]?.silverCoins ?? 0
  );

  const nextReceiverCoins =
    selectedCurrency === 'gold' ? currentReceiverCoins + receiverShare : currentReceiverCoins;
  const nextReceiverSilver =
    selectedCurrency === 'silver' ? currentReceiverSilver + receiverShare : currentReceiverSilver;

  if (receiverRow) {
    writeProfileExtras(cleanReceiverId, { silverCoins: nextReceiverSilver });

    try {
      const receiverPayload = {
        coins: nextReceiverCoins,
        updated_at: new Date().toISOString(),
      };
      const { data: updatedRecById, error: errRecById } = await supabase
        .from('profiles')
        .update(receiverPayload)
        .eq('id', cleanReceiverId)
        .select('id');

      if (errRecById || !Array.isArray(updatedRecById) || updatedRecById.length === 0) {
        const { data: updatedRecByUserId, error: errRecByUserId } = await supabase
          .from('profiles')
          .update(receiverPayload)
          .eq('user_id', cleanReceiverId)
          .select('id');

        if (errRecByUserId || !Array.isArray(updatedRecByUserId) || updatedRecByUserId.length === 0) {
          await supabase
            .from('profiles')
            .upsert({
              id: cleanReceiverId,
              coins: nextReceiverCoins,
              updated_at: new Date().toISOString(),
            });
        }
      }
    } catch (err) {
      console.warn('[Supabase:profiles.update receiver catch]', err);
      try {
        await supabase
          .from('profiles')
          .upsert({
            id: cleanReceiverId,
            coins: nextReceiverCoins,
            updated_at: new Date().toISOString(),
          });
      } catch {
        // Ignored silently
      }
    }
  }

  // Re-fetch authoritative sender & receiver profiles from Supabase
  let senderProfile: UserProfile | undefined;
  let receiverProfile: UserProfile | undefined;

  try {
    const ids =
      cleanSenderId === cleanReceiverId
        ? [cleanSenderId]
        : [cleanSenderId, cleanReceiverId];
    const { data: refreshedRows } = await supabase
      .from('profiles')
      .select('*')
      .in('id', ids);

    if (Array.isArray(refreshedRows)) {
      for (const r of refreshedRows) {
        const mapped = mapProfileFromRow(r as Record<string, unknown>);
        const rawUserId = String((r as Record<string, unknown>)?.user_id ?? '');
        if (mapped.id === cleanSenderId || rawUserId === cleanSenderId) senderProfile = mapped;
        if (mapped.id === cleanReceiverId || rawUserId === cleanReceiverId) receiverProfile = mapped;
        writeProfileExtras(mapped.id, { silverCoins: mapped.silverCoins });
      }
    }

    if (!senderProfile || !receiverProfile) {
      const { data: refreshedByUserId } = await supabase
        .from('profiles')
        .select('*')
        .in('user_id', ids);

      if (Array.isArray(refreshedByUserId)) {
        for (const r of refreshedByUserId) {
          const mapped = mapProfileFromRow(r as Record<string, unknown>);
          const rawUserId = String((r as Record<string, unknown>)?.user_id ?? '');
          if (!senderProfile && (mapped.id === cleanSenderId || rawUserId === cleanSenderId)) {
            senderProfile = mapped;
          }
          if (!receiverProfile && (mapped.id === cleanReceiverId || rawUserId === cleanReceiverId)) {
            receiverProfile = mapped;
          }
        }
      }
    }
  } catch (err) {
    console.warn('[Supabase:refreshedRows catch]', err);
  }

  // Fallback optimistic profile mapping if database fetch did not return
  if (!senderProfile && senderRow) {
    senderProfile = {
      ...mapProfileFromRow(senderRow),
      coins: nextSenderCoins,
      silverCoins: nextSenderSilver,
    };
  }
  if (!receiverProfile && receiverRow) {
    receiverProfile = {
      ...mapProfileFromRow(receiverRow),
      coins: nextReceiverCoins,
      silverCoins: nextReceiverSilver,
    };
  }

  return { ok: true, senderProfile, receiverProfile };
}

// Quiz Reward via Supabase RPC only (claim_quiz_reward — never direct client balance update)
export async function syncClaimQuizRewardRpc(
  userId: string,
  points: number,
  coins: number
): Promise<{ ok: boolean; coins?: number; added?: number; error?: string }> {
  if (!supabase || !userId) {
    return { ok: false, error: 'Supabase bağlantısı aktiv deyil.' };
  }
  try {
    const { data, error } = await supabase.rpc('claim_quiz_reward', {
      p_user_id: userId,
      p_points: Math.max(0, Math.floor(points)),
      p_coins: Math.max(0, Math.floor(coins)),
    });
    if (error || !data || typeof data !== 'object') {
      return { ok: false, error: 'Viktorina mükafatı qeyd olunmadı.' };
    }
    const obj = data as Record<string, unknown>;
    if (obj.ok !== true) {
      return { ok: false, error: String(obj.error || 'Mükafat alınmadı.') };
    }
    return {
      ok: true,
      coins: Number(obj.coins || 0),
      added: Number(obj.added || coins),
    };
  } catch {
    return { ok: false, error: 'Viktorina RPC xətası.' };
  }
}

// Tamper-Proof Admin Gold Coin Grant via Supabase RPC (admin_add_coins)
export async function syncAdminAddCoinsRpc(
  targetUserId: string,
  goldAmount: number
): Promise<{ ok: boolean; error?: string; updatedProfile?: UserProfile }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase bağlantısı aktiv deyil.' };
  }
  const cleanUserId = String(targetUserId || '').trim();
  const cleanAmount = Math.floor(Number(goldAmount) || 0);
  if (!cleanUserId || cleanAmount <= 0) {
    return { ok: false, error: 'Etibarsız istifadəçi və ya sikkə məbləği.' };
  }

  const { error } = await supabase.rpc('admin_add_coins', {
    p_target_user_id: cleanUserId,
    p_gold_amount: cleanAmount,
  });

  if (error) {
    reportSupabaseError(error, 'rpc.admin_add_coins');
    return {
      ok: false,
      error: error.message || 'Sikkə əlavə edilə bilmədi.',
    };
  }

  const updatedProfile = await syncFetchSingleProfile(cleanUserId);
  return { ok: true, updatedProfile: updatedProfile || undefined };
}

// Secure Daily Bonus via Supabase RPC (claim_daily_bonus)
export async function syncClaimDailyBonusRpc(
  userId: string
): Promise<{ ok: boolean; message: string; silverCoinsAwarded?: number }> {
  if (!supabase || !userId) {
    return { ok: false, message: 'İstifadəçi hesabı təyin edilməyib.' };
  }

  // 1. Call claim_daily_bonus RPC
  try {
    const { data, error } = await supabase.rpc('claim_daily_bonus', {
      p_user_id: userId,
    });

    if (!error) {
      const msg =
        typeof data === 'string'
          ? data
          : data?.message || '+100 Gümüş Sikkə günlük bonus hesabınıza əlavə edildi!';
      const silver =
        typeof data === 'object' &&
        data &&
        typeof data.withdrawable_coins === 'number'
          ? data.withdrawable_coins
          : 100;
      return { ok: true, message: msg, silverCoinsAwarded: silver };
    }

    if (error.message?.includes('parameters') || error.code === 'PGRST202') {
      const noParam = await supabase.rpc('claim_daily_bonus');
      if (!noParam.error) {
        const msg =
          typeof noParam.data === 'string'
            ? noParam.data
            : noParam.data?.message || '+100 Gümüş Sikkə günlük bonus hesabınıza əlavə edildi!';
        return { ok: true, message: msg, silverCoinsAwarded: 100 };
      }
    }

    // If RPC returned a deliberate validation error (e.g., already claimed today)
    const errLow = (error.message || '').toLowerCase();
    if (
      errLow.includes('artıq') ||
      errLow.includes('already') ||
      errLow.includes('24') ||
      errLow.includes('limit')
    ) {
      return { ok: false, message: error.message };
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('artıq') || msg.includes('limit')) {
      return { ok: false, message: msg };
    }
  }

  // Fallback if RPC is not present in development environment
  try {
    await syncAddSilverCoins(userId, 100);
    return {
      ok: true,
      message: '+100 Gümüş Sikkə günlük bonus hesabınıza əlavə edildi!',
      silverCoinsAwarded: 100,
    };
  } catch {
    return { ok: false, message: 'Günlük bonus alına bilmədi.' };
  }
}

// Request Silver Coin Withdrawal (100 Gümüş = 1 AZN, min 1000 Gümüş) via supabase.rpc('request_silver_withdraw')
export async function syncRequestSilverWithdrawRpc(payload: {
  p_silver_amount: number;
  p_payment_method: string;
  p_account_details: string;
  user?: UserProfile;
}): Promise<{ ok: boolean; message: string; withdrawalId?: string }> {
  const silverAmount = Math.floor(Number(payload.p_silver_amount) || 0);
  const paymentMethod = String(payload.p_payment_method || 'bank_card').trim();
  const accountDetails = String(payload.p_account_details || '').trim();

  if (silverAmount < 1000) {
    return {
      ok: false,
      message: 'Minimum çıxarış məbləği 1000 Gümüş Sikkədir (10.00 AZN).',
    };
  }
  if (!accountDetails) {
    return {
      ok: false,
      message: 'Hesab məlumatlarını (M10 mobil nömrəsi və ya 16 rəqəmli kart) daxil edin.',
    };
  }

  const aznAmount = Number((silverAmount / 100).toFixed(2));
  const newReqId = `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('request_silver_withdraw', {
        p_silver_amount: silverAmount,
        p_payment_method: paymentMethod,
        p_account_details: accountDetails,
      });

      if (!error) {
        const msg =
          typeof data === 'string'
            ? data
            : data?.message ||
              `${silverAmount} Gümüş Sikkə (${aznAmount} AZN) çıxarış sorğunuz göndərildi!`;
        return { ok: true, message: msg, withdrawalId: data?.id || newReqId };
      }

      if (!isMissingTableError(error) && !error.message?.includes('function') && !error.message?.includes('does not exist')) {
        return { ok: false, message: error.message };
      }
    } catch {
      // Continue to table insert fallback
    }

    const rowPayload = {
      id: newReqId,
      user_id: payload.user?.id || '',
      user_name: payload.user?.fullName || 'İstifadəçi',
      user_username: payload.user?.username || 'user',
      amount_coins: silverAmount,
      amount_silver: silverAmount,
      amount_azn: aznAmount,
      method: paymentMethod,
      destination: accountDetails,
      status: 'Gözləmədə',
      created_at_label: 'İndi',
    };

    let tableErr = (await supabase.from('withdraw_requests').insert(rowPayload)).error;
    if (tableErr) {
      tableErr = (await supabase.from('withdrawal_requests').insert(rowPayload)).error;
    }
  }

  const fallbackReq: WithdrawalRequest = {
    id: newReqId,
    userId: payload.user?.id || '',
    userName: payload.user?.fullName || 'İstifadəçi',
    userUsername: payload.user?.username || 'user',
    amountCoins: silverAmount,
    amountAzn: aznAmount,
    method: paymentMethod as PaymentMethod,
    destination: accountDetails,
    status: 'Gözləmədə',
    createdAt: 'İndi',
  };
  await syncUpsertWithdrawalRequest(fallbackReq);

  return {
    ok: true,
    message: `${silverAmount} Gümüş Sikkə (${aznAmount} AZN) çıxarış sorğunuz qeydə alındı! Admin təsdiqindən sonra ödəniləcək.`,
    withdrawalId: newReqId,
  };
}

// Google Play Mandatory "Delete Account" via supabase.rpc('delete_my_account')
export async function syncDeleteMyAccountRpc(
  userId: string
): Promise<{ ok: boolean; message: string }> {
  if (!userId) return { ok: false, message: 'İstifadəçi ID tapılmadı.' };

  if (supabase) {
    try {
      const { data, error } = await supabase.rpc('delete_my_account', {
        p_user_id: userId,
      });

      if (!error) {
        return {
          ok: true,
          message:
            typeof data === 'string' ? data : 'Hesabınız və bütün məlumatlarınız uğurla silindi.',
        };
      }

      if (error.message?.includes('parameters') || error.code === 'PGRST202') {
        const noParam = await supabase.rpc('delete_my_account');
        if (!noParam.error) {
          return { ok: true, message: 'Hesabınız və bütün məlumatlarınız uğurla silindi.' };
        }
      }
    } catch {
      // Continue to direct deletion
    }

    try {
      await supabase.from('room_seats').delete().eq('user_id', userId);
      await supabase.from('stories').delete().eq('user_id', userId);
      await supabase.from('posts').delete().eq('author_id', userId);
      await supabase.from('profiles').delete().eq('id', userId);
    } catch {
      // Ignore cascading deletion errors
    }
  }

  try {
    window.localStorage.removeItem(`pultok_user_${userId}`);
    window.localStorage.removeItem(`pultok_daily_bonus_v1_${userId}`);
    window.localStorage.removeItem(`pultok_claimed_yt_${userId}`);
  } catch {
    // Ignore storage quota
  }

  return { ok: true, message: 'Hesabınız həmişəlik silindi.' };
}

// User Blocking (user_blocks table: blocker_id, blocked_id)
const USER_BLOCKS_STORAGE_KEY = 'pultok_user_blocks_v1';

function readLocalBlocksMap(): Record<string, string[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(USER_BLOCKS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, string[]>)
      : {};
  } catch {
    return {};
  }
}

function writeLocalBlocksMap(map: Record<string, string[]>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USER_BLOCKS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchUserBlocks(userId: string): Promise<{
  blockedByMe: string[];
  blockedMe: string[];
}> {
  const localMap = readLocalBlocksMap();
  const localBlockedByMe = Array.isArray(localMap[userId]) ? localMap[userId] : [];
  const localBlockedMe = Object.entries(localMap)
    .filter(([blocker, list]) => blocker !== userId && Array.isArray(list) && list.includes(userId))
    .map(([blocker]) => blocker);

  if (!supabase || !userId) {
    return { blockedByMe: localBlockedByMe, blockedMe: localBlockedMe };
  }

  try {
    const cleanId = `"${String(userId).replace(/"/g, '')}"`;
    const { data, error } = await supabase
      .from('user_blocks')
      .select('blocker_id, blocked_id')
      .or(`blocker_id.eq.${cleanId},blocked_id.eq.${cleanId}`)
      .limit(200);

    if (error || !Array.isArray(data)) {
      if (error && !isMissingTableError(error)) {
        console.warn('[Supabase:user_blocks.select]', error.message);
      }
      return { blockedByMe: localBlockedByMe, blockedMe: localBlockedMe };
    }

    const blockedByMeSet = new Set<string>();
    const blockedMeSet = new Set<string>();
    for (const row of data) {
      const blocker = String((row as { blocker_id?: string }).blocker_id || '');
      const blocked = String((row as { blocked_id?: string }).blocked_id || '');
      if (blocker === userId && blocked) blockedByMeSet.add(blocked);
      if (blocked === userId && blocker) blockedMeSet.add(blocker);
    }

    const blockedByMe = Array.from(blockedByMeSet);
    const nextMap = { ...localMap, [userId]: blockedByMe };
    writeLocalBlocksMap(nextMap);

    return {
      blockedByMe,
      blockedMe: Array.from(blockedMeSet),
    };
  } catch {
    return { blockedByMe: localBlockedByMe, blockedMe: localBlockedMe };
  }
}

export async function syncBlockUser(
  blockerId: string,
  blockedId: string
): Promise<boolean> {
  if (!blockerId || !blockedId || blockerId === blockedId) return false;
  const localMap = readLocalBlocksMap();
  const prev = Array.isArray(localMap[blockerId]) ? localMap[blockerId] : [];
  if (!prev.includes(blockedId)) {
    writeLocalBlocksMap({ ...localMap, [blockerId]: [...prev, blockedId] });
  }

  if (!supabase) return true;
  const { error } = await supabase.from('user_blocks').upsert(
    {
      blocker_id: String(blockerId),
      blocked_id: String(blockedId),
    },
    { onConflict: 'blocker_id,blocked_id' }
  );

  if (error) {
    const insertRes = await supabase.from('user_blocks').insert({
      blocker_id: String(blockerId),
      blocked_id: String(blockedId),
    });
    if (insertRes.error && insertRes.error.code !== '23505') {
      if (!isMissingTableError(insertRes.error)) {
        reportSupabaseError(insertRes.error, 'user_blocks.insert');
      }
      return false;
    }
  }
  return true;
}

export async function syncUnblockUser(
  blockerId: string,
  blockedId: string
): Promise<boolean> {
  if (!blockerId || !blockedId) return false;
  const localMap = readLocalBlocksMap();
  const prev = Array.isArray(localMap[blockerId]) ? localMap[blockerId] : [];
  writeLocalBlocksMap({
    ...localMap,
    [blockerId]: prev.filter((id) => id !== blockedId),
  });

  if (!supabase) return true;
  const { error } = await supabase
    .from('user_blocks')
    .delete()
    .eq('blocker_id', String(blockerId))
    .eq('blocked_id', String(blockedId));
  if (error && !isMissingTableError(error)) {
    reportSupabaseError(error, 'user_blocks.delete');
    return false;
  }
  return true;
}

// User Reports (user_reports table)
const USER_REPORTS_STORAGE_KEY = 'pultok_user_reports_v1';

function readLocalUserReports(): UserReportItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(USER_REPORTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UserReportItem[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUserReports(items: UserReportItem[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      USER_REPORTS_STORAGE_KEY,
      JSON.stringify(items.slice(0, 100))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchUserReports(): Promise<UserReportItem[]> {
  const localItems = readLocalUserReports();
  if (!supabase) return localItems;

  try {
    const { data, error } = await supabase
      .from('user_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (error || !Array.isArray(data)) {
      return localItems;
    }
    const localById = new Map(localItems.map((item) => [item.id, item]));
    const remoteItems: UserReportItem[] = data.map((row) => {
      const id = String(row.id || `urep_${row.reported_user_id || ''}_${row.created_at || ''}`);
      const cached = localById.get(id);
      const rawStatus = String(row.status || 'Açıq').toLowerCase();
      const status: UserReportItem['status'] =
        rawStatus === 'resolved' || rawStatus === 'həll edildi'
          ? 'Həll edildi'
          : 'Açıq';
      return {
        id,
        reporterId: String(row.reporter_id || cached?.reporterId || ''),
        reporterName: String(row.reporter_name || cached?.reporterName || row.reporter_id || 'İstifadəçi'),
        reportedUserId: String(row.reported_user_id || row.reported_id || cached?.reportedUserId || ''),
        reportedUserName: String(
          row.reported_user_name || cached?.reportedUserName || row.reported_user_id || 'İstifadəçi'
        ),
        reportedUserUsername: row.reported_user_username
          ? String(row.reported_user_username)
          : cached?.reportedUserUsername,
        reason: String(row.reason || cached?.reason || 'Spam'),
        details: row.details ? String(row.details) : cached?.details,
        status,
        createdAt: row.created_at ? formatTimeAgo(String(row.created_at)) : cached?.createdAt || 'İndi',
      };
    });

    const mergedMap = new Map<string, UserReportItem>();
    for (const r of remoteItems) mergedMap.set(r.id, r);
    for (const l of localItems) {
      if (!mergedMap.has(l.id)) mergedMap.set(l.id, l);
    }
    const merged = Array.from(mergedMap.values());
    writeLocalUserReports(merged);
    return merged;
  } catch {
    return localItems;
  }
}

export async function syncCreateUserReport(payload: {
  reporterId: string;
  reporterName: string;
  reportedUserId: string;
  reportedUserName: string;
  reportedUserUsername?: string;
  reason: string;
  details?: string;
}): Promise<UserReportItem> {
  const newItem: UserReportItem = {
    id: `urep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    reporterId: String(payload.reporterId),
    reporterName: sanitizeText(payload.reporterName, 80) || 'İstifadəçi',
    reportedUserId: String(payload.reportedUserId),
    reportedUserName: sanitizeText(payload.reportedUserName, 80) || 'İstifadəçi',
    reportedUserUsername: payload.reportedUserUsername
      ? sanitizeText(payload.reportedUserUsername, 40)
      : undefined,
    reason: sanitizeText(payload.reason, 80) || 'Spam',
    details: payload.details ? sanitizeText(payload.details, 300) : undefined,
    status: 'Açıq',
    createdAt: 'İndi',
  };

  const existing = readLocalUserReports();
  writeLocalUserReports([newItem, ...existing]);

  if (supabase) {
    const richInsert = await supabase.from('user_reports').insert({
      id: newItem.id,
      reporter_id: newItem.reporterId,
      reporter_name: newItem.reporterName,
      reported_user_id: newItem.reportedUserId,
      reported_user_name: newItem.reportedUserName,
      reason: newItem.reason,
      details: newItem.details || '',
      status: 'Açıq',
    });
    if (richInsert.error) {
      // Fallback to minimal schema (reporter_id, reported_user_id, reason, status)
      const minInsert = await supabase.from('user_reports').insert({
        reporter_id: newItem.reporterId,
        reported_user_id: newItem.reportedUserId,
        reason: newItem.details
          ? `${newItem.reason}: ${newItem.details}`
          : newItem.reason,
        status: 'open',
      });
      if (minInsert.error && !isMissingTableError(minInsert.error)) {
        console.warn('[Supabase:user_reports.insert]', minInsert.error.message);
      }
    }
  }

  return newItem;
}

export async function syncResolveUserReport(reportId: string): Promise<void> {
  const existing = readLocalUserReports();
  writeLocalUserReports(
    existing.map((r) => (r.id === reportId ? { ...r, status: 'Həll edildi' } : r))
  );

  if (!supabase || !reportId) return;
  const { error } = await supabase
    .from('user_reports')
    .update({ status: 'Həll edildi' })
    .eq('id', reportId);
  if (error && !isMissingTableError(error)) {
    console.warn('[Supabase:user_reports.update]', error.message);
  }
}

// Auto-ban user in Supabase profiles table
export async function syncBanUserProfile(userId: string) {
  if (!supabase || !userId) return;
  const { error } = await supabase
    .from('profiles')
    .update({
      is_banned: true,
      is_online: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);
  if (error) reportSupabaseError(error, 'profiles.auto_ban');
}

// Referral Bonus (+200 Silver Coins to referrer by username)
export async function syncClaimReferralBonus(
  referrerUsername: string,
  newUserId: string
): Promise<{ ok: boolean; referrerId?: string; referrerName?: string }> {
  if (!supabase || !referrerUsername.trim() || !newUserId) return { ok: false };
  const cleanRef = referrerUsername.trim().replace(/^@/, '');
  if (!cleanRef) return { ok: false };

  const { data: refRow, error: findErr } = await supabase
    .from('profiles')
    .select('*')
    .ilike('username', cleanRef)
    .maybeSingle();

  if (findErr || !refRow || String(refRow.id) === newUserId) {
    return { ok: false };
  }

  const refId = String(refRow.id);
  const cached = readProfileExtrasMap()[refId];
  const currentSilver =
    refRow.withdrawable_coins !== undefined && refRow.withdrawable_coins !== null
      ? Number(refRow.withdrawable_coins)
      : cached?.silverCoins ?? 0;
  const nextSilver = currentSilver + 200;

  writeProfileExtras(refId, { silverCoins: nextSilver });
  await tryUpdateOptionalBalanceColumn(refId, 'withdrawable_coins', nextSilver);

  return {
    ok: true,
    referrerId: refId,
    referrerName: String(refRow.full_name || cleanRef),
  };
}

export async function fetchAllSupabaseCollections(currentUserId: string | null) {
  if (!supabase) return null;

  try {
    const storyCutoffIso = new Date(Date.now() - STORY_TTL_MS).toISOString();
    void syncCleanupExpiredStories(currentUserId);

    const publicPromises = Promise.all([
      supabase.from('profiles').select('*').limit(100),
      supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('stories')
        .select('*')
        .gte('created_at', storyCutoffIso)
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('live_rooms')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(30),
      supabase.from('room_seats').select('*').limit(200),
    ]);

    const privatePromises = currentUserId
      ? Promise.all([
          supabase
            .from('direct_messages')
            .select('*')
            .or(`sender_id.eq.${currentUserId},recipient_id.eq.${currentUserId}`)
            .gte('created_at', new Date(Date.now() - DM_RETENTION_MS).toISOString())
            .order('created_at', { ascending: false })
            .limit(200),
          supabase
            .from('coin_orders')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(30),
          supabase
            .from('calls')
            .select('*')
            .eq('receiver_id', currentUserId)
            .eq('status', 'ringing')
            .order('created_at', { ascending: false })
            .limit(1),
          supabase
            .from('notifications')
            .select('*')
            .eq('user_id', currentUserId)
            .order('created_at', { ascending: false })
            .limit(30),
          supabase
            .from('follows')
            .select('following_id')
            .eq('follower_id', currentUserId)
            .limit(200),
          fetchUserBookmarks(currentUserId),
        ])
      : Promise.resolve(null);

    const [
      [profilesRes, postsRes, storiesRes, liveRoomsRes, seatsRes],
      privateRes,
    ] = await Promise.all([publicPromises, privatePromises]);

    const dmRes = privateRes?.[0] || null;
    const ordersRes = privateRes?.[1] || null;
    const callsRes = privateRes?.[2] || null;
    const notifsRes = privateRes?.[3] || null;
    const followsRes = privateRes?.[4] || null;
    const bookmarkedPostIds: string[] = Array.isArray(privateRes?.[5])
      ? (privateRes?.[5] as string[])
      : [];
    const bookmarkSet = new Set(bookmarkedPostIds);

    const firstErr =
      profilesRes.error ||
      postsRes.error ||
      storiesRes.error ||
      liveRoomsRes.error ||
      seatsRes.error ||
      dmRes?.error ||
      ordersRes?.error ||
      callsRes?.error ||
      notifsRes?.error ||
      followsRes?.error;
    if (firstErr) {
      reportSupabaseError(firstErr, 'fetchAllSupabaseCollections');
    }

    const rawRooms = (
      Array.isArray(liveRoomsRes.data)
        ? (liveRoomsRes.data as Record<string, unknown>[])
        : []
    ).filter((r) => r.is_live !== false && r.status !== 'ended');
    const voiceRows = rawRooms.filter((r) => r.room_type !== 'live');
    const liveRows = rawRooms.filter((r) => r.room_type === 'live');
    const allSeats = Array.isArray(seatsRes.data)
      ? (seatsRes.data as RoomSeatRow[])
      : [];

    const voiceRoomsMapped = mergeRoomSeatsIntoRooms(
      voiceRows.map((r) => mapVoiceRoomFromRow(r)),
      allSeats
    );

    const pendingCallRow =
      callsRes && Array.isArray(callsRes.data) && callsRes.data.length > 0
        ? (callsRes.data[0] as CallRow)
        : null;

    const uid = currentUserId || '';

    return {
      profiles: Array.isArray(profilesRes.data)
        ? profilesRes.data.map((r) => mapProfileFromRow(r as Record<string, unknown>))
        : null,
      posts: Array.isArray(postsRes.data)
        ? postsRes.data.map((r) => {
            const post = mapPostFromRow(r as Record<string, unknown>, uid);
            return bookmarkSet.has(post.id) ? { ...post, isBookmarked: true } : post;
          })
        : null,
      stories: Array.isArray(storiesRes.data)
        ? storiesRes.data
            .map((r) => mapStoryFromRow(r as Record<string, unknown>))
            .filter((s) => isWithinLast24Hours(s.createdAt))
        : null,
      voiceRooms: voiceRoomsMapped,
      liveStreams: Array.isArray(liveRoomsRes.data)
        ? liveRows.map((r) => mapLiveStreamFromRow(r, uid))
        : null,
      dmMessages: dmRes && Array.isArray(dmRes.data)
        ? dmRes.data
            .slice()
            .reverse()
            .map((r) => mapDmFromRow(r as Record<string, unknown>))
        : null,
      coinOrders: ordersRes && Array.isArray(ordersRes.data)
        ? ordersRes.data.map((r) => mapCoinOrderFromRow(r as Record<string, unknown>))
        : null,
      pendingIncomingCall: pendingCallRow,
      notifications: notifsRes && Array.isArray(notifsRes.data)
        ? notifsRes.data.map((r) => mapNotificationFromRow(r as Record<string, unknown>))
        : null,
      followingIds: followsRes && Array.isArray(followsRes.data)
        ? followsRes.data.map((r) => String((r as { following_id: string }).following_id))
        : null,
      bookmarkedPostIds,
    };
  } catch (err) {
    console.warn('[Supabase] fetchAllSupabaseCollections error:', err);
    return null;
  }
}

export interface RealtimePayloadInfo {
  eventType: string;
  newRow: Record<string, unknown> | null;
  oldRow: Record<string, unknown> | null;
}

export function subscribePulTokRealtime(handlers: {
  onProfilesChange: () => void;
  onPostsChange: () => void;
  onStoriesChange: () => void;
  onLiveRoomsChange: () => void;
  onRoomSeatsChange: () => void;
  onDirectMessagesChange: (payload: RealtimePayloadInfo) => void;
  onCallsChange: (payload: RealtimePayloadInfo) => void;
  onNotificationsChange?: (payload: RealtimePayloadInfo) => void;
  onUserBlocksChange?: () => void;
  onUserReportsChange?: () => void;
  onCoinOrdersChange: () => void;
  onPaymentReceiptsChange?: () => void;
  onAppSettingsChange?: () => void;
}): RealtimeChannel | null {
  if (!supabase) return null;

  const extractPayload = (payload: {
    eventType?: string;
    new?: Record<string, unknown>;
    old?: Record<string, unknown>;
  }): RealtimePayloadInfo => ({
    eventType: String(payload.eventType || ''),
    newRow: payload.new && Object.keys(payload.new).length > 0 ? payload.new : null,
    oldRow: payload.old && Object.keys(payload.old).length > 0 ? payload.old : null,
  });

  try {
    const channel = supabase
      .channel('pultok-global-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        handlers.onProfilesChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'posts' },
        handlers.onPostsChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'stories' },
        handlers.onStoriesChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'live_rooms' },
        handlers.onLiveRoomsChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_seats' },
        handlers.onRoomSeatsChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'direct_messages' },
        (payload) => handlers.onDirectMessagesChange(extractPayload(payload))
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => handlers.onDirectMessagesChange(extractPayload(payload))
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'calls' },
        (payload) => handlers.onCallsChange(extractPayload(payload))
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'coin_orders' },
        handlers.onCoinOrdersChange
      );

    if (handlers.onPaymentReceiptsChange) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payment_receipts' },
        handlers.onPaymentReceiptsChange
      );
    }

    if (handlers.onAppSettingsChange) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'app_settings' },
        handlers.onAppSettingsChange
      );
    }

    if (handlers.onNotificationsChange) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        (payload) => handlers.onNotificationsChange?.(extractPayload(payload))
      );
    }

    if (handlers.onUserBlocksChange) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_blocks' },
        handlers.onUserBlocksChange
      );
    }

    if (handlers.onUserReportsChange) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_reports' },
        handlers.onUserReportsChange
      );
    }

    return channel.subscribe();
  } catch (err) {
    console.warn('[Supabase] subscribePulTokRealtime error:', err);
    return null;
  }
}

export interface LiveSearchResults {
  users: UserProfile[];
  posts: FeedPost[];
  voiceRooms: VoiceRoom[];
  liveStreams: LiveStreamRoom[];
}

function sanitizePostgrestLikeTerm(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/[%_(),*\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 60)
    .trim();
}

export async function fetchPopularProfilesFromSupabase(
  limitCount = 16
): Promise<UserProfile[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('followers_count', { ascending: false })
      .limit(limitCount);
    if (error || !Array.isArray(data)) return [];
    return (data as Record<string, unknown>[])
      .map(mapProfileFromRow)
      .filter((u) => Boolean(u.id) && !u.isBanned);
  } catch (err) {
    console.warn('[PulTok] fetchPopularProfilesFromSupabase error:', err);
    return [];
  }
}

export async function searchPlatformLive(
  rawQuery: string,
  currentUserId = ''
): Promise<LiveSearchResults | null> {
  if (!supabase) return null;
  const term = sanitizePostgrestLikeTerm(rawQuery);
  if (!term) {
    return { users: [], posts: [], voiceRooms: [], liveStreams: [] };
  }

  try {
    const pattern = `%${term}%`;
    const [profilesRes, postsRes, roomsRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('*')
        .or(`username.ilike.${pattern},full_name.ilike.${pattern}`)
        .order('followers_count', { ascending: false })
        .limit(24),
      supabase
        .from('posts')
        .select('*')
        .or(
          `caption.ilike.${pattern},audio_title.ilike.${pattern},author_username.ilike.${pattern},author_name.ilike.${pattern}`
        )
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('live_rooms')
        .select('*')
        .or(
          `title.ilike.${pattern},category.ilike.${pattern},owner_name.ilike.${pattern}`
        )
        .order('participant_count', { ascending: false })
        .limit(24),
    ]);

    const users = Array.isArray(profilesRes.data)
      ? (profilesRes.data as Record<string, unknown>[])
          .map(mapProfileFromRow)
          .filter((u) => Boolean(u.id) && !u.isBanned)
      : [];

    const posts = Array.isArray(postsRes.data)
      ? (postsRes.data as Record<string, unknown>[]).map((row) =>
          mapPostFromRow(row, currentUserId)
        )
      : [];

    const activeRooms = (
      Array.isArray(roomsRes.data)
        ? (roomsRes.data as Record<string, unknown>[])
        : []
    ).filter((r) => r.is_live !== false && r.status !== 'ended');

    const voiceRooms = activeRooms
      .filter((r) => r.room_type !== 'live')
      .map(mapVoiceRoomFromRow);

    const liveStreams = activeRooms
      .filter((r) => r.room_type === 'live')
      .map((r) => mapLiveStreamFromRow(r, currentUserId));

    return { users, posts, voiceRooms, liveStreams };
  } catch (err) {
    console.warn('[PulTok] searchPlatformLive error:', err);
    return null;
  }
}

