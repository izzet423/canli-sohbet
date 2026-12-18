(function () {
  var ADSENSE_CLIENT_ID = 'ca-pub-7306555788309091';

  function isApkEnvironment() {
    try {
      if (window.__PULTOK_IN_APP__ === true) return true;
      var cap = window.Capacitor;
      if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) {
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  function hideWebAds() {
    try {
      var adsenseScript = document.getElementById('pultok-adsense-script');
      if (adsenseScript && adsenseScript.parentNode) {
        adsenseScript.parentNode.removeChild(adsenseScript);
      }
      var adsenseMeta = document.querySelector('meta[name="google-adsense-account"]');
      if (adsenseMeta && adsenseMeta.parentNode) {
        adsenseMeta.parentNode.removeChild(adsenseMeta);
      }
      var nodes = document.querySelectorAll('aside[aria-label="Reklam"], ins.adsbygoogle');
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].style.display = 'none';
      }
    } catch (e) {}
  }

  function showRewardedAd(adUnitId) {
    if (!isApkEnvironment()) {
      return Promise.resolve({ ok: false, reason: 'web_mode' });
    }
    try {
      var cap = window.Capacitor;
      var admob = cap && cap.Plugins && (cap.Plugins.AdMob || cap.Plugins.AdMobPlus);
      if (admob) {
        var prep =
          typeof admob.prepareRewardVideoAd === 'function'
            ? Promise.resolve(
                admob.prepareRewardVideoAd(adUnitId ? { adId: adUnitId } : {})
              ).catch(function () {})
            : Promise.resolve();
        return prep.then(function () {
          if (typeof admob.showRewardVideoAd === 'function') {
            return Promise.resolve(admob.showRewardVideoAd())
              .then(function (res) {
                return { ok: true, reward: res };
              })
              .catch(function () {
                return { ok: false, reason: 'ad_failed' };
              });
          }
          return { ok: false, reason: 'admob_unavailable' };
        });
      }
      if (window.Android && typeof window.Android.showRewardedAd === 'function') {
        window.Android.showRewardedAd();
        return Promise.resolve({ ok: true });
      }
    } catch (e) {}
    return Promise.resolve({ ok: false, reason: 'admob_not_configured' });
  }

  if (isApkEnvironment()) {
    hideWebAds();
  }

  window.PulTokMonetization = {
    adsenseClientId: ADSENSE_CLIENT_ID,
    isApkEnvironment: isApkEnvironment,
    hideWebAds: hideWebAds,
    showRewardedAd: showRewardedAd,
  };
})();
