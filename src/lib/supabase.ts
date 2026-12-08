import { createClient, type Session, type User } from '@supabase/supabase-js';
import type {
  AppNotification,
  DirectMessage,
  LiveRoom,
  PaymentMethod,
  PaymentReceiptRequest,
  PostComment,
  PostItem,
  RoomChatMessage,
  RoomSeat,
  RoomThemeId,
} from '../types/pultok';

export const SUPABASE_URL = 'https://tvkwizblmpnlxdflrbad.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_yYFosXk7loy9PAQIucneVA__90K6QSI';
export const SUPABASE_REDIRECT_URL = 'https://pultok.com';
export const ADMIN_EMAIL = 'izzetnovruzov898@gmail.com';
export const ADMIN_USERNAME = 'izzetnovruzov898';
export const OWNER_EMAIL = ADMIN_EMAIL;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function isInsideIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function signInWithOAuthProvider(
  provider: 'google' | 'facebook'
): Promise<{ error: string | null; blockedInIframe?: boolean; providerUnavailable?: boolean }> {
  const providerLabel = provider === 'google' ? 'Google' : 'Facebook';
  if (isInsideIframe()) {
    return {
      blockedInIframe: true,
      error: `Önizləmə pəncərəsində (iframe) ${providerLabel} OAuth pəncərəsi bloklanır.`,
    };
  }

  try {
    // Check if OAuth provider is enabled on Supabase before triggering full-page redirect
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    try {
      const settingsRes = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: SUPABASE_ANON_KEY },
        signal: controller.signal,
      });
      window.clearTimeout(timer);
      if (settingsRes.ok) {
        const settingsJson = (await settingsRes.json()) as {
          external?: Record<string, boolean>;
        };
        if (settingsJson?.external && settingsJson.external[provider] === false) {
          return {
            providerUnavailable: true,
            error: `${providerLabel} OAuth hazırda Supabase ayarlarında aktiv edilməyib.`,
          };
        }
      }
    } catch {
      window.clearTimeout(timer);
      // Proceed to signInWithOAuth if settings check timed out
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: SUPABASE_REDIRECT_URL,
        ...(provider === 'google'
          ? {
              queryParams: {
                access_type: 'offline',
                prompt: 'select_account',
              },
            }
          : {}),
      },
    });
    if (error) {
      return { providerUnavailable: true, error: error.message };
    }
    if (!data?.url) {
      return {
        providerUnavailable: true,
        error: `${providerLabel} hesab seçimi pəncərəsi açıla bilmədi.`,
      };
    }
    return { error: null };
  } catch (err) {
    return {
      providerUnavailable: true,
      error:
        err instanceof Error
          ? err.message
          : `${providerLabel} ilə giriş zamanı xəta baş verdi.`,
    };
  }
}

export async function signInWithGoogleOAuth(): Promise<{
  error: string | null;
  blockedInIframe?: boolean;
}> {
  return signInWithOAuthProvider('google');
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<{ user: User | null; error: string | null }> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { user: null, error: error.message };
    }
    return { user: data.user ?? null, error: null };
  } catch (err) {
    return {
      user: null,
      error: err instanceof Error ? err.message : 'Giriş zamanı xəta baş verdi.',
    };
  }
}

export async function signUpWithEmailPassword(payload: {
  email: string;
  password: string;
  fullName: string;
  username: string;
  birthDate: string;
}): Promise<{ user: User | null; hasSession: boolean; error: string | null }> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email: payload.email.trim(),
      password: payload.password,
      options: {
        emailRedirectTo: SUPABASE_REDIRECT_URL,
        data: {
          full_name: payload.fullName.trim(),
          username: payload.username.trim(),
          birth_date: payload.birthDate,
        },
      },
    });
    if (error) {
      return { user: null, hasSession: false, error: error.message };
    }
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        user: null,
        hasSession: false,
        error: 'User already registered',
      };
    }
    return {
      user: data.user ?? null,
      hasSession: Boolean(data.session),
      error: null,
    };
  } catch (err) {
    return {
      user: null,
      hasSession: false,
      error: err instanceof Error ? err.message : 'Qeydiyyat zamanı xəta baş verdi.',
    };
  }
}

export async function signOutSupabase(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {
    // Silent fallback
  }
}

export async function getCurrentSession(): Promise<Session | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session ?? null;
  } catch {
    return null;
  }
}

export function isOwnerUsername(username?: string | null): boolean {
  if (!username) return false;
  return username.trim().toLowerCase().replace(/^@+/, '') === ADMIN_USERNAME;
}

export function isOwnerUser(email?: string | null, username?: string | null): boolean {
  const emailMatch = Boolean(
    email && email.trim().toLowerCase() === OWNER_EMAIL.toLowerCase()
  );
  const usernameMatch = isOwnerUsername(username);
  return emailMatch || usernameMatch;
}

export function isAdminUser(email?: string | null, username?: string | null): boolean {
  return isOwnerUser(email, username);
}

export interface SupabaseProfileRow {
  id: string;
  email: string;
  full_name: string;
  username: string;
  bio: string;
  city: string;
  coins: number;
  cover_theme: string;
  social_links: Record<string, string>;
  role?: 'owner' | 'admin' | 'user';
  is_vip?: boolean;
  is_suspended?: boolean;
  level?: number;
  avatar_url?: string;
  birth_date?: string;
  last_seen?: string;
}

export async function fetchProfileFromSupabase(userId: string): Promise<SupabaseProfileRow | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error || !data) return null;
    return data as SupabaseProfileRow;
  } catch {
    return null;
  }
}

