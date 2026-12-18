(function () {
  'use strict';

  var OVERLAY_ID = 'pultok-fcm-call-overlay';
  var listenersBound = false;
  var channelsCreated = false;
  var latestOnToken = null;
  var latestOnNotification = null;
  var ringtoneTimer = null;
  var ringtoneCtx = null;
  var autoCloseTimer = null;

  function isNativeCapacitor() {
    try {
      var cap = window.Capacitor;
      if (!cap) return false;
      if (cap.Plugins && cap.Plugins.PushNotifications) {
        if (typeof cap.isNativePlatform === 'function') {
          return Boolean(cap.isNativePlatform());
        }
        return true;
      }
      return Boolean(window.__PULTOK_IN_APP__ && cap.Plugins && cap.Plugins.PushNotifications);
    } catch (e) {
      return false;
    }
  }

  function getPushPlugin() {
    try {
      var cap = window.Capacitor;
      if (!cap || !cap.Plugins || !cap.Plugins.PushNotifications) return null;
      return cap.Plugins.PushNotifications;
    } catch (e) {
      return null;
    }
  }

  function getPlatformName() {
    try {
      var cap = window.Capacitor;
      if (cap && typeof cap.getPlatform === 'function') {
        var p = String(cap.getPlatform() || '').toLowerCase();
        if (p) return p;
      }
      var ua = (navigator && navigator.userAgent) || '';
      if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
      if (/android/i.test(ua)) return 'android';
    } catch (e) {}
    return 'android';
  }

  function sanitizeSafeTargetUrl(rawUrl) {
    try {
      if (!rawUrl || typeof rawUrl !== 'string') return '';
      var trimmed = rawUrl.trim();
      if (!trimmed) return '';
      if (trimmed.charAt(0) === '/' && trimmed.charAt(1) !== '/') {
        return trimmed;
      }
      var parsed = new URL(trimmed, window.location.origin);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (e) {}
    return '';
  }

  function sanitizeAvatarUrl(rawUrl) {
    try {
      if (!rawUrl || typeof rawUrl !== 'string') return '';
      var trimmed = rawUrl.trim();
      if (!trimmed) return '';
      var parsed = new URL(trimmed, window.location.origin);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (e) {}
    return '';
  }

  function readStoredAuthSession() {
    try {
      if (typeof window.localStorage === 'undefined') return null;
      for (var i = 0; i < window.localStorage.length; i++) {
        var key = window.localStorage.key(i);
        if (!key || key.indexOf('sb-') !== 0 || key.indexOf('-auth-token') === -1) {
          continue;
        }
        var raw = window.localStorage.getItem(key);
        if (!raw) continue;
        var parsed = JSON.parse(raw);
        var session = parsed && parsed.currentSession ? parsed.currentSession : parsed;
        if (session && session.user && session.user.id) {
          var refMatch = key.match(/^sb-([a-z0-9-]+)-auth-token$/i);
          return {
            userId: String(session.user.id),
            accessToken: session.access_token ? String(session.access_token) : '',
            projectRef: refMatch ? refMatch[1] : '',
          };
        }
      }
    } catch (e) {}
    return null;
  }

  function saveDeviceToken(token) {
    try {
      if (!token || typeof token !== 'string') return Promise.resolve(false);
      var cleanToken = token.trim();
      if (!cleanToken) return Promise.resolve(false);

      var client = window.__PULTOK_SUPABASE__ || window.supabase || null;
      var platform = getPlatformName();
      var nowIso = new Date().toISOString();

      if (client && client.auth && typeof client.auth.getSession === 'function' && typeof client.from === 'function') {
        return Promise.resolve(client.auth.getSession())
          .then(function (res) {
            try {
              var session = res && res.data && res.data.session;
              var userId = session && session.user && session.user.id ? String(session.user.id) : '';
              if (!userId) return false;
              return Promise.resolve(
                client.from('device_tokens').upsert(
                  {
                    user_id: userId,
                    token: cleanToken,
                    platform: platform,
                    updated_at: nowIso,
                  },
                  { onConflict: 'token' }
                )
              )
                .then(function (upsertRes) {
                  return Boolean(!upsertRes || !upsertRes.error);
                })
                .catch(function () {
                  return false;
                });
            } catch (e) {
              return false;
            }
          })
          .catch(function () {
            return false;
          });
      }

      // REST fallback (strictly only when user session + runtime Supabase URL/key are available)
      var auth = readStoredAuthSession();
      if (!auth || !auth.userId || !auth.accessToken) return Promise.resolve(false);

      var urlMeta = document.querySelector('meta[name="supabase-url"]');
      var keyMeta = document.querySelector('meta[name="supabase-anon-key"]');
      var baseUrl =
        (window.__PULTOK_SUPABASE_URL__ ||
          window.PULTOK_SUPABASE_URL ||
          (urlMeta && urlMeta.getAttribute('content')) ||
          (auth.projectRef ? 'https://' + auth.projectRef + '.supabase.co' : '') ||
          '')
          .trim()
          .replace(/\/+$/, '');
      var anonKey = (
        window.__PULTOK_SUPABASE_ANON_KEY__ ||
        window.PULTOK_SUPABASE_ANON_KEY ||
        (keyMeta && keyMeta.getAttribute('content')) ||
        ''
      ).trim();

      if (!baseUrl || !anonKey || typeof window.fetch !== 'function') {
        return Promise.resolve(false);
      }

      return Promise.resolve(
        window.fetch(baseUrl + '/rest/v1/device_tokens?on_conflict=token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: anonKey,
            Authorization: 'Bearer ' + auth.accessToken,
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify({
            user_id: auth.userId,
            token: cleanToken,
            platform: platform,
            updated_at: nowIso,
          }),
        })
      )
        .then(function (res) {
          return Boolean(res && res.ok);
        })
        .catch(function () {
          return false;
        });
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  function createChannels(push) {
    try {
      if (channelsCreated) return Promise.resolve(true);
      var plugin = push || getPushPlugin();
      if (!plugin || typeof plugin.createChannel !== 'function') return Promise.resolve(false);
      channelsCreated = true;

      var callsChannel = Promise.resolve(
        plugin.createChannel({
          id: 'pultok_calls',
          name: 'Gələn Zənglər',
          description: 'WhatsApp kimi səsli və görüntülü zəng bildirişləri',
          importance: 5,
          visibility: 1,
          sound: 'default',
          vibration: true,
          lights: true,
        })
      ).catch(function () {});

      var alertsChannel = Promise.resolve(
        plugin.createChannel({
          id: 'pultok_alerts',
          name: 'Bildirişlər',
          description: 'Mesaj, izləmə, hədiyyə və canlı yayım bildirişləri',
          importance: 4,
          visibility: 1,
          sound: 'default',
          vibration: true,
        })
      ).catch(function () {});

      return Promise.all([callsChannel, alertsChannel])
        .then(function () {
          return true;
        })
        .catch(function () {
          return false;
        });
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  function stopRingtone() {
    try {
      if (ringtoneTimer) {
        window.clearInterval(ringtoneTimer);
        ringtoneTimer = null;
      }
      if (autoCloseTimer) {
        window.clearTimeout(autoCloseTimer);
        autoCloseTimer = null;
      }
      if (ringtoneCtx && typeof ringtoneCtx.close === 'function') {
        var ctxToClose = ringtoneCtx;
        ringtoneCtx = null;
        Promise.resolve(ctxToClose.close()).catch(function () {});
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(0);
      }
    } catch (e) {}
  }

  function playRingBurst() {
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!ringtoneCtx) {
        ringtoneCtx = new AudioCtx();
      }
      if (ringtoneCtx.state === 'suspended' && typeof ringtoneCtx.resume === 'function') {
        Promise.resolve(ringtoneCtx.resume()).catch(function () {});
      }
      var now = ringtoneCtx.currentTime;
      var notes = [659.25, 880];
      for (var i = 0; i < notes.length; i++) {
        var osc = ringtoneCtx.createOscillator();
        var gain = ringtoneCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[i], now + i * 0.2);
        gain.gain.setValueAtTime(0.0001, now + i * 0.2);
        gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.2 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.2 + 0.34);
        osc.connect(gain);
        gain.connect(ringtoneCtx.destination);
        osc.start(now + i * 0.2);
        osc.stop(now + i * 0.2 + 0.38);
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([280, 140, 280]);
      }
    } catch (e) {}
  }

  function startRingtone() {
    try {
      stopRingtone();
      playRingBurst();
      ringtoneTimer = window.setInterval(playRingBurst, 1800);
    } catch (e) {}
  }

  function hideIncomingCallOverlay() {
    try {
      stopRingtone();
      var existing = document.getElementById(OVERLAY_ID);
      if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
    } catch (e) {}
  }

  function buildAcceptTargetUrl(data) {
    try {
      var explicitUrl = sanitizeSafeTargetUrl(data && (data.url || data.link || data.call_url || data.room_url));
      if (explicitUrl) return explicitUrl;

      var roomId = data && (data.room_id || data.roomId || data.call_room_id);
      var callId = data && (data.call_id || data.callId);
      if (roomId || callId) {
        var params = new URLSearchParams();
        if (callId) params.set('call', String(callId));
        if (roomId) params.set('room', String(roomId));
        return '/?' + params.toString();
      }
    } catch (e) {}
    return '';
  }

  function showIncomingCallOverlay(payload) {
    try {
      if (!document || !document.body) return false;
      hideIncomingCallOverlay();

      var data = (payload && payload.data) || payload || {};
      var callerName = String(
        data.caller_name ||
          data.callerName ||
          (payload && payload.title) ||
          'PulTok İstifadəçisi'
      ).slice(0, 80);
      var callerAvatar = sanitizeAvatarUrl(
        data.caller_avatar || data.callerAvatar || data.avatar || ''
      );
      var callOrRoomId = String(
        data.call_id || data.callId || data.room_id || data.roomId || ''
      ).slice(0, 64);
      var callModeLabel =
        String(data.call_type || data.callType || '').toLowerCase() === 'video'
          ? 'Görüntülü zəng gəlir...'
          : 'Səsli zəng gəlir...';
      var acceptUrl = buildAcceptTargetUrl(data);

      var overlay = document.createElement('div');
      overlay.id = OVERLAY_ID;
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Gələn zəng');
      overlay.style.cssText =
        'position:fixed;inset:0;z-index:2147483640;display:flex;align-items:center;justify-content:center;padding:24px;background:radial-gradient(circle at top,#1f2937 0%,#090d16 55%,#03050a 100%);color:#ffffff;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;';

      var card = document.createElement('div');
      card.style.cssText =
        'width:100%;max-width:340px;border-radius:28px;padding:28px 22px;background:rgba(15,23,42,0.88);border:1px solid rgba(52,211,153,0.38);box-shadow:0 24px 60px rgba(0,0,0,0.65);text-align:center;';

      var avatarWrap = document.createElement('div');
      avatarWrap.style.cssText =
        'width:96px;height:96px;margin:0 auto 16px;border-radius:9999px;padding:3px;background:linear-gradient(135deg,#34d399,#22d3ee,#a78bfa);box-shadow:0 0 28px rgba(52,211,153,0.45);display:flex;align-items:center;justify-content:center;overflow:hidden;';

      if (callerAvatar) {
        var img = document.createElement('img');
        img.src = callerAvatar;
        img.alt = callerName;
        img.referrerPolicy = 'no-referrer';
        img.style.cssText =
          'width:100%;height:100%;border-radius:9999px;object-fit:cover;display:block;background:#0f172a;';
        img.onerror = function () {
          try {
            if (img.parentNode) img.parentNode.removeChild(img);
            var fallback = document.createElement('div');
            fallback.textContent = (callerName.charAt(0) || 'P').toUpperCase();
            fallback.style.cssText =
              'width:100%;height:100%;border-radius:9999px;background:#1e293b;color:#34d399;font-size:36px;font-weight:800;display:flex;align-items:center;justify-content:center;';
            avatarWrap.appendChild(fallback);
          } catch (e) {}
        };
        avatarWrap.appendChild(img);
      } else {
        var initial = document.createElement('div');
        initial.textContent = (callerName.charAt(0) || 'P').toUpperCase();
        initial.style.cssText =
          'width:100%;height:100%;border-radius:9999px;background:#1e293b;color:#34d399;font-size:36px;font-weight:800;display:flex;align-items:center;justify-content:center;';
        avatarWrap.appendChild(initial);
      }

      var titleEl = document.createElement('div');
      titleEl.textContent = callerName;
      titleEl.style.cssText = 'font-size:20px;font-weight:800;line-height:1.25;margin-bottom:6px;word-break:break-word;';

      var subEl = document.createElement('div');
      subEl.textContent = callModeLabel;
      subEl.style.cssText = 'font-size:13px;font-weight:600;color:#6ee7b7;margin-bottom:6px;';

      card.appendChild(avatarWrap);
      card.appendChild(titleEl);
      card.appendChild(subEl);

      if (callOrRoomId) {
        var idEl = document.createElement('div');
        idEl.textContent = 'Otaq / Zəng ID: ' + callOrRoomId;
        idEl.style.cssText = 'font-size:11px;color:#94a3b8;margin-bottom:22px;word-break:break-all;';
        card.appendChild(idEl);
      } else {
        subEl.style.marginBottom = '22px';
      }

      var btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:12px;';

      var rejectBtn = document.createElement('button');
      rejectBtn.type = 'button';
      rejectBtn.textContent = 'Rədd et';
      rejectBtn.style.cssText =
        'min-height:48px;border:none;border-radius:16px;background:linear-gradient(135deg,#e11d48,#f43f5e);color:#ffffff;font-size:14px;font-weight:800;cursor:pointer;box-shadow:0 10px 24px rgba(225,29,72,0.35);';
      rejectBtn.onclick = function () {
        try {
          hideIncomingCallOverlay();
          window.dispatchEvent(
            new CustomEvent('pultok:incoming_call_reject', {
              detail: { data: data, callOrRoomId: callOrRoomId },
            })
          );
        } catch (e) {}
      };

      var acceptBtn = document.createElement('button');
      acceptBtn.type = 'button';
      acceptBtn.textContent = 'Qəbul et';
      acceptBtn.style.cssText =
        'min-height:48px;border:none;border-radius:16px;background:linear-gradient(135deg,#10b981,#34d399);color:#052e16;font-size:14px;font-weight:800;cursor:pointer;box-shadow:0 10px 24px rgba(16,185,129,0.4);';
      acceptBtn.onclick = function () {
        try {
          hideIncomingCallOverlay();
          window.dispatchEvent(
            new CustomEvent('pultok:incoming_call_accept', {
              detail: { data: data, callOrRoomId: callOrRoomId, url: acceptUrl },
            })
          );
          if (acceptUrl && typeof window.location !== 'undefined') {
            window.location.href = acceptUrl;
          }
        } catch (e) {}
      };

      btnRow.appendChild(rejectBtn);
      btnRow.appendChild(acceptBtn);
      card.appendChild(btnRow);
      overlay.appendChild(card);
      document.body.appendChild(overlay);

      startRingtone();
      autoCloseTimer = window.setTimeout(hideIncomingCallOverlay, 45000);
      return true;
    } catch (e) {
      return false;
    }
  }

  function handleIncomingNotification(notification, fromTap) {
    try {
      var data = (notification && notification.data) || {};
      var type = String(data.type || '').toLowerCase();
      if (type === 'incoming_call') {
        showIncomingCallOverlay({
          title: notification && notification.title,
          body: notification && notification.body,
          data: data,
        });
        return;
      }
      if (fromTap) {
        var targetUrl = sanitizeSafeTargetUrl(data.url || data.link);
        if (targetUrl && typeof window.location !== 'undefined') {
          window.location.href = targetUrl;
        }
      } else if (typeof latestOnNotification === 'function') {
        latestOnNotification(notification);
      }
    } catch (e) {}
  }

  function initFcm(onTokenReceived, onNotificationReceived) {
    try {
      if (typeof onTokenReceived === 'function') latestOnToken = onTokenReceived;
      if (typeof onNotificationReceived === 'function') latestOnNotification = onNotificationReceived;

      if (!isNativeCapacitor()) return false;
      var push = getPushPlugin();
      if (!push || typeof push.requestPermissions !== 'function') return false;

      if (!listenersBound && typeof push.addListener === 'function') {
        listenersBound = true;
        try {
          push.addListener('registration', function (token) {
            try {
              var val = token && token.value ? String(token.value) : '';
              if (!val) return;
              void saveDeviceToken(val);
              if (typeof latestOnToken === 'function') {
                latestOnToken(val);
              }
            } catch (e) {}
          });

          push.addListener('registrationError', function () {
            // Səssiz ötür: icazə və ya FCM qeydiyyatı xətası konsola atılmır
          });

          push.addListener('pushNotificationReceived', function (notification) {
            handleIncomingNotification(notification, false);
          });

          push.addListener('pushNotificationActionPerformed', function (action) {
            var notif = action && action.notification ? action.notification : null;
            handleIncomingNotification(notif, true);
          });
        } catch (e) {}
      }

      Promise.resolve(createChannels(push))
        .then(function () {
          return Promise.resolve(push.requestPermissions());
        })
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
    createChannels: createChannels,
    saveDeviceToken: saveDeviceToken,
    showIncomingCallOverlay: showIncomingCallOverlay,
    hideIncomingCallOverlay: hideIncomingCallOverlay,
  };
})();
