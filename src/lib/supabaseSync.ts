import type { RealtimeChannel } from '@supabase/supabase-js';
import { ASSETS, OWNER_EMAIL } from '../data/seedData';
import type {
  DirectChatMessage,
  FeedComment,
  FeedPost,
  LiveStreamRoom,
  PaymentReceiptRequest,
  RoomChatMessage,
  StoryItem,
  UserProfile,
  VoiceRoom,
  VoiceSeat,
} from '../types/pultok';
import { supabase } from './supabase';

// Row <-> Domain Mappers
export function mapProfileFromRow(row: Record<string, unknown>): UserProfile {
  const email = String(row.email || '');
  const rawRole = String(row.role || 'user');
  const role =
    email.toLowerCase() === OWNER_EMAIL
      ? 'owner'
      : rawRole === 'owner' || rawRole === 'superadmin' || rawRole === 'admin'
      ? rawRole
      : 'user';

  return {
    id: String(row.id || ''),
    email,
    fullName: String(row.full_name || 'İstifadəçi'),
    username: String(row.username || 'istifadeci'),
    bio: String(row.bio || ''),
    avatarUrl: String(row.avatar_url || ASSETS.vipAvatar),
    coins: Number(row.coins ?? 1000),
    withdrawableCoins: Number(row.withdrawable_coins ?? 0),
    diamonds: Number(row.diamonds ?? 0),
    followersCount: Number(row.followers_count ?? 0),
    followingCount: Number(row.following_count ?? 0),
    likesCount: Number(row.likes_count ?? 0),
    isVip: Boolean(row.is_vip),
    isOnline: row.is_online !== false,
    role,
    isBanned: Boolean(row.is_banned),
  };
}

export function mapProfileToRow(p: UserProfile) {
  return {
    id: p.id,
    email: p.email,
    full_name: p.fullName,
    username: p.username,
    bio: p.bio,
    avatar_url: p.avatarUrl,
    coins: p.coins,
    withdrawable_coins: p.withdrawableCoins,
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

export function mapPostFromRow(
  row: Record<string, unknown>,
  currentUserId: string
): FeedPost {
  const likedBy = Array.isArray(row.liked_by)
    ? (row.liked_by as string[])
    : [];
  const comments = Array.isArray(row.comments)
    ? (row.comments as FeedComment[])
    : [];
  return {
    id: String(row.id || ''),
    authorId: String(row.author_id || ''),
    authorName: String(row.author_name || ''),
    authorUsername: String(row.author_username || ''),
    authorAvatarUrl: String(row.author_avatar_url || ASSETS.vipAvatar),
    caption: String(row.caption || ''),
    mediaType: row.media_type === 'video' ? 'video' : 'image',
    mediaUrl: String(row.media_url || ASSETS.coverBaku),
    audioTitle: String(row.audio_title || 'Orijinal Səs'),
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
    author_name: post.authorName,
    author_username: post.authorUsername,
    author_avatar_url: post.authorAvatarUrl,
    caption: post.caption,
    media_type: post.mediaType,
    media_url: post.mediaUrl,
    audio_title: post.audioTitle,
    likes_count: post.likesCount,
    liked_by: post.likedByIds || [],
    comments_count: post.comments.length,
    bookmarks_count: post.bookmarksCount,
    shares_count: post.sharesCount,
    comments: post.comments,
    created_at_label: post.createdAt,
  };
}

export function mapStoryFromRow(row: Record<string, unknown>): StoryItem {
  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    userName: String(row.user_name || ''),
    username: String(row.username || ''),
    avatarUrl: String(row.avatar_url || ASSETS.vipAvatar),
    noteText: String(row.note_text || ''),
    mediaUrl: row.media_url ? String(row.media_url) : undefined,
    isOnline: row.is_online !== false,
    createdAt: String(row.created_at || ''),
  };
}

export function mapVoiceRoomFromRow(row: Record<string, unknown>): VoiceRoom {
  const seats = Array.isArray(row.seats) ? (row.seats as VoiceSeat[]) : [];
  const messages = Array.isArray(row.messages)
    ? (row.messages as RoomChatMessage[])
    : [];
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
    seats:
      seats.length === 8
        ? seats
        : Array.from({ length: 8 }, (_, idx) => ({
            seatNumber: idx + 1,
            isMuted: true,
            isHost: false,
          })),
    messages,
  };
}

export function mapVoiceRoomToRow(room: VoiceRoom) {
  return {
    id: room.id,
    room_type: 'voice',
    title: room.title,
    cover_url: room.coverUrl,
    country_flag: room.countryFlag,
    country_name: room.countryName,
    category: room.category,
    owner_id: room.ownerId,
    owner_name: room.ownerName,
    owner_username: '',
    owner_avatar_url: room.ownerAvatarUrl,
    participant_count: room.participantCount,
    total_diamonds: 0,
    seats: room.seats,
    messages: room.messages,
    updated_at: new Date().toISOString(),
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
  };
}