export async function fetchProfileByEmailFromSupabase(
  email: string
): Promise<SupabaseProfileRow | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return null;
  try {
    const { data: exactData, error: exactErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', cleanEmail)
      .order('coins', { ascending: false })
      .limit(1);
    if (!exactErr && Array.isArray(exactData) && exactData.length > 0) {
      return exactData[0] as SupabaseProfileRow;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .ilike('email', cleanEmail)
      .order('coins', { ascending: false })
      .limit(1);
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data[0] as SupabaseProfileRow;
  } catch {
    return null;
  }
}

export async function fetchFreshBalanceAndRoleFromSupabase(
  email?: string | null,
  userId?: string | null
): Promise<SupabaseProfileRow | null> {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanId = (userId || '').trim();
  try {
    if (cleanEmail) {
      const { data: exactRows, error: exactErr } = await supabase
        .from('profiles')
        .select('id, email, coins, role, is_vip, full_name, username, avatar_url, bio, city, birth_date')
        .eq('email', cleanEmail)
        .limit(1);
      if (!exactErr && Array.isArray(exactRows) && exactRows.length > 0) {
        return exactRows[0] as SupabaseProfileRow;
      }

      const { data: ilikeRows, error: ilikeErr } = await supabase
        .from('profiles')
        .select('id, email, coins, role, is_vip, full_name, username, avatar_url, bio, city, birth_date')
        .ilike('email', cleanEmail)
        .order('coins', { ascending: false })
        .limit(1);
      if (!ilikeErr && Array.isArray(ilikeRows) && ilikeRows.length > 0) {
        return ilikeRows[0] as SupabaseProfileRow;
      }
    }

    if (cleanId && cleanId !== 'guest') {
      const { data: idRow, error: idErr } = await supabase
        .from('profiles')
        .select('id, email, coins, role, is_vip, full_name, username, avatar_url, bio, city, birth_date')
        .eq('id', cleanId)
        .limit(1);
      if (!idErr && Array.isArray(idRow) && idRow.length > 0) {
        return idRow[0] as SupabaseProfileRow;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchAllProfilesFromSupabase(): Promise<SupabaseProfileRow[]> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .limit(50);
    if (error || !Array.isArray(data)) return [];
    return data as SupabaseProfileRow[];
  } catch {
    return [];
  }
}

export async function updateUserRoleInSupabase(
  userId: string,
  role: 'admin' | 'user',
  email?: string
): Promise<boolean> {
  if (!userId && !email) return false;
  if (isOwnerUser(email)) return false;
  try {
    let updated = false;
    if (email) {
      const cleanEmail = email.trim().toLowerCase();
      const { data: exactData, error: exactErr } = await supabase
        .from('profiles')
        .update({ role })
        .eq('email', cleanEmail)
        .select('id');
      if (!exactErr && Array.isArray(exactData) && exactData.length > 0) {
        updated = true;
      } else {
        const { data: ilikeData, error: ilikeErr } = await supabase
          .from('profiles')
          .update({ role })
          .ilike('email', cleanEmail)
          .select('id');
        if (!ilikeErr && Array.isArray(ilikeData) && ilikeData.length > 0) {
          updated = true;
        }
      }
    }
    if (userId) {
      const { data, error } = await supabase
        .from('profiles')
        .update({ role })
        .eq('id', userId)
        .select('id');
      if (!error && Array.isArray(data) && data.length > 0) {
        updated = true;
      }
    }
    return updated;
  } catch {
    return false;
  }
}

export async function updateUserRoleByEmailInSupabase(
  email: string,
  role: 'admin' | 'user'
): Promise<{ updated: boolean; matchedUser: SupabaseProfileRow | null }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || isOwnerUser(cleanEmail)) {
    return { updated: false, matchedUser: null };
  }
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({ role })
      .ilike('email', cleanEmail)
      .select('*');
    if (error || !Array.isArray(data) || data.length === 0) {
      return { updated: false, matchedUser: null };
    }
    return {
      updated: true,
      matchedUser: data[0] as SupabaseProfileRow,
    };
  } catch {
    return { updated: false, matchedUser: null };
  }
}

export async function updateUserVipInSupabase(
  userId: string,
  isVip: boolean,
  email?: string
): Promise<boolean> {
  if (!userId && !email) return false;
  try {
    if (userId) {
      const { data, error } = await supabase
        .from('profiles')
        .update({ is_vip: isVip, updated_at: new Date().toISOString() })
        .eq('id', userId)
        .select('id');
      if (!error && Array.isArray(data) && data.length > 0) {
        return true;
      }
      const { error: fallbackErr } = await supabase
        .from('profiles')
        .update({ is_vip: isVip })
        .eq('id', userId);
      if (!fallbackErr) return true;
    }
    if (email) {
      const cleanEmail = email.trim().toLowerCase();
      const { data, error } = await supabase
        .from('profiles')
        .update({ is_vip: isVip })
        .ilike('email', cleanEmail)
        .select('id');
      if (!error && Array.isArray(data) && data.length > 0) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export async function syncProfileToSupabase(
  user: Pick<User, 'id' | 'email'> | null,
  profilePayload: {
    full_name: string;
    username: string;
    bio: string;
    city: string;
    coins: number;
    cover_theme: string;
    social_links: Record<string, string>;
    role?: 'owner' | 'admin' | 'user';
    is_vip?: boolean;
    avatar_url?: string;
    birth_date?: string;
    last_seen?: string;
  }
): Promise<boolean> {
  if (!user || !user.id || user.id === 'guest') return false;
  const cleanEmail = (user.email || '').trim().toLowerCase();
  const effectiveRole: 'admin' | 'user' = isOwnerUser(cleanEmail, profilePayload.username)
    ? 'admin'
    : profilePayload.role === 'admin'
    ? 'admin'
    : 'user';
  const nowIso = profilePayload.last_seen || new Date().toISOString();
  const mergedSocialLinks: Record<string, string> = {
    ...(profilePayload.social_links || {}),
    __last_seen: nowIso,
  };

  const corePayload = {
    id: user.id,
    email: cleanEmail,
    username: profilePayload.username,
    full_name: profilePayload.full_name,
    role: effectiveRole,
    coins: profilePayload.coins,
    ...(profilePayload.avatar_url ? { avatar_url: profilePayload.avatar_url } : {}),
  };

  try {
    const { error } = await supabase.from('profiles').upsert(
      {
        ...corePayload,
        bio: profilePayload.bio,
        city: profilePayload.city,
        cover_theme: profilePayload.cover_theme,
        social_links: mergedSocialLinks,
        ...(typeof profilePayload.is_vip === 'boolean'
          ? { is_vip: profilePayload.is_vip }
          : {}),
        ...(profilePayload.birth_date ? { birth_date: profilePayload.birth_date } : {}),
        last_seen: nowIso,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );
    if (!error) return true;

    // Fallback 1: omit last_seen / updated_at if schema lacks those columns (keep __last_seen in social_links)
    const { error: socialErr } = await supabase.from('profiles').upsert(
      {
        ...corePayload,
        bio: profilePayload.bio,
        city: profilePayload.city,
        cover_theme: profilePayload.cover_theme,
        social_links: mergedSocialLinks,
        ...(typeof profilePayload.is_vip === 'boolean'
          ? { is_vip: profilePayload.is_vip }
          : {}),
      },
      { onConflict: 'id' }
    );
    if (!socialErr) return true;

    // Fallback 2: core columns + last_seen
    const { error: coreWithLastSeenErr } = await supabase
      .from('profiles')
      .upsert({ ...corePayload, last_seen: nowIso }, { onConflict: 'id' });
    if (!coreWithLastSeenErr) return true;

    // Fallback 3: absolute minimal columns
    const { error: minErr } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          email: cleanEmail,
          username: profilePayload.username,
          full_name: profilePayload.full_name,
          role: effectiveRole,
          coins: profilePayload.coins,
        },
        { onConflict: 'id' }
      );
    return !minErr;
  } catch {
    return false;
  }
}

export async function insertTransactionToSupabase(payload: {
  id: string;
  user_id: string;
  user_name: string;
  type: string;
  source: string;
  amount: number;
}): Promise<boolean> {
  try {
    const { error } = await supabase.from('coin_transactions').insert(payload);
    return !error;
  } catch {
    return false;
  }
}

function toIsoTimestamp(raw?: string): string {
  if (raw && /^\d{4}-\d{2}-\d{2}T/.test(raw) && !Number.isNaN(Date.parse(raw))) {
    return raw;
  }
  return new Date().toISOString();
}

export function formatSupabaseCreatedAt(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) return 'İndi';
  const trimmed = raw.trim();
  const looksIso =
    /^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}/.test(trimmed) ||
    /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
  if (!looksIso) return trimmed;

  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return trimmed;

  const now = new Date();
  const timeLabel = date.toLocaleTimeString('az-AZ', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (isToday) {
    return `Bu gün, ${timeLabel}`;
  }
  const dateLabel = date.toLocaleDateString('az-AZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return `${dateLabel} · ${timeLabel}`;
}

function formatViewsLabelFromCount(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(Math.max(0, count));
}

function parseJsonArray<T>(value: unknown, fallback: T[]): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed as T[];
    } catch {
      return fallback;
    }
  }
  return fallback;
}

