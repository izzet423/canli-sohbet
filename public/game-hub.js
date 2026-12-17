(function () {
  var activeChannel = null;
  var activeRoomCode = '';
  var myPlayerId = 'p_' + Math.random().toString(36).slice(2, 8);
  var peerCount = 0;

  function getSupabase() {
    return window.supabaseClient || window.supabase || null;
  }

  function updateStatus(text) {
    var el = document.getElementById('pt-online-status');
    if (el) el.textContent = text;
  }

  function leaveRoom() {
    var sb = getSupabase();
    if (activeChannel && sb && typeof sb.removeChannel === 'function') {
      sb.removeChannel(activeChannel);
    }
    activeChannel = null;
    activeRoomCode = '';
    peerCount = 0;
  }

  function joinRoom(code) {
    var clean = String(code || '').trim() || '101';
    var sb = getSupabase();
    if (!sb || typeof sb.channel !== 'function') {
      updateStatus('Supabase qoşulmayıb — hələlik tək oyun rejimi');
      return null;
    }

    leaveRoom();
    activeRoomCode = clean;
    updateStatus('Masa #' + clean + ' qoşulur...');

    var channel = sb.channel('pultok_game_' + clean, {
      config: {
        broadcast: { self: false },
        presence: { key: myPlayerId }
      }
    });

    channel.on('presence', { event: 'sync' }, function () {
      var state = channel.presenceState ? channel.presenceState() : {};
      peerCount = Object.keys(state).length;
      updateStatus(
        peerCount >= 2
          ? 'Masa #' + clean + ' • ' + peerCount + ' oyunçu canlıdır'
          : 'Masa #' + clean + ' • Rəqib gözlənilir (kodu ona göndər)'
      );
    });

    channel.on('broadcast', { event: 'game_move' }, function (msg) {
      var payload = msg && msg.payload ? msg.payload : null;
      if (!payload || payload.sender === myPlayerId) return;
      var text = 'Rəqib gediş etdi';
      if (payload.dice) text = 'Rəqib zər atdı: ' + payload.dice;
      if (payload.card) text = 'Rəqib UNO kartı atdı: ' + payload.card;
      if (payload.tile) text = 'Rəqib Domino daşı qoydu: ' + payload.tile.a + '|' + payload.tile.b;
      updateStatus('Masa #' + clean + ' • ' + text);
      if (window.PulTokSFX) {
        window.PulTokSFX.playMove();
        window.PulTokSFX.showToast(text);
      }
    });

    channel.subscribe(function (status) {
      if (status === 'SUBSCRIBED') {
        channel.track({ player: myPlayerId, joinedAt: Date.now() });
        updateStatus('Masa #' + clean + ' hazırdır • Rəqibə #' + clean + ' kodunu de');
      }
    });

    activeChannel = channel;
    return channel;
  }

  function injectBar(card) {
    if (!card || card.querySelector('#pt-online-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'pt-online-bar';
    bar.style.cssText =
      'display:flex;gap:6px;margin-bottom:8px;align-items:center;';
    bar.innerHTML =
      '<input id="pt-online-code" type="text" value="' + (activeRoomCode || '101') + '" placeholder="Masa kodu" ' +
      'style="flex:1;min-width:0;padding:7px 10px;border-radius:10px;border:1px solid rgba(245,196,81,0.35);background:rgba(9,5,18,0.75);color:#fff;font-size:12px;" />' +
      '<button id="pt-online-join" type="button" ' +
      'style="border:0;border-radius:10px;padding:7px 12px;font-size:12px;font-weight:700;background:#f5c451;color:#1c0f00;cursor:pointer;">Canlı Qoşul</button>';

    var status = document.createElement('div');
    status.id = 'pt-online-status';
    status.style.cssText = 'font-size:11px;color:#ffe28a;margin-bottom:8px;text-align:center;';
    status.textContent = 'Başqa oyunçu ilə oynamaq üçün eyni masa kodunu yazıb qoşul';

    var stage = card.querySelector('#pt-game-stage');
    if (stage && stage.parentNode) {
      stage.parentNode.insertBefore(bar, stage);
      stage.parentNode.insertBefore(status, stage);
    }

    bar.querySelector('#pt-online-join').addEventListener('click', function () {
      var code = bar.querySelector('#pt-online-code').value;
      var ch = joinRoom(code);
      if (ch && window.PulTokGames) {
        var activeTab = card.querySelector('.pt-game-tab.is-active');
        var gameName = activeTab ? activeTab.getAttribute('data-game') : 'ludo';
        window.PulTokGames.open({ game: gameName, channel: ch });
      }
    });
  }

  var observer = new MutationObserver(function () {
    var hub = document.getElementById('pt-game-hub');
    if (hub) {
      injectBar(hub.querySelector('.pt-game-card'));
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  window.PulTokGameOnline = {
    joinRoom: joinRoom,
    leaveRoom: leaveRoom
  };
})();
