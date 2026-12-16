import { Capacitor } from '@capacitor/core';

export function isApkOrStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (Capacitor.isNativePlatform()) return true;
    const w = window as unknown as Record<string, unknown>;
    if (w.__PULTOK_IN_APP__ === true) return true;

    const params = new URLSearchParams(window.location.search || '');
    const modeParam = (
      params.get('apk') ||
      params.get('twa') ||
      params.get('webview') ||
      params.get('mode') ||
      ''
    ).toLowerCase();
    if (
      modeParam === '1' ||
      modeParam === 'true' ||
      modeParam === 'apk' ||
      modeParam === 'webview' ||
      modeParam === 'twa'
    ) {
      return true;
    }

    const ref = (document.referrer || '').toLowerCase();
    if (ref.startsWith('android-app://')) return true;

    const nav = window.navigator as Navigator & { standalone?: boolean };
    const isStandalone =
      (typeof window.matchMedia === 'function' &&
        (window.matchMedia('(display-mode: standalone)').matches ||
          window.matchMedia('(display-mode: fullscreen)').matches ||
          window.matchMedia('(display-mode: minimal-ui)').matches)) ||
      nav?.standalone === true;
    if (isStandalone) return true;

    const ua = nav?.userAgent || '';
    const isWebViewUa =
      /;\s*wv\)/i.test(ua) ||
      (/Android/i.test(ua) &&
        /Version\/[\d.]+/i.test(ua) &&
        /Chrome\/[\d.]+/i.test(ua)) ||
      (/iPhone|iPad|iPod/i.test(ua) &&
        /AppleWebKit/i.test(ua) &&
        !/Safari/i.test(ua));
    if (isWebViewUa) return true;

    if (
      w.ReactNativeWebView ||
      w.Capacitor ||
      w.cordova ||
      w.Android ||
      w.AndroidInterface ||
      w.flutter_inappwebview ||
      w.gonative ||
      w.median
    ) {
      return true;
    }

    return window.sessionStorage.getItem('pultok_apk_webview_v1') === '1';
  } catch {
    return false;
  }
}

export const DEFAULT_SIGNED_APK_URL =
  'https://pub-de25f6b40237485a845ef0d7fc3c7cd8.r2.dev/PULTOK.apk';

const LEGACY_PLACEHOLDER_APK_URL =
  'https://github.com/izzet423/pultok-apk/releases/download/v1.0/PulTok-signed.apk';

export function getApkDownloadUrl(configuredUrl?: string | null): string {
  const fromConfig = String(configuredUrl || '').trim();
  if (
    fromConfig &&
    fromConfig.toLowerCase() !== LEGACY_PLACEHOLDER_APK_URL.toLowerCase()
  ) {
    return fromConfig;
  }
  const fromEnv = String(
    (import.meta.env.VITE_APK_DOWNLOAD_URL as string | undefined) || ''
  ).trim();
  if (
    fromEnv &&
    fromEnv.toLowerCase() !== LEGACY_PLACEHOLDER_APK_URL.toLowerCase()
  ) {
    return fromEnv;
  }
  return DEFAULT_SIGNED_APK_URL;
}