// ==========================================
// 1. POSTS (public.posts)
// ==========================================
export function mapSupabaseRowToPost(row: Record<string, unknown>): PostItem {
  const rawType = row.type === 'short' || row.type === 'live' ? row.type : 'post';
  const imageUrl =
    typeof row.image_url === 'string'
      ? row.image_url
      : typeof row.imageUrl === 'string'
      ? row.imageUrl
      : undefined;
  const videoUrl =
    typeof row.video_url === 'string'
      ? row.video_url
      : typeof row.videoUrl === 'string'
      ? row.videoUrl
      : undefined;
  const rawMediaKind = row.media_kind ?? row.mediaKind;
  const mediaKind: 'image' | 'video' | 'text' =
    rawMediaKind === 'video' || rawMediaKind === 'image' || rawMediaKind === 'text'
      ? rawMediaKind
      : videoUrl
      ? 'video'
      : imageUrl
      ? 'image'
      : 'text';

  const commentsList = parseJsonArray<PostComment>(
    row.comments_list ?? row.commentsList,
    []
  );
  const rawComments = Number(row.comments ?? commentsList.length);
  const viewCount = Number(row.view_count ?? row.viewCount ?? 1);
  const rawViews = row.views;
  const views =
    typeof rawViews === 'string' && rawViews.trim()
      ? rawViews
      : formatViewsLabelFromCount(Number.isFinite(viewCount) ? viewCount : 1);

  return {
    id: String(row.id || `post-${Date.now()}`),
    authorId:
      typeof row.author_id === 'string'
        ? row.author_id
        : typeof row.authorId === 'string'
        ? row.authorId
        : undefined,
    authorName:
      typeof row.author_name === 'string'
        ? row.author_name
        : typeof row.authorName === 'string'
        ? row.authorName
        : 'PulTok İstifadəçisi',
    authorUsername:
      typeof row.author_username === 'string'
        ? row.author_username
        : typeof row.authorUsername === 'string'
        ? row.authorUsername
        : 'pultok_user',
    authorAvatarUrl:
      typeof row.author_avatar_url === 'string'
        ? row.author_avatar_url
        : typeof row.authorAvatarUrl === 'string'
        ? row.authorAvatarUrl
        : undefined,
    type: rawType,
    mediaKind,
    title: typeof row.title === 'string' && row.title ? row.title : 'Paylaşım',
    caption: typeof row.caption === 'string' ? row.caption : '',
    imageUrl: imageUrl || undefined,
    videoUrl: videoUrl || undefined,
    category:
      typeof row.category === 'string' && row.category ? row.category : 'Ümumi',
    likes: Number.isFinite(Number(row.likes)) ? Number(row.likes) : 0,
    comments: Number.isFinite(rawComments) ? rawComments : commentsList.length,
    commentsList,
    views,
    viewCount: Number.isFinite(viewCount) ? viewCount : 1,
    giftsReceivedCoins: Number.isFinite(
      Number(row.gifts_received_coins ?? row.giftsReceivedCoins)
    )
      ? Number(row.gifts_received_coins ?? row.giftsReceivedCoins)
      : 0,
    duration: typeof row.duration === 'string' ? row.duration : undefined,
    isLiveNow: Boolean(row.is_live_now ?? row.isLiveNow),
    isSeed: false,
    createdAt: formatSupabaseCreatedAt(row.created_at ?? row.createdAt),
  };
}

export async function fetchPostsFromSupabase(): Promise<PostItem[]> {
  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (!error && Array.isArray(data)) {
      return data.map((row) => mapSupabaseRowToPost(row as Record<string, unknown>));
    }

    const { data: fallbackData, error: fallbackErr } = await supabase
      .from('posts')
      .select('*')
      .limit(30);
    if (fallbackErr || !Array.isArray(fallbackData)) return [];
    return fallbackData.map((row) =>
      mapSupabaseRowToPost(row as Record<string, unknown>)
    );
  } catch {
    return [];
  }
}

export async function upsertPostToSupabase(post: PostItem): Promise<boolean> {
  if (!post.id) return false;
  const corePayload = {
    id: post.id,
    author_id: post.authorId ?? null,
    author_name: post.authorName ?? 'PulTok İstifadəçisi',
    author_username: post.authorUsername ?? 'pultok_user',
    type: post.type,
    title: post.title,
    caption: post.caption,
    image_url: post.imageUrl ?? null,
    video_url: post.videoUrl ?? null,
    category: post.category,
    likes: post.likes,
    comments: post.comments,
    views: post.views,
  };

  try {
    const { error } = await supabase.from('posts').upsert(
      {
        ...corePayload,
        author_avatar_url: post.authorAvatarUrl ?? null,
        media_kind: post.mediaKind ?? 'text',
        comments_list: post.commentsList ?? [],
        view_count: post.viewCount ?? 1,
        gifts_received_coins: post.giftsReceivedCoins ?? 0,
        duration: post.duration ?? null,
        is_live_now: Boolean(post.isLiveNow),
        created_at: toIsoTimestamp(post.createdAt),
      },
      { onConflict: 'id' }
    );
    if (!error) return true;

    const { error: coreError } = await supabase
      .from('posts')
      .upsert(corePayload, { onConflict: 'id' });
    return !coreError;
  } catch {
    return false;
  }
}

export async function deletePostFromSupabase(postId: string): Promise<boolean> {
  if (!postId) return false;
  try {
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    return !error;
  } catch {
    return false;
  }
}

