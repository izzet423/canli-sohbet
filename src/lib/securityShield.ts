export const SECURITY_XSS_SQL_NOTICE =
  'Təhlükəsizlik Qalxanı: Zərərli kod və ya skript cəhdi (XSS / SQL Injection) aşkarlandı və bloklandı.';

export const SECURITY_RATE_LIMIT_NOTICE =
  'Təhlükəsizlik: Çox sürətli əməliyyat aşkarlandı, zəhmət olmasa 1 dəqiqə gözləyin';

export const SECURITY_TAMPER_NOTICE =
  'Təhlükəsizlik Qalxanı: Sikkə balansı və ya Admin statusunda icazəsiz dəyişiklik aşkarlandı və bazadan bərpa edildi.';

export const SECURITY_INSPECT_NOTICE =
  'Təhlükəsizlik Qalxanı: Saytın mənbə kodu və tərtibatçı alətləri qorunur.';

// ==========================================
// 1. XSS, SQL Injection & Malicious Code Sanitizer
// ==========================================

const XSS_PATTERNS: RegExp[] = [
  /<\s*\/?\s*script\b/i,
  /<\s*\/?\s*iframe\b/i,
  /<\s*\/?\s*(?:object|embed|applet|base|meta|link|form|frame|frameset)\b/i,
  /<\s*(?:svg|img|video|audio|body|div|a)\b[^>]*\bon[a-z]+\s*=/i,
  /(?:javascript|vbscript|livescript)\s*:/i,
  /data\s*:\s*text\/html/i,
  /\bon(?:error|load|click|dblclick|mouseover|mouseenter|mouseleave|focus|blur|input|change|submit|keydown|keyup|keypress|toggle|animationstart|transitionend|pointerdown)\s*=/i,
  /\b(?:document\s*\.\s*(?:cookie|write|domain|location)|window\s*\.\s*location|eval\s*\(|new\s+Function\s*\()\b/i,
];

const SQLI_PATTERNS: RegExp[] = [
  /\bDROP\s+(?:TABLE|DATABASE|SCHEMA|VIEW|INDEX)\b/i,
  /\bTRUNCATE\s+TABLE\b/i,
  /\bALTER\s+TABLE\b/i,
  /\bDELETE\s+FROM\b/i,
  /\bINSERT\s+INTO\b/i,
  /\bUPDATE\s+[a-z_][a-z0-9_]*\s+SET\b/i,
  /\bUNION\s+(?:ALL\s+)?SELECT\b/i,
  /\bSELECT\s+\*(?:\s+FROM\b|\s*$|\s*;)/i,
  /\bEXEC(?:UTE)?\s+xp_cmdshell\b/i,
  /\b(?:WAITFOR\s+DELAY|BENCHMARK\s*\(|SLEEP\s*\()\b/i,
  /(?:'|")\s*(?:OR|AND)\s+(?:\d+\s*=\s*\d+|'[^']*'\s*=\s*'[^']*'|TRUE\b)/i,
  /(?:;|'|")\s*--\s*(?:$|\s)/,
  /\/\*[\s\S]*?\*\/\s*(?:SELECT|UNION|DROP|DELETE|INSERT|UPDATE)\b/i,
];

function decodeCandidateVariants(raw: string): string[] {
  const variants = [raw];
  try {
    const uriDecoded = decodeURIComponent(raw);
    if (uriDecoded !== raw) variants.push(uriDecoded);
  } catch {
    // Ignore malformed URI sequences
  }
  const entityDecoded = raw
    .replace(/&#(\d+);?/g, (_, code) => {
      const num = Number(code);
      return Number.isFinite(num) && num > 0 && num < 0x10ffff ? String.fromCodePoint(num) : '';
    })
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const num = parseInt(hex, 16);
      return Number.isFinite(num) && num > 0 && num < 0x10ffff ? String.fromCodePoint(num) : '';
    })
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
  if (entityDecoded !== raw) variants.push(entityDecoded);
  return variants;
}

export function containsMaliciousPayload(text?: string | null): boolean {
  if (!text || !text.trim()) return false;
  const variants = decodeCandidateVariants(text);
  return variants.some(
    (variant) =>
      XSS_PATTERNS.some((pattern) => pattern.test(variant)) ||
      SQLI_PATTERNS.some((pattern) => pattern.test(variant))
  );
}

export function hasMaliciousCodeInFields(
  fields: Array<string | undefined | null>
): boolean {
  return fields.some((field) => containsMaliciousPayload(field));
}

export function sanitizeUserText(input: string): string {
  if (!input) return '';
  let cleaned = input;

  // Remove full <script>...</script> and <iframe>...</iframe> blocks first
  cleaned = cleaned
    .replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<\s*iframe\b[^>]*>[\s\S]*?<\s*\/\s*iframe\s*>/gi, '')
    .replace(/<\s*\/?\s*(?:script|iframe|object|embed|applet|base|meta|link|form|svg)\b[^>]*>/gi, '')
    .replace(/(?:javascript|vbscript|livescript)\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/\bon[a-z]{2,20}\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // Strip dangerous SQL keywords/sequences
  cleaned = cleaned
    .replace(/\bDROP\s+(?:TABLE|DATABASE|SCHEMA|VIEW|INDEX)\b/gi, '')
    .replace(/\bTRUNCATE\s+TABLE\b/gi, '')
    .replace(/\bALTER\s+TABLE\b/gi, '')
    .replace(/\bDELETE\s+FROM\b/gi, '')
    .replace(/\bINSERT\s+INTO\b/gi, '')
    .replace(/\bUNION\s+(?:ALL\s+)?SELECT\b/gi, '')
    .replace(/\bSELECT\s+\*(?:\s+FROM\b)?/gi, '')
    .replace(/\bEXEC(?:UTE)?\s+xp_cmdshell\b/gi, '');

  // Neutralize stray HTML tag angle brackets
  cleaned = cleaned.replace(/[<>]/g, '');

  return cleaned.trim();
}

export function sanitizeSearchQuery(input: string): string {
  if (!input) return '';
  return sanitizeUserText(input);
}

// ==========================================
// 2. Bot & Spam Rate Limiter (Max 5 per 60s)
// ==========================================

export type SecurityRateLimitCategory =
  | 'post'
  | 'comment'
  | 'message'
  | 'payment'
  | 'support';

const RATE_LIMIT_STORAGE_PREFIX = 'pultok_sec_rl_v1_';
const memoryRateBuckets = new Map<string, number[]>();

function readRateBucket(bucketKey: string, now: number, windowMs: number): number[] {
  const fromMemory = memoryRateBuckets.get(bucketKey);
  if (fromMemory) {
    return fromMemory.filter((ts) => now - ts < windowMs);
  }
  try {
    const raw = window.sessionStorage.getItem(`${RATE_LIMIT_STORAGE_PREFIX}${bucketKey}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
          .filter((ts) => now - ts < windowMs);
      }
    }
  } catch {
    // Ignore sessionStorage issues
  }
  return [];
}

function writeRateBucket(bucketKey: string, timestamps: number[]): void {
  memoryRateBuckets.set(bucketKey, timestamps);
  try {
    window.sessionStorage.setItem(
      `${RATE_LIMIT_STORAGE_PREFIX}${bucketKey}`,
      JSON.stringify(timestamps)
    );
  } catch {
    // Ignore sessionStorage issues
  }
}

export function checkSecurityRateLimit(
  actorId: string,
  category: SecurityRateLimitCategory,
  maxPerWindow = 5,
  windowMs = 60_000
): { allowed: boolean; remaining: number; message?: string } {
  const normalizedActor = (actorId || 'guest').trim().toLowerCase() || 'guest';
  const bucketKey = `${normalizedActor}__${category}`;
  const now = Date.now();

  const recent = readRateBucket(bucketKey, now, windowMs);
  if (recent.length >= maxPerWindow) {
    return {
      allowed: false,
      remaining: 0,
      message: SECURITY_RATE_LIMIT_NOTICE,
    };
  }

  const next = [...recent, now];
  writeRateBucket(bucketKey, next);

  return {
    allowed: true,
    remaining: Math.max(0, maxPerWindow - next.length),
  };
}

// ==========================================
// 3. Anti-Inspect & Anti-Copy Guard (Non-Owner)
// ==========================================

export function enableAntiInspectGuard(
  isChiefAdmin: boolean,
  onBlocked?: (notice: string) => void
): () => void {
  if (isChiefAdmin) {
    return () => {};
  }

  let lastNoticeAt = 0;
  const notifyThrottled = () => {
    if (!onBlocked) return;
    const now = Date.now();
    if (now - lastNoticeAt > 3500) {
      lastNoticeAt = now;
      onBlocked(SECURITY_INSPECT_NOTICE);
    }
  };

  const handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    notifyThrottled();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    const key = (e.key || '').toLowerCase();
    const isF12 = e.key === 'F12' || e.keyCode === 123;
    const isCtrlOrMeta = e.ctrlKey || e.metaKey;
    const isDevToolsCombo =
      (isCtrlOrMeta && e.shiftKey && ['i', 'j', 'c', 'k'].includes(key)) ||
      (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].includes(key));
    const isViewSourceOrSave =
      isCtrlOrMeta && !e.shiftKey && !e.altKey && (key === 'u' || key === 's');

    if (isF12 || isDevToolsCombo || isViewSourceOrSave) {
      e.preventDefault();
      e.stopPropagation();
      notifyThrottled();
    }
  };

  const handleCopyCut = (e: ClipboardEvent) => {
    const target = e.target as HTMLElement | null;
    const isEditable =
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable);
    if (isEditable) return;

    const selection = window.getSelection()?.toString() || '';
    if (selection.trim().length > 0) {
      e.preventDefault();
      notifyThrottled();
    }
  };

  document.addEventListener('contextmenu', handleContextMenu, { capture: true });
  document.addEventListener('keydown', handleKeyDown, { capture: true });
  document.addEventListener('copy', handleCopyCut, { capture: true });
  document.addEventListener('cut', handleCopyCut, { capture: true });

  return () => {
    document.removeEventListener('contextmenu', handleContextMenu, { capture: true });
    document.removeEventListener('keydown', handleKeyDown, { capture: true });
    document.removeEventListener('copy', handleCopyCut, { capture: true });
    document.removeEventListener('cut', handleCopyCut, { capture: true });
  };
}

// ==========================================
// 4. LocalStorage Tamper Protection (Coins & Admin Role)
// ==========================================

export const PROFILE_SEAL_STORAGE_KEY = 'pultok_sec_profile_seal_v1';
export const ADMINS_SEAL_STORAGE_KEY = 'pultok_sec_admins_seal_v1';
const SEAL_SALT = 'PulTok-CyberShield-2026-AZ-90K6QSI';

function computeDeterministicSeal(payload: string): string {
  const input = `${SEAL_SALT}::${payload}::${SEAL_SALT}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (code + i) & 0xff;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `pt_${(h1 >>> 0).toString(36)}_${(h2 >>> 0).toString(36)}`;
}

export interface SensitiveProfileFields {
  id: string;
  email: string;
  role: string;
  coins: number;
  withdrawableCoins?: number;
}

export function buildProfileSeal(fields: SensitiveProfileFields): string {
  const normalized = JSON.stringify({
    id: fields.id || 'guest',
    email: (fields.email || '').trim().toLowerCase(),
    role: fields.role || 'user',
    coins: Math.max(0, Math.floor(Number(fields.coins) || 0)),
    withdrawableCoins: Math.max(0, Math.floor(Number(fields.withdrawableCoins) || 0)),
  });
  return computeDeterministicSeal(normalized);
}

export function writeProfileSeal(fields: SensitiveProfileFields): void {
  try {
    window.localStorage.setItem(PROFILE_SEAL_STORAGE_KEY, buildProfileSeal(fields));
  } catch {
    // Ignore storage errors
  }
}

export function verifyProfileSeal(fields: SensitiveProfileFields): boolean {
  try {
    const storedSeal = window.localStorage.getItem(PROFILE_SEAL_STORAGE_KEY);
    if (!storedSeal) {
      // If user already has non-default coins or admin role without any seal, reject tampering
      if (fields.role === 'admin' || (fields.id !== 'guest' && fields.coins > 50)) {
        return false;
      }
      return true;
    }
    return storedSeal === buildProfileSeal(fields);
  } catch {
    return false;
  }
}

export function buildAdminListSeal(emails: string[]): string {
  const normalized = JSON.stringify(
    Array.from(new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))).sort()
  );
  return computeDeterministicSeal(normalized);
}

export function writeAdminListSeal(emails: string[]): void {
  try {
    window.localStorage.setItem(ADMINS_SEAL_STORAGE_KEY, buildAdminListSeal(emails));
  } catch {
    // Ignore storage errors
  }
}

export function verifyAdminListSeal(emails: string[]): boolean {
  if (emails.length === 0) return true;
  try {
    const storedSeal = window.localStorage.getItem(ADMINS_SEAL_STORAGE_KEY);
    if (!storedSeal) return false;
    return storedSeal === buildAdminListSeal(emails);
  } catch {
    return false;
  }
}

// ==========================================
// 5. Anti-Clickjacking (Unauthorized Iframe Guard)
// ==========================================

const TRUSTED_ANCESTOR_SUFFIXES = [
  'pultok.com',
  '.pultok.com',
  'aistudio.google.com',
  '.aistudio.google.com',
  '.googleusercontent.com',
  '.run.app',
  '.web.app',
  '.firebaseapp.com',
  'localhost',
  '127.0.0.1',
];

function isTrustedAncestorHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  if (!host) return false;
  try {
    if (host === window.location.hostname.toLowerCase()) return true;
  } catch {
    // Ignore
  }
  return TRUSTED_ANCESTOR_SUFFIXES.some((allowed) =>
    allowed.startsWith('.') ? host.endsWith(allowed) || host === allowed.slice(1) : host === allowed
  );
}

export function isUnauthorizedIframe(): boolean {
  try {
    if (window.self === window.top) {
      return false;
    }
  } catch {
    // Cross-origin frame access threw; evaluate ancestor signals below
  }

  try {
    if (window.top && window.top.location && window.top.location.hostname) {
      if (isTrustedAncestorHostname(window.top.location.hostname)) {
        return false;
      }
    }
  } catch {
    // Expected for cross-origin parent frame
  }

  try {
    const origins = (window.location as Location & { ancestorOrigins?: DOMStringList })
      .ancestorOrigins;
    if (origins && origins.length > 0) {
      for (let i = 0; i < origins.length; i += 1) {
        const originUrl = new URL(origins[i]);
        if (!isTrustedAncestorHostname(originUrl.hostname)) {
          return true;
        }
      }
      return false;
    }
  } catch {
    // Ignore URL parse error
  }

  try {
    if (document.referrer) {
      const refHost = new URL(document.referrer).hostname;
      if (isTrustedAncestorHostname(refHost)) {
        return false;
      }
      return true;
    }
  } catch {
    // Ignore malformed referrer
  }

  // If inside an opaque cross-origin iframe on pultok.com with stripped referrer and no ancestorOrigins, block by default
  try {
    const currentHost = window.location.hostname.toLowerCase();
    if (currentHost === 'pultok.com' || currentHost.endsWith('.pultok.com')) {
      return true;
    }
  } catch {
    return true;
  }

  return false;
}

export function attemptFrameBust(): void {
  try {
    if (window.top && window.top !== window.self) {
      window.top.location.href = window.self.location.href;
    }
  } catch {
    // Cross-origin frame bust blocked by sandbox/browser; UI overlay guard handles blocking
  }
}
