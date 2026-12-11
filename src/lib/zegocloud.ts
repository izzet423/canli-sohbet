import type { ZegoCloudConfig } from '../types/pultok';

function readEnvZegoAppId(): number {
  const raw = (import.meta.env.VITE_ZEGO_APP_ID as string | undefined)?.trim() || '';
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function readEnvZegoAppIdStr(): string {
  return (import.meta.env.VITE_ZEGO_APP_ID as string | undefined)?.trim() || '';
}

function readEnvZegoServerSecret(): string {
  return (
    (import.meta.env.VITE_ZEGO_SERVER_SECRET as string | undefined)?.trim() || ''
  );
}

export function resolveZegoCredentials(config?: ZegoCloudConfig | null): {
  appId: number;
  appIdStr: string;
  serverSecret: string;
  enabled: boolean;
} {
  const envAppId = readEnvZegoAppId();
  const envAppIdStr = readEnvZegoAppIdStr();
  const envSecret = readEnvZegoServerSecret();

  const appId = envAppId || Number(config?.appId || 0);
  const appIdStr = envAppIdStr || (appId ? String(appId) : '');
  const serverSecret = envSecret || String(config?.serverSecret || '').trim();
  const enabled = Boolean(appId > 0 && serverSecret.length === 32);

  return {
    appId,
    appIdStr,
    serverSecret,
    enabled,
  };
}

export function isZegoCloudConfigured(config?: ZegoCloudConfig | null): boolean {
  const resolved = resolveZegoCredentials(config);
  return resolved.enabled && resolved.appId > 0 && resolved.serverSecret.length === 32;
}

export function buildOneOnOneCallRoomId(
  callerEmailOrId?: string | null,
  receiverEmailOrId?: string | null
): string {
  const first = String(callerEmailOrId || 'usera').trim().toLowerCase();
  const second = String(receiverEmailOrId || 'userb').trim().toLowerCase();
  const sortedIds = [first, second].sort();
  return (
    ('call' + sortedIds[0] + sortedIds[1])
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 64) || 'callpultok1'
  );
}

export function cleanZegoRoomId(raw?: string | null, fallback = 'pultok1'): string {
  const cleaned = String(raw || fallback).replace(/[^a-zA-Z0-9]/g, '').slice(0, 64);
  return cleaned || fallback;
}

export function cleanZegoUserId(raw?: string | null): string {
  const fallback = `user${Date.now()}`;
  const cleaned = String(raw || fallback).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 48);
  return cleaned || 'user123';
}

export function cleanZegoUserName(raw?: string | null, fallback = 'Istifadeci'): string {
  const cleaned = String(raw || fallback)
    .replace(/[^a-zA-Z0-9 _]/g, '')
    .trim()
    .slice(0, 64);
  return cleaned || fallback;
}

export function sanitizeZegoId(raw: string, fallback = 'pultok1'): string {
  return cleanZegoRoomId(raw, fallback);
}

export function getZegoServerUrls(appId: number): string[] {
  return [
    `wss://webliveroom${appId}-api.zegocloud.com/ws`,
    'wss://webliveroom-api.zegocloud.com/ws',
    `wss://webliveroom${appId}-api.zego.im/ws`,
    'wss://webliveroom-api.zego.im/ws',
  ];
}

export function getZegoPrimaryServerUrl(appId: number): string {
  return `wss://webliveroom${appId}-api.zegocloud.com/ws`;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

/**
 * Generates a ZEGOCLOUD Token04 (AES-CBC + PKCS7 padding, 16-byte IV) in the browser via Web Crypto API.
 * Matches ZEGOCLOUD's official Token04 layout & ZegoUIKitPrebuilt.generateKitTokenForTest.
 */
export async function generateZegoToken04Browser(
  appId: number,
  userId: string,
  secret: string,
  effectiveTimeInSeconds = 7200,
  payload = ''
): Promise<string> {
  const cleanSecret = secret.trim();
  if (!appId || !Number.isFinite(appId)) {
    throw new Error('ZEGOCLOUD AppID düzgün deyil.');
  }
  if (!cleanSecret || cleanSecret.length !== 32) {
    throw new Error('ZEGOCLOUD ServerSecret 32 simvoldan ibarət olmalıdır.');
  }
  if (!window.crypto?.subtle) {
    throw new Error('Brauzer WebCrypto dəstəkləmir (HTTPS tələb olunur).');
  }

  const createTime = Math.floor(Date.now() / 1000);
  const nonce = Math.floor(Math.random() * 2147483647);
  const expire = createTime + effectiveTimeInSeconds;

  const tokenInfo: Record<string, unknown> = {
    app_id: appId,
    user_id: userId,
    nonce,
    ctime: createTime,
    expire,
  };
  if (payload) {
    tokenInfo.payload = payload;
  }

  const encoder = new TextEncoder();
  const plainBytes = encoder.encode(JSON.stringify(tokenInfo));
  const secretBytes = encoder.encode(cleanSecret);

  // 16-byte ASCII IV matching Zego Token04 spec
  const ivSeed = Math.random().toString().substring(2, 18).padEnd(16, '0').slice(0, 16);
  const iv = encoder.encode(ivSeed);

  const cryptoKey = await window.crypto.subtle.importKey(
    'raw',
    secretBytes,
    { name: 'AES-CBC' },
    false,
    ['encrypt']
  );

  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-CBC', iv },
    cryptoKey,
    plainBytes
  );
  const cipherBytes = new Uint8Array(encryptedBuffer);

  // Binary layout: [expire (8B big-endian)] [ivLen (2B = 16)] [iv (16B)] [cipherLen (2B)] [cipherBytes]
  const totalLength = 8 + 2 + iv.length + 2 + cipherBytes.length;
  const packed = new Uint8Array(totalLength);
  const view = new DataView(packed.buffer);

  view.setBigInt64(0, BigInt(expire), false);
  view.setInt16(8, iv.length, false);
  packed.set(iv, 10);
  view.setInt16(10 + iv.length, cipherBytes.length, false);
  packed.set(cipherBytes, 12 + iv.length);

  return `04${uint8ToBase64(packed)}`;
}