// ==========================================
// 2. ROOMS (public.rooms)
// ==========================================
function buildDefaultRoomSeats(
  ownerId: string,
  ownerName: string,
  ownerUsername: string,
  ownerAvatarUrl: string
): RoomSeat[] {
  return [
    {
      seatNumber: 1,
      occupantId: ownerId,
      occupantName: ownerName,
      occupantUsername: ownerUsername,
      occupantAvatarUrl: ownerAvatarUrl,
      isMuted: false,
      isHost: true,
    },
    ...Array.from({ length: 7 }, (_, i) => ({
      seatNumber: i + 2,
      isMuted: false,
    })),
  ];
}

export function mapSupabaseRowToRoom(row: Record<string, unknown>): LiveRoom {
  const ownerId =
    typeof row.owner_id === 'string'
      ? row.owner_id
      : typeof row.ownerId === 'string'
      ? row.ownerId
      : 'admin-owner';
  const ownerName =
    typeof row.owner_name === 'string'
      ? row.owner_name
      : typeof row.ownerName === 'string'
      ? row.ownerName
      : 'PulTok Yaradıcısı';
  const ownerUsername =
    typeof row.owner_username === 'string'
      ? row.owner_username
      : typeof row.ownerUsername === 'string'
      ? row.ownerUsername
      : 'pultok';
  const ownerAvatarUrl =
    typeof row.owner_avatar_url === 'string'
      ? row.owner_avatar_url
      : typeof row.ownerAvatarUrl === 'string'
      ? row.ownerAvatarUrl
      : '';

  const parsedSeatsRaw = parseJsonArray<
    RoomSeat & {
      __pkBattle?: LiveRoom['pkBattle'];
      __seatCount?: 8 | 12;
      __hostCoinsEarned?: number;
    }
  >(row.seats, []);
  const firstSeatMeta = parsedSeatsRaw[0];
  const seats: RoomSeat[] =
    parsedSeatsRaw.length > 0
      ? parsedSeatsRaw.map(({ __pkBattle: _pk, __seatCount: _sc, __hostCoinsEarned: _hc, ...rest }) => rest)
      : buildDefaultRoomSeats(ownerId, ownerName, ownerUsername, ownerAvatarUrl);
  const messages = parseJsonArray<RoomChatMessage>(row.messages, []);
  const rawRoomType = row.room_type ?? row.roomType;
  const roomType = rawRoomType === 'video' ? 'video' : 'voice';

  const rawSeatCount = Number(row.seat_count ?? row.seatCount ?? firstSeatMeta?.__seatCount);
  const seatCount: 8 | 12 = rawSeatCount === 12 || seats.length >= 12 ? 12 : 8;
  const hostCoinsEarned = Number.isFinite(
    Number(row.host_coins_earned ?? row.hostCoinsEarned ?? firstSeatMeta?.__hostCoinsEarned)
  )
    ? Number(row.host_coins_earned ?? row.hostCoinsEarned ?? firstSeatMeta?.__hostCoinsEarned)
    : 0;
  const rawPkBattle =
    (row.pk_battle as LiveRoom['pkBattle'] | undefined) ??
    (row.pkBattle as LiveRoom['pkBattle'] | undefined) ??
    firstSeatMeta?.__pkBattle;

  const rawThemeId = row.theme_id ?? row.themeId;
  const validThemes: RoomThemeId[] = [
    'baku_night',
    'royal_palace',
    'neon_party',
    'vip_lounge',
    'romantic_coast',
  ];
  const themeId: RoomThemeId | undefined =
    typeof rawThemeId === 'string' && validThemes.includes(rawThemeId as RoomThemeId)
      ? (rawThemeId as RoomThemeId)
      : undefined;

  return {
    id: String(row.id || `room-${Date.now()}`),
    title: typeof row.title === 'string' && row.title ? row.title : 'Canlı Otaq',
    category:
      typeof row.category === 'string' && row.category ? row.category : 'Söhbət',
    themeId,
    roomType,
    isLiveVideoBroadcast: Boolean(
      row.is_live_video_broadcast ?? row.isLiveVideoBroadcast
    ),
    isVipRoom: Boolean(row.is_vip_room ?? row.isVipRoom),
    hostMuted: Boolean(row.host_muted ?? row.hostMuted),
    seatsLocked: Boolean(row.seats_locked ?? row.seatsLocked),
    seatCount,
    hostCoinsEarned,
    pkBattle: rawPkBattle,
    entryPrice: Number.isFinite(
      Number(row.entry_coins ?? row.entry_price ?? row.entryPrice)
    )
      ? Number(row.entry_coins ?? row.entry_price ?? row.entryPrice)
      : 0,
    maxParticipants: Number.isFinite(
      Number(row.max_participants ?? row.maxParticipants)
    )
      ? Number(row.max_participants ?? row.maxParticipants)
      : 50,
    totalGiftsCoins: Number.isFinite(
      Number(row.total_gifts_coins ?? row.totalGiftsCoins)
    )
      ? Number(row.total_gifts_coins ?? row.totalGiftsCoins)
      : 0,
    isActive:
      typeof row.is_active === 'boolean'
        ? row.is_active
        : typeof row.isActive === 'boolean'
        ? row.isActive
        : true,
    isAdminCreated: Boolean(row.is_admin_created ?? row.isAdminCreated),
    ownerId,
    ownerName,
    ownerUsername,
    ownerAvatarUrl,
    participantCount: Number.isFinite(
      Number(row.participant_count ?? row.participantCount)
    )
      ? Number(row.participant_count ?? row.participantCount)
      : 1,
    seats,
    messages,
    musicUrl:
      typeof (row.music_url ?? row.musicUrl) === 'string' &&
      String(row.music_url ?? row.musicUrl).trim()
        ? String(row.music_url ?? row.musicUrl).trim()
        : undefined,
    musicTitle:
      typeof (row.music_title ?? row.musicTitle) === 'string' &&
      String(row.music_title ?? row.musicTitle).trim()
        ? String(row.music_title ?? row.musicTitle).trim()
        : undefined,
    isMusicPlaying: Boolean(row.is_music_playing ?? row.isMusicPlaying),
    createdAt: formatSupabaseCreatedAt(row.created_at ?? row.createdAt),
  };
}

export async function fetchActiveRoomsWithStatusFromSupabase(): Promise<{
  ok: boolean;
  rooms: LiveRoom[];
}> {
  try {
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(100);
    if (!error && Array.isArray(data)) {
      return {
        ok: true,
        rooms: data.map((row) =>
          mapSupabaseRowToRoom(row as Record<string, unknown>)
        ),
      };
    }

    const { data: fallbackData, error: fallbackErr } = await supabase
      .from('rooms')
      .select('*')
      .eq('is_active', true)
      .limit(100);
    if (!fallbackErr && Array.isArray(fallbackData)) {
      return {
        ok: true,
        rooms: fallbackData.map((row) =>
          mapSupabaseRowToRoom(row as Record<string, unknown>)
        ),
      };
    }

    const { data: legacyData, error: legacyErr } = await supabase
      .from('rooms')
      .select('*')
      .limit(100);
    if (legacyErr || !Array.isArray(legacyData)) return { ok: false, rooms: [] };
    return {
      ok: true,
      rooms: legacyData
        .map((row) => mapSupabaseRowToRoom(row as Record<string, unknown>))
        .filter((r) => r.isActive !== false),
    };
  } catch {
    return { ok: false, rooms: [] };
  }
}

