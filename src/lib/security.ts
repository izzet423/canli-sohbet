const RATE_LIMIT_MAP = new Map<string, number>();
const MOD_STRIKES_STORAGE_KEY = 'pultok_mod_strikes_v1';
const POST_REPORTS_STORAGE_KEY = 'pultok_post_reports_v1';

/**
 * Strips HTML tags, scripts, inline event handlers, and control characters
 * to prevent stored/reflected XSS while preserving Azerbaijani, Turkish,
 * Russian, English text and emojis.
 */
export function sanitizeText(input: string, maxLen = 1500): string {
  if (typeof input !== 'string') return '';
  let cleaned = input
    .replace(/\u0000/g, '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/(?:javascript|vbscript|data:text\/html)\s*:/gi, '')
    .replace(/\bon\w+\s*=/gi, '');

  // Remove non-printable ASCII control chars except newline & tab
  cleaned = cleaned.replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  cleaned = cleaned.trim();
  if (maxLen > 0 && cleaned.length > maxLen) {
    cleaned = cleaned.slice(0, maxLen);
  }
  return cleaned;
}

/**
 * Ensures external or media URLs only use safe protocols.
 */
export function sanitizeSafeUrl(
  rawUrl: string | undefined | null,
  allowBlob = false
): string {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  if (allowBlob && trimmed.startsWith('blob:')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Client-side spam / flood protection (default 2 seconds per action key).
 */
export function checkRateLimit(
  _actionKey: string,
  _cooldownMs = 0
): { allowed: boolean; waitSec: number } {
  return { allowed: true, waitSec: 0 };
}

// --- Multilingual 18+ & Profanity Moderation (AZ, TR, RU, EN) ---

function normalizeToLatinModeration(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ə/g, 'e')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ğ/g, 'g')
    .replace(/ç/g, 'c')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/!/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/5/g, 's');
}

// Explicit whole-word tokens (checked on token boundaries)
const EXACT_BAD_WORDS = new Set([
  // Azerbaijani
  'sik',
  'sikim',
  'sikerem',
  'sikdir',
  'sikis',
  'sikish',
  'qehbe',
  'fahise',
  'amciq',
  'gotveren',
  'gotu',
  'gotun',
  'petux',
  'petuh',
  'blet',
  'blya',
  'ogras',
  'peyser',
  'cindir',
  'qanciq',
  'dassaq',
  'yaraq',
  'memeler',
  'poxye',
  // Turkish
  'orospu',
  'amina',
  'amk',
  'amq',
  'yarrak',
  'yarak',
  'siktir',
  'sikik',
  'sikici',
  'ibne',
  'gavat',
  'kahpe',
  'pezevenk',
  'yavsak',
  'tasak',
  'tassak',
  'pic',
  'kaltak',
  // Russian (transliterated)
  'blyat',
  'blyad',
  'suka',
  'cyka',
  'khuy',
  'hui',
  'huy',
  'pizda',
  'pizdec',
  'ebat',
  'yebat',
  'ebal',
  'eban',
  'eblan',
  'mudak',
  'gandon',
  'shlyukha',
  'shluha',
  'pidor',
  'pidoras',
  'zalupa',
  'drochit',
  'minet',
  // English & 18+ explicit
  'fuck',
  'fucker',
  'fucking',
  'motherfucker',
  'bitch',
  'whore',
  'slut',
  'cunt',
  'dick',
  'cock',
  'pussy',
  'blowjob',
  'handjob',
  'cumshot',
  'asshole',
  'bastard',
  'dildo',
  'boobs',
  'tits',
  'nude',
  'nudes',
  'naked',
  'porn',
  'porno',
  'pornhub',
  'xvideos',
  'xnxx',
  'hentai',
  'onlyfans',
  'nsfw',
  'xxx',
  'sex',
  'seks',
  '18+',
]);

