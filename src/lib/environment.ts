const APK_SESSION_KEY = 'pultok_apk_webview_v1';

export const LIVE_SERVER_ORIGIN = 'https://pultok.com';
export const OFFICIAL_SIGNED_APK_URL =
  'https://gitlab.com/pultok-group/pultok-v2/-/raw/main/PulTok..apk?inline=false';

export function isNativeWrappedWebView(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    if (document.referrer && document.referrer.toLowerCase().startsWith('android-app://')) {
      window.sessionStorage.setItem(APK_SESSION_KEY, '1');
      return true;
    }
    const params = new URLSearchParams(window.location.search);
    const apkParam = (
      params.get('apk') ||
      params.get('twa') ||
      params.get('webview') ||
      params.get('mode') ||
      ''
    ).toLowerCase();
    if (
      apkParam === '1' ||
      apkParam === 'true' ||
      apkParam === 'apk' ||
      apkParam === 'webview' ||
      apkParam === 'twa'
    ) {
      window.sessionStorage.setItem(APK_SESSION_KEY, '1');
      return true;
    }
    if (window.sessionStorage.getItem(APK_SESSION_KEY) === '1') {
      return true;
    }
  } catch {
    // Ignore storage errors
  }

  const ua = window.navigator.userAgent || '';

  // Android WebView standard token "; wv)" or Version/x.x Chrome/... Mobile
  if (/;\s*wv\)/i.test(ua)) return true;
  if (/Android/i.test(ua) && /Version\/[\d.]+/i.test(ua) && /Chrome\/[\d.]+/i.test(ua)) {
    return true;
  }

  // iOS WKWebView / UIWebView (AppleWebKit without Safari token)
  if (/iPhone|iPad|iPod/i.test(ua) && /AppleWebKit/i.test(ua) && !/Safari/i.test(ua)) {
    return true;
  }

  // Common APK wrapper bridges
  const w = window as unknown as Record<string, unknown>;
  if (
    Boolean(w.ReactNativeWebView) ||
    Boolean(w.Capacitor) ||
    Boolean(w.cordova) ||
    Boolean(w.Android) ||
    Boolean(w.AndroidInterface) ||
    Boolean(w.flutter_inappwebview) ||
    Boolean(w.gonative) ||
    Boolean(w.median)
  ) {
    return true;
  }

  return false;
}

export function isApkWebView(): boolean {
  if (typeof window === 'undefined') return false;
  if ((window as unknown as Record<string, unknown>).__PULTOK_IN_APP__ === true) {
    return true;
  }
  if (isNativeWrappedWebView()) return true;

  // Installed standalone / TWA display modes (Android TWA / Android & iOS PWA)
  try {
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    ) {
      return true;
    }
  } catch {
    // Ignore
  }

  return false;
}

export function isSafeHttpUrl(rawUrl?: string | null): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