export async function fetchRoomsFromSupabase(): Promise<LiveRoom[]> {
  const res = await fetchActiveRoomsWithStatusFromSupabase();
  return res.rooms;
}

export async function upsertRoomToSupabase(room: LiveRoom): Promise<boolean> {
  if (!room.id) return false;
  const entryCoins = room.entryPrice ?? 0;
  const seatsWithMeta = (room.seats || []).map((seat, idx) =>
    idx === 0
      ? {
          ...seat,
          ...(room.pkBattle ? { __pkBattle: room.pkBattle } : {}),
          ...(room.seatCount ? { __seatCount: room.seatCount } : {}),
          ...(typeof room.hostCoinsEarned === 'number'
            ? { __hostCoinsEarned: room.hostCoinsEarned }
            : {}),
        }
      : seat
  );
  const coreBase = {
    id: room.id,
    title: room.title,
    category: room.category,
    room_type: room.roomType ?? 'voice',
    is_active: room.isActive !== false,
    owner_id: room.ownerId,
    owner_name: room.ownerName,
    owner_username: room.ownerUsername,
    participant_count: room.participantCount,
    seats: seatsWithMeta,
    messages: room.messages,
  };

  if (room.ownerId) {
    try {
      await supabase.from('rooms').delete().eq('owner_id', room.ownerId).neq('id', room.id);
    } catch {}
  }

  try {
    const { error } = await supabase.from('rooms').upsert(
      {
        ...coreBase,
        entry_coins: entryCoins,
        entry_price: entryCoins,
        max_participants: room.maxParticipants ?? 50,
        theme_id: room.themeId ?? 'royal_palace',
        is_vip_room: Boolean(room.isVipRoom),
        host_muted: Boolean(room.hostMuted),
        seats_locked: Boolean(room.seatsLocked),
        total_gifts_coins: room.totalGiftsCoins ?? 0,
        is_live_video_broadcast: Boolean(room.isLiveVideoBroadcast),
        is_admin_created: Boolean(room.isAdminCreated),
        owner_avatar_url: room.ownerAvatarUrl,
        music_url: room.musicUrl ?? null,
        music_title: room.musicTitle ?? null,
        is_music_playing: Boolean(room.isMusicPlaying),
        created_at: toIsoTimestamp(room.createdAt),
      },
      { onConflict: 'id' }
    );
    if (!error) return true;

    // Fallback 1: entry_coins without music_* columns
    const { error: entryCoinsErr } = await supabase.from('rooms').upsert(
      {
        ...coreBase,
        entry_coins: entryCoins,
        max_participants: room.maxParticipants ?? 50,
      },
      { onConflict: 'id' }
    );
    if (!entryCoinsErr) return true;

    // Fallback 2: entry_price without entry_coins / music_* columns
    const { error: entryPriceErr } = await supabase.from('rooms').upsert(
      {
        ...coreBase,
        entry_price: entryCoins,
        max_participants: room.maxParticipants ?? 50,
      },
      { onConflict: 'id' }
    );
    if (!entryPriceErr) return true;

    // Fallback 3: absolute minimal columns
    const { error: minErr } = await supabase
      .from('rooms')
      .upsert(coreBase, { onConflict: 'id' });
    return !minErr;
  } catch {
    return false;
  }
}

export async function deleteRoomFromSupabase(roomId: string): Promise<boolean> {
  if (!roomId) return false;
  try {
    const { error } = await supabase.from('rooms').delete().eq('id', roomId);
    return !error;
  } catch {
    return false;
  }
}

// ==========================================
// 3. PAYMENTS (public.payments)
// ==========================================
export function mapSupabaseRowToPayment(
  row: Record<string, unknown>
): PaymentReceiptRequest {
  const rawMethod = row.method === 'binance' ? 'binance' : 'm10';
  const method: PaymentMethod = rawMethod;
  const rawTx = String(
    row.transaction_id ?? row.transactionId ?? ''
  ).trim();
  const normalizedTxId = String(
    row.normalized_tx_id ?? row.normalizedTxId ?? rawTx
  )
    .trim()
    .toUpperCase();
  const rawStatus = row.status;
  const status: PaymentReceiptRequest['status'] =
    rawStatus === 'Təsdiqləndi' || rawStatus === 'Rədd edildi'
      ? rawStatus
      : 'Gözləmədə';
  const packageCoins = Number.isFinite(Number(row.package_coins ?? row.packageCoins))
    ? Number(row.package_coins ?? row.packageCoins)
    : 0;
  const amountAzn = Number.isFinite(Number(row.amount_azn ?? row.amountAzn))
    ? Number(row.amount_azn ?? row.amountAzn)
    : 0;
  const senderNote =
    typeof row.sender_note === 'string' && row.sender_note
      ? row.sender_note
      : typeof row.senderNote === 'string' && row.senderNote
      ? row.senderNote
      : undefined;

  const inferredChannel =
    method === 'm10'
      ? 'm10'
      : senderNote?.includes('[Kripto USDT]') || senderNote?.includes('TRC20') || senderNote?.includes('BEP20')
      ? 'usdt_crypto'
      : 'binance_pay';
  const amountUsd =
    Number.isFinite(Number(row.amount_usd ?? row.amountUsd))
      ? Number(row.amount_usd ?? row.amountUsd)
      : Number((amountAzn * 0.6).toFixed(2));

  return {
    id: String(row.id || `pay-${Date.now()}`),
    userId: String(row.user_id ?? row.userId ?? ''),
    userName: String(row.user_name ?? row.userName ?? 'PulTok İstifadəçisi'),
    userUsername: String(row.user_username ?? row.userUsername ?? 'pultok_user'),
    packageCoins,
    amountAzn,
    amountUsd,
    method,
    paymentChannel: inferredChannel,
    transactionId: rawTx,
    normalizedTxId,
    senderNote,
    status,
    createdAt: formatSupabaseCreatedAt(row.created_at ?? row.createdAt),
  };
}

export async function fetchPaymentsFromSupabase(): Promise<
  PaymentReceiptRequest[]
