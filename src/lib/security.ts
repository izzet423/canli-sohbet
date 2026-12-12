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
  actionKey: string,
  cooldownMs = 2000
): { allowed: boolean; waitSec: number } {
  const now = Date.now();
  const lastMs = RATE_LIMIT_MAP.get(actionKey) || 0;
  const elapsed = now - lastMs;
  if (elapsed < cooldownMs) {
    const waitSec = Math.max(1, Math.ceil((cooldownMs - elapsed) / 1000));
    return { allowed: false, waitSec };
  }
  RATE_LIMIT_MAP.set(actionKey, now);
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

export function checkProfanity18Plus(text: string): {
  flagged: boolean;
  reason?: string;
} {
  if (!text || !text.trim()) return { flagged: false };

  const lower = text.toLowerCase();

  // Check raw diacritic tokens & 18+ literal
  if (/\b18\s*\+/i.test(lower)) {
    return {
      flagged: true,
      reason: '18+ məzmunlu ifadələr platformada qadağandır.',
    };
  }

  const rawTokens = lower.split(/[\s,.;:!?()[\]{}"'\/\\|<>~`+=_-]+/).filter(Boolean);
  for (const tok of rawTokens) {
    if (RAW_DIACRITIC_BAD_TOKENS.has(tok)) {
      return {
        flagged: true,
        reason: 'Söyüş və 18+ ifadələr qadağandır.',
      };
    }
  }

  // Check Cyrillic stems directly
  const compactCyrillic = lower.replace(/[\s._*-]+/g, '');
  for (const stem of CYRILLIC_BAD_STEMS) {
    if (lower.includes(stem) || compactCyrillic.includes(stem)) {
      return {
        flagged: true,
        reason: 'Söyüş və 18+ ifadələr qadağandır.',
      };
    }
  }

  // Latin & l33t normalized check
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
    // Collapse repeated letters like "fuuuck" -> "fuck"
    const deduped = tok.replace(/(.)\1{2,}/g, '$1$1');
    const singleDeduped = tok.replace(/(.)\1+/g, '$1');
    if (EXACT_BAD_WORDS.has(deduped) || EXACT_BAD_WORDS.has(singleDeduped)) {
      return {
        flagged: true,
        reason: 'Söyüş və 18+ ifadələr qadağandır.',
      };
    }
    for (const stem of EXPLICIT_STEMS) {
      if (tok.includes(stem) || deduped.includes(stem)) {
        return {
          flagged: true,
          reason: 'Söyüş və 18+ ifadələr qadağandır.',
        };
      }
    }
  }

  // Catch spaced-out obfuscation like "s.i.k.i.m" or "f u c k"
  const collapsed = normalized.replace(/[^a-z0-9]/g, '');
  for (const stem of EXPLICIT_STEMS) {
    if (collapsed.includes(stem)) {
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
  /(porn|xxx|nsfw|nude|naked|hentai|erotic|xvideos|xnxx|pornhub|onlyfans|18\+|strip|boobs|pussy|dick|cock|fuck|sikis|qehbe|fahise)/i;

function analyzeCanvasSkinExposure(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): { skinRatio: number; centerSkinRatio: number } {
  const { data } = ctx.getImageData(0, 0, w, h);
  let totalPixels = 0;
  let skinPixels = 0;
  let centerPixels = 0;
  let centerSkinPixels = 0;

  const minX = Math.floor(w * 0.2);
  const maxX = Math.ceil(w * 0.8);
  const minY = Math.floor(h * 0.2);
  const maxY = Math.ceil(h * 0.8);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];
      if (a < 128) continue;

      totalPixels++;
      // YCbCr skin-tone cluster heuristic
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      const isSkin =
        r > 70 &&
        g > 40 &&
        b > 20 &&
        r > g &&
        r > b &&
        Math.abs(r - g) > 12 &&
        cb >= 77 &&
        cb <= 127 &&
        cr >= 133 &&
        cr <= 173;

      if (isSkin) {
        skinPixels++;
      }
      if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
        centerPixels++;
        if (isSkin) centerSkinPixels++;
      }
    }
  }

  return {
    skinRatio: totalPixels > 0 ? skinPixels / totalPixels : 0,
    centerSkinRatio: centerPixels > 0 ? centerSkinPixels / centerPixels : 0,
  };
}

async function inspectImagePixels(file: File): Promise<boolean> {
  if (typeof document === 'undefined') return true;
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Image load failed'));
      image.src = objectUrl;
    });
    const size = 96;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return true;
    ctx.drawImage(img, 0, 0, size, size);
    const { skinRatio, centerSkinRatio } = analyzeCanvasSkinExposure(ctx, size, size);
    // Conservative threshold so normal portraits/selfies always pass
    return !(skinRatio > 0.72 && centerSkinRatio > 0.78);
  } catch {
    return true;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function inspectVideoFrame(file: File): Promise<boolean> {
  if (typeof document === 'undefined') return true;
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<boolean>((resolve) => {
      const video = document.createElement('video');
      let settled = false;
      const finish = (safe: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        video.removeAttribute('src');
        video.load();
        resolve(safe);
      };
      const timer = window.setTimeout(() => finish(true), 2500);

      video.muted = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.src = objectUrl;

      video.onloadedmetadata = () => {
        try {
          const targetTime =
            Number.isFinite(video.duration) && video.duration > 0
              ? Math.min(1.2, video.duration * 0.25)
              : 0;
          video.currentTime = targetTime;
        } catch {
          finish(true);
        }
      };

      video.onseeked = () => {
        try {
          const size = 96;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            finish(true);
            return;
          }
          ctx.drawImage(video, 0, 0, size, size);
          const { skinRatio, centerSkinRatio } = analyzeCanvasSkinExposure(ctx, size, size);
          finish(!(skinRatio > 0.74 && centerSkinRatio > 0.8));
        } catch {
          finish(true);
        }
      };

      video.onerror = () => finish(true);
    });
  } catch {
    return true;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function inspectMediaFileForNsfw(
  file: File,
  options?: { allowAudio?: boolean }
): Promise<{ safe: boolean; reason?: string }> {
  if (!file) {
    return { safe: false, reason: 'Fayl tapılmadı.' };
  }

  const maxBytes = 65 * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      safe: false,
      reason: 'Fayl ölçüsü 65 MB-dan böyük ola bilməz.',
    };
  }

  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  const isAudio = Boolean(options?.allowAudio) && file.type.startsWith('audio/');
  if (!isImage && !isVideo && !isAudio) {
    return {
      safe: false,
      reason: 'Yalnız dəstəklənən şəkil və ya video faylları yükləyə bilərsiniz.',
    };
  }

  if (file.name && NSFW_FILENAME_RE.test(file.name)) {
    return {
      safe: false,
      reason: '18+ və ya uyğunsuz fayl adı aşkarlandığı üçün yükləmə bloklandı.',
    };
  }

  if (isImage) {
    const safeImg = await inspectImagePixels(file);
    if (!safeImg) {
      return {
        safe: false,
        reason: '18+ açıq-saçıq görüntü şübhəsi səbəbindən şəkil bloklandı.',
      };
    }
  } else if (isVideo) {
    const safeVid = await inspectVideoFrame(file);
    if (!safeVid) {
      return {
        safe: false,
        reason: '18+ açıq-saçıq görüntü şübhəsi səbəbindən video bloklandı.',
      };
    }
  }

  return { safe: true };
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
