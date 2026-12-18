(function () {
  function isNativeCapacitor() {
    try {
      var cap = window.Capacitor;
      if (!cap) return false;
      if (typeof cap.isNativePlatform === 'function') {
        return Boolean(cap.isNativePlatform());
      }
      return Boolean(window.__PULTOK_IN_APP__ && cap.Plugins && cap.Plugins.PushNotifications);
    } catch (e) {
      return false;
    }
  }

  function initFcm(onTokenReceived, onNotificationReceived) {
    try {
      if (!isNativeCapacitor()) return false;
      var cap = window.Capacitor;
      var push = cap && cap.Plugins && cap.Plugins.PushNotifications;
      if (!push || typeof push.requestPermissions !== 'function') return false;

      if (typeof push.addListener === 'function') {
        try {
          push.addListener('registration', function (token) {
            try {
              if (token && token.value && typeof onTokenReceived === 'function') {
                onTokenReceived(String(token.value));
              }
            } catch (e) {}
          });

          push.addListener('registrationError', function () {
            // Səssiz ötür: icazə və ya FCM qeydiyyatı xətası konsola atılmır
          });

          push.addListener('pushNotificationReceived', function (notification) {
            try {
              if (typeof onNotificationReceived === 'function') {
                onNotificationReceived(notification);
              }
            } catch (e) {}
          });

          push.addListener('pushNotificationActionPerformed', function (action) {
            try {
              var url =
                action &&
                action.notification &&
                action.notification.data &&
                action.notification.data.url;
              if (url && typeof window.location !== 'undefined') {
                window.location.hash = '';
              }
            } catch (e) {}
          });
        } catch (e) {}
      }

      Promise.resolve(push.requestPermissions())
        .then(function (perm) {
          if (perm && perm.receive === 'granted' && typeof push.register === 'function') {
            return Promise.resolve(push.register()).catch(function () {});
          }
          return null;
        })
        .catch(function () {
          // İcazə rədd edildikdə və ya web brauzerdə səssiz keç
        });

      return true;
    } catch (e) {
      return false;
    }
  }

  window.PulTokPushFcm = {
    init: initFcm,
    initFcm: initFcm,
  };
})();