> {
  try {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (!error && Array.isArray(data)) {
      return data.map((row) =>
        mapSupabaseRowToPayment(row as Record<string, unknown>)
      );
    }

    const { data: fallbackData, error: fallbackErr } = await supabase
      .from('payments')
      .select('*')
      .limit(200);
    if (fallbackErr || !Array.isArray(fallbackData)) return [];
    return fallbackData.map((row) =>
      mapSupabaseRowToPayment(row as Record<string, unknown>)
    );
  } catch {
    return [];
  }
}

export async function upsertPaymentToSupabase(
  payment: PaymentReceiptRequest
): Promise<boolean> {
  if (!payment.id) return false;
  const corePayload = {
    id: payment.id,
    user_id: payment.userId,
    user_name: payment.userName,
    user_username: payment.userUsername,
    package_coins: payment.packageCoins,
    amount_azn: payment.amountAzn,
    method: payment.method,
    transaction_id: payment.transactionId,
    status: payment.status,
  };

  try {
    const { error } = await supabase.from('payments').upsert(
      {
        ...corePayload,
        normalized_tx_id: payment.normalizedTxId,
        sender_note: payment.senderNote ?? null,
        created_at: toIsoTimestamp(payment.createdAt),
      },
      { onConflict: 'id' }
    );
    if (!error) return true;

    const { error: coreError } = await supabase
      .from('payments')
      .upsert(corePayload, { onConflict: 'id' });
    return !coreError;
  } catch {
    return false;
  }
}

export async function updatePaymentStatusInSupabase(
  paymentId: string,
  status: PaymentReceiptRequest['status'],
  fallbackPayment?: PaymentReceiptRequest
): Promise<boolean> {
  if (!paymentId) return false;
  try {
    const { data, error } = await supabase
      .from('payments')
      .update({ status })
      .eq('id', paymentId)
      .select('id');
    if (!error && Array.isArray(data) && data.length > 0) {
      return true;
    }
    if (fallbackPayment) {
      return upsertPaymentToSupabase({ ...fallbackPayment, status });
    }
    return !error;
  } catch {
    if (fallbackPayment) {
      return upsertPaymentToSupabase({ ...fallbackPayment, status });
    }
    return false;
  }
}

export async function creditUserCoinsInSupabase(
  userId: string,
  addCoins: number,
  email?: string
): Promise<boolean> {
  if ((!userId && !email) || !Number.isFinite(addCoins) || addCoins === 0) return false;
  try {
    const row =
      (userId && userId !== 'guest' ? await fetchProfileFromSupabase(userId) : null) ||
      (email ? await fetchProfileByEmailFromSupabase(email) : null);
    if (!row) return false;
    const nextCoins = Math.max(0, (row.coins ?? 0) + addCoins);
    const { error } = await supabase
      .from('profiles')
      .update({ coins: nextCoins, updated_at: new Date().toISOString() })
      .eq('id', row.id);
    if (!error) return true;

    const { error: fallbackErr } = await supabase
      .from('profiles')
      .update({ coins: nextCoins })
      .eq('id', row.id);
    return !fallbackErr;
  } catch {
    return false;
  }
}

export async function creditOwnerCoinsInSupabase(addCoins: number): Promise<boolean> {
  if (!Number.isFinite(addCoins) || addCoins === 0) return false;
  try {
    const row = await fetchProfileByEmailFromSupabase(ADMIN_EMAIL);
    if (!row || !row.id) return false;
    const nextCoins = Math.max(0, (row.coins ?? 0) + addCoins);
    const { error } = await supabase
      .from('profiles')
      .update({ coins: nextCoins, updated_at: new Date().toISOString() })
      .eq('id', row.id);
    if (!error) return true;

    const { error: fallbackErr } = await supabase
      .from('profiles')
      .update({ coins: nextCoins })
      .eq('id', row.id);
    return !fallbackErr;
  } catch {
    return false;
  }
}

// ==========================================
// 4. NOTIFICATIONS (public.notifications)
// ==========================================
export async function fetchNotificationsFromSupabase(
  userId: string
): Promise<AppNotification[]> {
  if (!userId || userId === 'guest') return [];
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .or(`recipient_id.eq.${userId},recipient_id.eq.all`)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !Array.isArray(data)) return [];
    return data.map((row: Record<string, unknown>) => ({
      id: String(row.id || `notif-${Date.now()}`),
      recipientId: String(row.recipient_id ?? row.recipientId ?? 'all'),
      actorId: String(row.actor_id ?? row.actorId ?? ''),
      actorName: String(row.actor_name ?? row.actorName ?? 'PulTok'),
      actorUsername: String(row.actor_username ?? row.actorUsername ?? 'pultok'),
      type: (row.type as AppNotification['type']) || 'announcement',
      title: String(row.title ?? 'Bildiriş'),
      body: String(row.body ?? ''),
      targetType: (row.target_type ?? row.targetType ?? 'tab') as AppNotification['targetType'],
      targetId: String(row.target_id ?? row.targetId ?? 'discover'),
      targetTab: (row.target_tab ?? row.targetTab) as AppNotification['targetTab'],
      isRead: Boolean(row.is_read ?? row.isRead),
      createdAt: formatSupabaseCreatedAt(row.created_at ?? row.createdAt),
    }));
  } catch {
    return [];
  }
}