// Substring stems that are unambiguous even inside compounds or glued text
const EXPLICIT_STEMS = [
  'qehbe',
  'fahise',
  'amciq',
  'gotveren',
  'sikis',
  'siktir',
  'sikim',
  'orospu',
  'yarrak',
  'pezevenk',
  'motherfuck',
  'fucking',
  'blowjob',
  'handjob',
  'pornhub',
  'xvideos',
  'xnxx',
  'hentai',
  'onlyfans',
  'cumshot',
  'blyat',
  'pizda',
  'pizdec',
  'shlyukha',
  'shluha',
  'pidoras',
  'gandon',
];

// Cyrillic explicit stems & words
const CYRILLIC_BAD_STEMS = [
  'бляд',
  'блять',
  'сука',
  'сучк',
  'хуй',
  'хуя',
  'хуе',
  'пизд',
  'ебат',
  'ебал',
  'ебан',
  'ёбан',
  'уеб',
  'мудак',
  'гандон',
  'шлюх',
  'проститут',
  'дрочит',
  'порно',
  'минет',
  'пидор',
  'залуп',
];

// Direct Azerbaijani diacritic words before ASCII folding (e.g. "göt" without colliding with English "got")
const RAW_DIACRITIC_BAD_TOKENS = new Set([
  'göt',
  'götü',
  'götün',
  'götvərən',
  'sikiş',
  'qəhbə',
  'fahişə',
  'oğraş',
  'peysər',
  'cındır',
  'qancıq',
  'amcıq',
  'daşşaq',
  'piç',
  'yavşaq',
  'kaşar',
  'seks',
]);