export function mapLiveStreamToRow(stream: LiveStreamRoom) {
  return {
    id: stream.id,
    room_type: 'live',
    title: stream.title,
    cover_url: stream.coverUrl,
    country_flag: '🇦🇿',
    country_name: 'Azərbaycan',
    category: 'Canlı Yayım',
    owner_id: stream.hostId,
    owner_name: stream.hostName,
    owner_username: stream.hostUsername,
    owner_avatar_url: stream.hostAvatarUrl,
    participant_count: stream.viewerCount,
    total_diamonds: stream.totalDiamonds,
    seats: [],
    messages: stream.messages,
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
  return {
    id: String(row.id || ''),
    senderId: String(row.sender_id || ''),
    recipientId: String(row.recipient_id || ''),
    message: {
      id: String(row.id || ''),
      senderId: String(row.sender_id || ''),
      text: String(row.text || ''),
      mediaType:
        row.media_type === 'image' ||
        row.media_type === 'audio' ||
        row.media_type === 'gift'
          ? row.media_type
          : 'text',
      mediaUrl: row.media_url ? String(row.media_url) : undefined,
      audioDurationSec: row.audio_duration_sec
        ? Number(row.audio_duration_sec)
        : undefined,
      giftEmoji: row.gift_emoji ? String(row.gift_emoji) : undefined,
      giftName: row.gift_name ? String(row.gift_name) : undefined,
      giftCost: row.gift_cost ? Number(row.gift_cost) : undefined,
      createdAt: String(row.created_at_label || 'İndi'),
      isRead: Boolean(row.is_read),
    },
  };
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
export async function syncUpsertProfile(p: UserProfile) {
  if (!supabase) return;
  await supabase.from('profiles').upsert(mapProfileToRow(p), { onConflict: 'id' });
}

export async function syncDeleteProfile(userId: string) {
  if (!supabase) return;
  await supabase.from('profiles').delete().eq('id', userId);
}

export async function syncUpsertPost(post: FeedPost) {
  if (!supabase) return;
  await supabase.from('posts').upsert(mapPostToRow(post), { onConflict: 'id' });
}

export async function syncDeletePost(postId: string) {
  if (!supabase) return;
  await supabase.from('posts').delete().eq('id', postId);
}

export async function syncUpsertStory(story: StoryItem) {
  if (!supabase) return;
  await supabase.from('stories').upsert(
    {
      id: story.id,
      user_id: story.userId,
      user_name: story.userName,
      username: story.username,
      avatar_url: story.avatarUrl,
      note_text: story.noteText,
      media_url: story.mediaUrl || null,
      is_online: story.isOnline,
    },
    { onConflict: 'id' }
  );
}

export async function syncUpsertVoiceRoom(room: VoiceRoom) {
  if (!supabase) return;
  await supabase
    .from('live_rooms')
    .upsert(mapVoiceRoomToRow(room), { onConflict: 'id' });
}

export async function syncAppendVoiceRoomMessage(
  roomId: string,
  newMsg: RoomChatMessage,
  fallbackRoom?: VoiceRoom
) {
  if (!supabase) return;
  const { data: existingRow } = await supabase
    .from('live_rooms')
    .select('id, messages')
    .eq('id', roomId)
    .maybeSingle();

  if (!existingRow && fallbackRoom) {
    const mergedMessages = [
      ...fallbackRoom.messages.filter((m) => m.id !== newMsg.id).slice(-59),
      newMsg,
    ];
    await supabase
      .from('live_rooms')
      .upsert(mapVoiceRoomToRow({ ...fallbackRoom, messages: mergedMessages }), {
        onConflict: 'id',
      });
    return;
  }

  const currentMessages = Array.isArray(existingRow?.messages)
    ? (existingRow.messages as RoomChatMessage[])
    : fallbackRoom?.messages || [];

  const nextMessages = [
    ...currentMessages.filter((m) => m.id !== newMsg.id).slice(-59),
    newMsg,
  ];

  await supabase
    .from('live_rooms')
    .update({
      messages: nextMessages,
      updated_at: new Date().toISOString(),
    })
    .eq('id', roomId);
}

export async function syncDeleteVoiceRoom(roomId: string) {
  if (!supabase) return;
  await supabase.from('live_rooms').delete().eq('id', roomId);
}

export async function syncUpsertLiveStream(stream: LiveStreamRoom) {
  if (!supabase) return;
  await supabase
    .from('live_rooms')
    .upsert(mapLiveStreamToRow(stream), { onConflict: 'id' });
}

export async function syncDeleteLiveStream(streamId: string) {
  if (!supabase) return;
  await supabase.from('live_rooms').delete().eq('id', streamId);
}

export async function syncInsertDmMessage(
  msg: DirectChatMessage,
  recipientId: string
) {
  if (!supabase) return;
  const safeMediaUrl =
    msg.mediaUrl && !msg.mediaUrl.startsWith('data:') ? msg.mediaUrl : null;
  await supabase.from('direct_messages').upsert(
    {
      id: msg.id,
      sender_id: msg.senderId,
      recipient_id: recipientId,
      text: msg.text,
      media_type: msg.mediaType,
      media_url: safeMediaUrl,
      audio_duration_sec: msg.audioDurationSec || null,
      gift_emoji: msg.giftEmoji || null,
      gift_name: msg.giftName || null,
      gift_cost: msg.giftCost || null,
      created_at_label: msg.createdAt,
      is_read: msg.isRead,
    },
    { onConflict: 'id' }
  );
}

export async function syncMarkDmMessagesRead(
  senderId: string,
  recipientId: string
) {
  if (!supabase) return;
  await supabase
    .from('direct_messages')
    .update({ is_read: true })
    .eq('sender_id', senderId)
    .eq('recipient_id', recipientId)
    .eq('is_read', false);
}

export async function syncUpsertCoinOrder(order: PaymentReceiptRequest) {
  if (!supabase) return;
  await supabase
    .from('coin_orders')
    .upsert(mapCoinOrderToRow(order), { onConflict: 'id' });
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
  await supabase.from('calls').upsert(call, { onConflict: 'id' });
}

export async function syncUpdateCallStatus(
  callId: string,
  status: 'ringing' | 'accepted' | 'rejected' | 'ended'
) {
  if (!supabase) return;
  await supabase.from('calls').update({ status }).eq('id', callId);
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
  await supabase.from('room_seats').upsert(seat, { onConflict: 'id' });
}

export async function syncDeleteRoomSeat(seatId: string) {
  if (!supabase) return;
  await supabase.from('room_seats').delete().eq('id', seatId);
}

export async function syncClearUserSeats(userId: string) {
  if (!supabase) return;
  await supabase.from('room_seats').delete().eq('user_id', userId);
}

export async function fetchRoomSeats(roomId: string): Promise<RoomSeatRow[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from('room_seats')
    .select('*')
    .eq('room_id', roomId);
  return (data || []) as RoomSeatRow[];
}

export function mergeRoomSeatsIntoRooms(
  rooms: VoiceRoom[],
  allSeats: RoomSeatRow[]
): VoiceRoom[] {
  return rooms.map((base) => {
    const roomSeatsRows = allSeats.filter((s) => s.room_id === base.id);
    const seats: VoiceSeat[] = Array.from({ length: 8 }, (_, idx) => {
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
      participantCount: roomSeatsRows.length,
      seats,
    };
  });
}

export async function fetchAllSupabaseCollections(currentUserId: string) {
  if (!supabase) return null;

  const [
    profilesRes,
    postsRes,
    storiesRes,
    liveRoomsRes,
    seatsRes,
    dmRes,
    ordersRes,
    callsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').limit(100),
    supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('stories')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('live_rooms')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(30),
    supabase.from('room_seats').select('*').limit(200),
    supabase
      .from('direct_messages')
      .select('*')
      .or(`sender_id.eq.${currentUserId},recipient_id.eq.${currentUserId}`)
      .order('created_at', { ascending: true })
      .limit(150),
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
  ]);

  const rawRooms = (liveRoomsRes.data || []) as Record<string, unknown>[];
  const voiceRows = rawRooms.filter((r) => r.room_type !== 'live');
  const liveRows = rawRooms.filter((r) => r.room_type === 'live');
  const allSeats = (seatsRes.data || []) as RoomSeatRow[];

  const voiceRoomsMapped = mergeRoomSeatsIntoRooms(
    voiceRows.map((r) => mapVoiceRoomFromRow(r)),
    allSeats
  );

  const pendingCallRow =
    callsRes.data && callsRes.data.length > 0
      ? (callsRes.data[0] as CallRow)
      : null;

  return {
    profiles: profilesRes.data
      ? profilesRes.data.map((r) => mapProfileFromRow(r as Record<string, unknown>))
      : null,
    posts: postsRes.data
      ? postsRes.data.map((r) =>
          mapPostFromRow(r as Record<string, unknown>, currentUserId)
        )
      : null,
    stories: storiesRes.data
      ? storiesRes.data.map((r) => mapStoryFromRow(r as Record<string, unknown>))
      : null,
    voiceRooms: voiceRoomsMapped,
    liveStreams: liveRoomsRes.data
      ? liveRows.map((r) => mapLiveStreamFromRow(r, currentUserId))
      : null,
    dmMessages: dmRes.data
      ? dmRes.data.map((r) => mapDmFromRow(r as Record<string, unknown>))
      : null,
    coinOrders: ordersRes.data
      ? ordersRes.data.map((r) => mapCoinOrderFromRow(r as Record<string, unknown>))
      : null,
    pendingIncomingCall: pendingCallRow,
  };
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
  onCoinOrdersChange: () => void;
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

  return supabase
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
      { event: '*', schema: 'public', table: 'calls' },
      (payload) => handlers.onCallsChange(extractPayload(payload))
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'coin_orders' },
      handlers.onCoinOrdersChange
    )
    .subscribe();
}