export async function upsertNotificationToSupabase(
  notif: AppNotification
): Promise<boolean> {
  if (!notif.id) return false;
  try {
    const { error } = await supabase.from('notifications').upsert(
      {
        id: notif.id,
        recipient_id: notif.recipientId,
        actor_id: notif.actorId,
        actor_name: notif.actorName,
        actor_username: notif.actorUsername,
        type: notif.type,
        title: notif.title,
        body: notif.body,
        target_type: notif.targetType,
        target_id: notif.targetId,
        target_tab: notif.targetTab ?? null,
        is_read: notif.isRead,
        created_at: toIsoTimestamp(notif.createdAt),
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function markNotificationsReadInSupabase(
  userId: string
): Promise<boolean> {
  if (!userId || userId === 'guest') return false;
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('recipient_id', userId);
    return !error;
  } catch {
    return false;
  }
}

// ==========================================
// 5. DIRECT MESSAGES (public.direct_messages)
// ==========================================
export function mapSupabaseRowToDirectMessage(
  row: Record<string, unknown>
): DirectMessage {
  const rawMediaType = row.media_type ?? row.mediaType;
  const mediaType: DirectMessage['mediaType'] =
    rawMediaType === 'image' || rawMediaType === 'video' || rawMediaType === 'audio'
      ? rawMediaType
      : undefined;

  return {
    id: String(row.id || `msg-${Date.now()}`),
    groupId:
      typeof (row.group_id ?? row.groupId) === 'string' && String(row.group_id ?? row.groupId)
        ? String(row.group_id ?? row.groupId)
        : undefined,
    senderId: String(row.sender_id ?? row.senderId ?? ''),
    senderName: String(row.sender_name ?? row.senderName ?? 'İstifadəçi'),
    senderUsername: String(row.sender_username ?? row.senderUsername ?? 'pultok_user'),
    receiverId: String(row.receiver_id ?? row.receiverId ?? ''),
    receiverName: String(row.receiver_name ?? row.receiverName ?? 'İstifadəçi'),
    text: String(row.text ?? row.content ?? ''),
    mediaType,
    mediaUrl:
      typeof (row.media_url ?? row.mediaUrl) === 'string' && String(row.media_url ?? row.mediaUrl)
        ? String(row.media_url ?? row.mediaUrl)
        : undefined,
    unlockCostCoins:
      Number.isFinite(Number(row.unlock_cost_coins ?? row.unlockCostCoins)) &&
      Number(row.unlock_cost_coins ?? row.unlockCostCoins) > 0
        ? Number(row.unlock_cost_coins ?? row.unlockCostCoins)
        : undefined,
    unlockedByIds: parseJsonArray<string>(row.unlocked_by_ids ?? row.unlockedByIds, []),
    isRead: Boolean(row.is_read ?? row.isRead),
    createdAt: formatSupabaseCreatedAt(row.created_at ?? row.createdAt),
  };
}

export async function fetchDirectMessagesFromSupabase(
  userId: string
): Promise<DirectMessage[]> {
  if (!userId || userId === 'guest') return [];
  const merged = new Map<string, DirectMessage>();

  const collectFromTable = async (tableName: 'messages' | 'direct_messages') => {
    try {
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
        .order('created_at', { ascending: true })
        .limit(50);
      if (!error && Array.isArray(data)) {
        for (const row of data) {
          const mapped = mapSupabaseRowToDirectMessage(row as Record<string, unknown>);
          if (mapped.id) merged.set(mapped.id, mapped);
        }
      }
    } catch {
      // Ignore if table doesn't exist in this deployment
    }
  };

  await Promise.all([
    collectFromTable('messages'),
    collectFromTable('direct_messages'),
  ]);

  return Array.from(merged.values());
}

export async function upsertDirectMessageToSupabase(
  msg: DirectMessage
): Promise<boolean> {
  if (!msg.id) return false;
  const fullPayload = {
    id: msg.id,
    group_id: msg.groupId ?? null,
    sender_id: msg.senderId,
    sender_name: msg.senderName,
    sender_username: msg.senderUsername,
    receiver_id: msg.receiverId,
    receiver_name: msg.receiverName,
    text: msg.text,
    media_type: msg.mediaType ?? null,
    media_url: msg.mediaUrl ?? null,
    unlock_cost_coins: msg.unlockCostCoins ?? null,
    unlocked_by_ids: msg.unlockedByIds ?? [],
    is_read: Boolean(msg.isRead),
    created_at: toIsoTimestamp(msg.createdAt),
  };
  const compactPayload = {
    id: msg.id,
    sender_id: msg.senderId,
    sender_name: msg.senderName,
    sender_username: msg.senderUsername,
    receiver_id: msg.receiverId,
    receiver_name: msg.receiverName,
    text: msg.text,
    media_type: msg.mediaType ?? null,
    media_url: msg.mediaUrl ?? null,
    created_at: toIsoTimestamp(msg.createdAt),
  };

  const tryUpsert = async (tableName: 'messages' | 'direct_messages') => {
    try {
      const { error } = await supabase
        .from(tableName)
        .upsert(fullPayload, { onConflict: 'id' });
      if (!error) return true;
      const { error: compactErr } = await supabase
        .from(tableName)
        .upsert(compactPayload, { onConflict: 'id' });
      return !compactErr;
    } catch {
      return false;
    }
  };

  const [resPrimary, resSecondary] = await Promise.all([
    tryUpsert('messages'),
    tryUpsert('direct_messages'),
  ]);
  return resPrimary || resSecondary;
}

export async function markMessagesReadInSupabase(
  messageIds: string[]
): Promise<void> {
  if (!messageIds.length) return;
  const cleanIds = messageIds.filter(Boolean).slice(0, 100);
  if (cleanIds.length === 0) return;
  try {
    await Promise.all([
      supabase.from('messages').update({ is_read: true }).in('id', cleanIds),
      supabase.from('direct_messages').update({ is_read: true }).in('id', cleanIds),
    ]);
  } catch {
    // Ignore optional schema differences
  }
}

export async function uploadMessageMediaToSupabase(
  file: File | Blob,
  userId: string,
  preferredName?: string
): Promise<{
  publicUrl: string | null;
  mediaType?: 'image' | 'video' | 'audio';
  error?: string;
}> {
  const mime = String(file.type || '').toLowerCase();
  const isVideo = mime.startsWith('video/');
  const isImage = mime.startsWith('image/');
  const isAudio = mime.startsWith('audio/');
  if (!isVideo && !isImage && !isAudio) {
    return {
      publicUrl: null,
      error: 'Yalnız foto, video və ya səs faylı göndərə bilərsiniz.',
    };
  }
  const maxBytes = 25 * 1024 * 1024;
  if (file.size > maxBytes) {
    return { publicUrl: null, error: 'Fayl ölçüsü 25MB-dan kiçik olmalıdır.' };
  }

  const cleanUid = String(userId || 'user').replace(/[^a-zA-Z0-9_-]/g, '') || 'user';
  const fileName =
    preferredName || (file instanceof File ? file.name : isAudio ? 'voice.webm' : 'media.bin');
  const rawExt = (fileName.split('.').pop() || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const safeExt =
    rawExt || (isVideo ? 'mp4' : isAudio ? (mime.includes('mp4') ? 'm4a' : 'webm') : 'jpg');
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const folder = isAudio ? 'chat-voice' : 'chat-media';
  const filePath = `${folder}/${cleanUid}/${Date.now()}_${randomSuffix}.${safeExt}`;

  try {
    const { error: uploadError } = await supabase.storage
      .from('media')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType:
          mime || (isVideo ? 'video/mp4' : isAudio ? 'audio/webm' : 'image/jpeg'),
      });

    if (uploadError) {
      return {
        publicUrl: null,
        error: `Media Supabase Storage ("media") buketinə yüklənə bilmədi: ${uploadError.message}`,
      };
    }

    const { data } = supabase.storage.from('media').getPublicUrl(filePath);
    if (!data?.publicUrl) {
      return {
        publicUrl: null,
        error: 'Yüklənmiş medianın linki əldə edilə bilmədi.',
      };
    }

    return {
      publicUrl: data.publicUrl,
      mediaType: isVideo ? 'video' : isAudio ? 'audio' : 'image',
    };
  } catch {
    return {
      publicUrl: null,
      error: 'Media yüklənərkən şəbəkə xətası baş verdi.',
    };
  }
}

// ==========================================
// 6. PUSH SUBSCRIPTIONS & BACKGROUND PUSH (public.push_subscriptions)
// ==========================================
export async function upsertPushSubscriptionToSupabase(payload: {
  userId: string;
  userEmail?: string;
  endpoint: string;
  p256dh?: string;
  auth?: string;
  subscription: Record<string, unknown>;
  deviceLabel?: string;
}): Promise<boolean> {
  if (!payload.userId || payload.userId === 'guest') return false;
  const subId = `ps-${payload.userId.replace(/[^a-zA-Z0-9_-]/g, '')}-${
    payload.endpoint.slice(-24).replace(/[^a-zA-Z0-9_-]/g, '') || 'web'
  }`;
  const nowIso = new Date().toISOString();

  try {
    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        id: subId,
        user_id: payload.userId,
        user_email: (payload.userEmail || '').trim().toLowerCase() || null,
        endpoint: payload.endpoint,
        p256dh: payload.p256dh || null,
        auth: payload.auth || null,
        subscription: payload.subscription,
        device_label: payload.deviceLabel || null,
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );
    if (!error) return true;

    const { error: fallbackErr } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: payload.userId,
        endpoint: payload.endpoint,
        subscription: payload.subscription,
        updated_at: nowIso,
      },
      { onConflict: 'user_id' }
    );
    if (!fallbackErr) return true;

    const { error: minimalErr } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: payload.userId,
        subscription: payload.subscription,
      },
      { onConflict: 'user_id' }
    );
    if (!minimalErr) return true;

    const { data: existingRows } = await supabase
      .from('push_subscriptions')
      .select('user_id')
      .eq('user_id', payload.userId)
      .limit(1);

    if (Array.isArray(existingRows) && existingRows.length > 0) {
      const { error: updateErr } = await supabase
        .from('push_subscriptions')
        .update({ subscription: payload.subscription })
        .eq('user_id', payload.userId);
      return !updateErr;
    }

    const { error: insertErr } = await supabase.from('push_subscriptions').insert({
      user_id: payload.userId,
      subscription: payload.subscription,
    });
    return !insertErr;
  } catch {
    return false;
  }
}