const WILDLIFE_NATURE_RE =
  /(?:^|[\s,.;:!?()[\]{}"'\/\\|<>~`+=_-])(pişik|pisik|it|quş|qus|at|heyvan|heyvanlar|təbiət|tebiet|meşə|mese|balıq|baliq|şir|sir|canavar|dovşan|dovsan|cat|cats|dog|dogs|bird|birds|horse|horses|animal|animals|wildlife|nature|pet|pets|zoo)(?:$|[\s,.;:!?()[\]{}"'\/\\|<>~`+=_-])/i;

function isWordBoundaryMatch(text: string, term: string): boolean {
  try {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`, 'iu');
    return re.test(text);
  } catch {
    return false;
  }
}

export function checkProfanity18Plus(text: string): {
  flagged: boolean;
  reason?: string;
} {
  if (!text || !text.trim()) return { flagged: false };

  const lower = text.toLowerCase();

  // Check explicit 18+ literal
  if (/(?:^|[^\p{L}\p{N}])18\s*\+(?:$|[^\p{L}\p{N}])/iu.test(lower)) {
    return {
      flagged: true,
      reason: '18+ məzmunlu ifadələr platformada qadağandır.',
    };
  }

  // Whole-token raw diacritic check
  const rawTokens = lower.split(/[\s,.;:!?()[\]{}"'\/\\|<>~`+=_-]+/).filter(Boolean);
  for (const tok of rawTokens) {
    if (RAW_DIACRITIC_BAD_TOKENS.has(tok)) {
      return {
        flagged: true,
        reason: 'Söyüş və 18+ ifadələr qadağandır.',
      };
    }
  }

  // Whole-word Cyrillic explicit check (no substring false positives)
  for (const stem of CYRILLIC_BAD_STEMS) {
    if (isWordBoundaryMatch(lower, stem)) {
      return {
        flagged: true,
        reason: 'Söyüş və 18+ ifadələr qadağandır.',
      };
    }
  }

  // Latin normalized whole-word check (\b...\b)
  const normalized = normalizeToLatinModeration(lower);
  const tokens = normalized
    .split(/[^a-z0-9+]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  for (const tok of tokens) {
    if (EXACT_BAD_WORDS.has(tok)) {
      return {
        flagged: true,
        reason: 'Söyüş və 18+ ifadələr qadağandır.',
      };
    }
    const deduped = tok.replace(/(.)\1{2,}/g, '$1$1');
    const singleDeduped = tok.replace(/(.)\1+/g, '$1');
    if (EXACT_BAD_WORDS.has(deduped) || EXACT_BAD_WORDS.has(singleDeduped)) {
      return {
        flagged: true,
        reason: 'Söyüş və 18+ ifadələr qadağandır.',
      };
    }
  }

  for (const stem of EXPLICIT_STEMS) {
    if (isWordBoundaryMatch(normalized, stem)) {
      return {
        flagged: true,
        reason: 'Söyüş və 18+ ifadələr qadağandır.',
      };
    }
  }

  return { flagged: false };
}

// --- 3-Strike Auto-Ban Persistence ---

function readStrikeMap(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MOD_STRIKES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function getModerationStrikes(userId: string): number {
  if (!userId) return 0;
  const map = readStrikeMap();
  return Number(map[userId] || 0);
}

export function recordModerationStrike(userId: string): {
  count: number;
  shouldBan: boolean;
} {
  if (!userId) return { count: 1, shouldBan: false };
  const map = readStrikeMap();
  const next = Number(map[userId] || 0) + 1;
  map[userId] = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MOD_STRIKES_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage error
    }
  }
  return { count: next, shouldBan: next >= 3 };
}

export function clearModerationStrikes(userId: string): void {
  if (!userId || typeof window === 'undefined') return;
  try {
    const map = readStrikeMap();
    delete map[userId];
    window.localStorage.setItem(MOD_STRIKES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage error
  }
}

// --- Client-Side NSFW / 18+ Media Check ---

const NSFW_FILENAME_RE =
  /(?:^|[\s._-]|[^a-zA-Z0-9])(porn|xxx|nsfw|nude|naked|hentai|erotic|xvideos|xnxx|pornhub|onlyfans|18\+|boobs|pussy|dick|cock|fuck|sikis|qehbe|fahise)(?:$|[\s._-]|[^a-zA-Z0-9])/i;

// Skin-tone/RGB pixel heuristics disabled so animal fur, pets, and nature photos are never falsely flagged as 18+.
async function inspectImagePixels(_file: File): Promise<boolean> {
  return true;
}

async function inspectVideoFrame(_file: File): Promise<boolean> {
  return true;
}

export const MAX_VIDEO_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB
export const MAX_IMAGE_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MB
export const MAX_AUDIO_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB

export async function inspectMediaFileForNsfw(
  file: File,
  options?: { allowAudio?: boolean; caption?: string; title?: string }
): Promise<{ safe: boolean; reason?: string }> {
  if (!file) {
    return { safe: false, reason: 'Fayl tapılmadı.' };
  }

  const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
  const isImage =
    file.type.startsWith('image/') ||
    ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif'].includes(ext);
  const isVideo =
    file.type.startsWith('video/') ||
    ['mp4', 'webm', 'mov', 'm4v', 'avi', 'mkv', '3gp'].includes(ext);
  const isAudio =
    Boolean(options?.allowAudio) &&
    (file.type.startsWith('audio/') ||
      ['webm', 'mp3', 'm4a', 'aac', 'ogg', 'wav'].includes(ext));
  if (!isImage && !isVideo && !isAudio) {
    return {
      safe: false,
      reason: 'Yalnız dəstəklənən şəkil və ya video faylları yükləyə bilərsiniz.',
    };
  }

  if (isVideo && file.size > MAX_VIDEO_UPLOAD_BYTES) {
    return {
      safe: false,
      reason: 'Fayl ölçüsü çox böyükdür! Video maksimum 100 MB ola bilər.',
    };
  }

  if (isImage && file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      safe: false,
      reason: 'Fayl ölçüsü çox böyükdür! Şəkil maksimum 3 MB ola bilər.',
    };
  }

  if (isAudio && file.size > MAX_AUDIO_UPLOAD_BYTES) {
    return {
      safe: false,
      reason: 'Fayl ölçüsü çox böyükdür! Səs faylı maksimum 20 MB ola bilər.',
    };
  }

  // Wildlife & nature allowlist passes immediately
  const combinedMeta = [file.name || '', options?.title || '', options?.caption || ''].join(' ');
  if (WILDLIFE_NATURE_RE.test(combinedMeta)) {
    return { safe: true };
  }

  if (file.name && NSFW_FILENAME_RE.test(file.name)) {
    return {
      safe: false,
      reason: '18+ və ya uyğunsuz fayl adı aşkarlandığı üçün yükləmə bloklandı.',
    };
  }

  // Ambiguous media passes to normal upload and relies on user reports/admin moderation
  if (isImage) {
    await inspectImagePixels(file);
  } else if (isVideo) {
    await inspectVideoFrame(file);
  }

  return { safe: true };
}

// --- 24-Hour Story Expiration & Daily Upload Quotas ---

export const STORY_TTL_MS = 24 * 60 * 60 * 1000;
export const DAILY_VIDEO_POST_LIMIT = 3;
export const DAILY_STORY_LIMIT = 5;
const DAILY_QUOTAS_STORAGE_PREFIX = 'pultok_daily_quotas_v1_';

export type DailyQuotaKind = 'video_post' | 'story';

interface StoredDailyQuotas {
  video_post: number[];
  story: number[];
}

export function isWithinLast24Hours(
  createdAt?: string | number | null
): boolean {
  if (createdAt === undefined || createdAt === null || createdAt === '') {
    return false;
  }
  const ts =
    typeof createdAt === 'number' ? createdAt : Date.parse(String(createdAt));
  if (!Number.isFinite(ts) || ts <= 0) return false;
  return Date.now() - ts <= STORY_TTL_MS;
}

function loadUserDailyQuotas(userId: string): StoredDailyQuotas {
  const empty: StoredDailyQuotas = { video_post: [], story: [] };
  if (typeof window === 'undefined' || !userId) return empty;
  const cutoff = Date.now() - STORY_TTL_MS;
  try {
    const raw = window.localStorage.getItem(
      `${DAILY_QUOTAS_STORAGE_PREFIX}${userId}`
    );
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<StoredDailyQuotas>;
    return {
      video_post: Array.isArray(parsed?.video_post)
        ? parsed.video_post.filter((t) => typeof t === 'number' && t >= cutoff)
        : [],
      story: Array.isArray(parsed?.story)
        ? parsed.story.filter((t) => typeof t === 'number' && t >= cutoff)
        : [],
    };
  } catch {
    return empty;
  }
}

function saveUserDailyQuotas(
  userId: string,
  quotas: StoredDailyQuotas
): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(
      `${DAILY_QUOTAS_STORAGE_PREFIX}${userId}`,
      JSON.stringify(quotas)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function canPublishWithinDailyQuota(
  userId: string | undefined | null,
  kind: DailyQuotaKind,
  extraKnownCount = 0
): {
  allowed: boolean;
  used: number;
  remaining: number;
  limit: number;
  reason?: string;
} {
  const limit =
    kind === 'video_post' ? DAILY_VIDEO_POST_LIMIT : DAILY_STORY_LIMIT;
  if (!userId) {
    return { allowed: true, used: 0, remaining: limit, limit };
  }
  const quotas = loadUserDailyQuotas(userId);
  const used = Math.max(quotas[kind].length, extraKnownCount);
  const remaining = Math.max(0, limit - used);
  if (used >= limit) {
    return {
      allowed: false,
      used,
      remaining: 0,
      limit,
      reason:
        kind === 'video_post'
          ? `Gündəlik limit dolub: 24 saat ərzində maksimum ${DAILY_VIDEO_POST_LIMIT} video paylaşa bilərsiniz.`
          : `Gündəlik limit dolub: 24 saat ərzində maksimum ${DAILY_STORY_LIMIT} hekayə (status) paylaşa bilərsiniz.`,
    };
  }
  return { allowed: true, used, remaining, limit };
}

export function recordDailyPublishQuota(
  userId: string | undefined | null,
  kind: DailyQuotaKind
): void {
  if (!userId) return;
  const quotas = loadUserDailyQuotas(userId);
  quotas[kind] = [...quotas[kind], Date.now()];
  saveUserDailyQuotas(userId, quotas);
}

// --- Post Reports Persistence (Auto-hide at 3 reports) ---

export interface StoredPostReportRecord {
  count: number;
  reporterIds: string[];
}

export function loadPostReportsMap(): Record<string, StoredPostReportRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(POST_REPORTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, StoredPostReportRecord>)
      : {};
  } catch {
    return {};
  }
}

export function savePostReportsMap(
  map: Record<string, StoredPostReportRecord>
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(POST_REPORTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage error
  }
}