export async function triggerSupabasePushNotification(payload: {
  targetUserId?: string;
  broadcastAll?: boolean;
  excludeUserId?: string;
  eventType?: 'incoming_call' | 'live_room' | 'general';
  title: string;
  body: string;
  url?: string;
  data?: Record<string, unknown>;
}): Promise<void> {
  try {
    const edgeBody: Record<string, unknown> = {
      title: payload.title,
      body: payload.body,
      url: payload.url || 'https://pultok.com',
    };
    if (payload.targetUserId) {
      edgeBody.targetUserId = payload.targetUserId;
    }
    if (payload.broadcastAll) {
      edgeBody.broadcastAll = true;
    }
    if (payload.excludeUserId) {
      edgeBody.excludeUserId = payload.excludeUserId;
    }
    if (payload.eventType) {
      edgeBody.eventType = payload.eventType;
    }
    if (payload.data) {
      edgeBody.data = payload.data;
    }

    // 1. Invoke Supabase Edge Function ('send-push')
    void supabase.functions
      .invoke('send-push', {
        body: edgeBody,
      })
      .catch(() => {});

    // 2. Optional external Web Push webhook if configured
    const webhookUrl = String(import.meta.env.VITE_PUSH_WEBHOOK_URL ?? '').trim();
    if (webhookUrl && /^https?:\/\//i.test(webhookUrl)) {
      void fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(edgeBody),
      }).catch(() => {});
    }
  } catch {
    // Non-blocking: Realtime fallback still delivers immediately to active/background tabs
  }
}

export async function updateUserLastSeenInSupabase(userId: string): Promise<boolean> {
  if (!userId || userId === 'guest') return false;
  const nowIso = new Date().toISOString();
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ last_seen: nowIso })
      .eq('id', userId);
    if (!error) return true;

    const { error: usersErr } = await supabase
      .from('users')
      .update({ last_seen: nowIso })
      .eq('id', userId);
    if (!usersErr) return true;

    // Zero-schema fallback: persist __last_seen inside profiles.social_links
    const { data: existing } = await supabase
      .from('profiles')
      .select('social_links')
      .eq('id', userId)
      .maybeSingle();
    const prevSocial =
      existing && typeof existing.social_links === 'object' && existing.social_links
        ? (existing.social_links as Record<string, string>)
        : {};
    const { error: socialErr } = await supabase
      .from('profiles')
      .update({ social_links: { ...prevSocial, __last_seen: nowIso } })
      .eq('id', userId);
    return !socialErr;
  } catch {
    return false;
  }
}

export interface SupabaseCallRow {
  id: string;
  caller_id: string;
  receiver_id: string;
  call_type: 'voice' | 'video';
  status: 'ringing' | 'connected' | 'rejected' | 'declined' | 'ended';
  caller_name?: string;
  caller_username?: string;
  caller_avatar_url?: string;
  caller_email?: string;
  receiver_email?: string;
  rate_per_minute?: number;
  created_at?: string;
}

export async function insertCallToSupabase(payload: {
  id: string;
  callerId: string;
  receiverId: string;
  callType: 'voice' | 'video';
  status?: 'ringing' | 'connected' | 'rejected' | 'ended';
  callerName?: string;
  callerUsername?: string;
  callerAvatarUrl?: string;
  callerEmail?: string;
  receiverEmail?: string;
  ratePerMinute?: number;
}): Promise<boolean> {
  if (!payload.id || !payload.callerId || !payload.receiverId) return false;
  try {
    const { error } = await supabase.from('calls').upsert(
      {
        id: payload.id,
        caller_id: payload.callerId,
        receiver_id: payload.receiverId,
        call_type: payload.callType,
        status: payload.status || 'ringing',
        caller_name: payload.callerName || null,
        caller_username: payload.callerUsername || null,
        caller_avatar_url: payload.callerAvatarUrl || null,
        caller_email: payload.callerEmail || null,
        receiver_email: payload.receiverEmail || null,
        rate_per_minute: payload.ratePerMinute ?? null,
      },
      { onConflict: 'id' }
    );
    if (!error) return true;

    const { error: compactErr } = await supabase.from('calls').upsert(
      {
        id: payload.id,
        caller_id: payload.callerId,
        receiver_id: payload.receiverId,
        call_type: payload.callType,
        status: payload.status || 'ringing',
      },
      { onConflict: 'id' }
    );
    return !compactErr;
  } catch {
    return false;
  }
}

export async function updateCallStatusInSupabase(
  callId: string,
  status: 'ringing' | 'connected' | 'rejected' | 'declined' | 'ended'
): Promise<boolean> {
  if (!callId) return false;
  try {
    const { error } = await supabase
      .from('calls')
      .update({ status })
      .eq('id', callId);
    return !error;
  } catch {
    return false;
  }
}



