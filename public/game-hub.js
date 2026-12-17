(function () {
  var SUPABASE_URL = 'PULTOK_SUPABASE_URL';
  var SUPABASE_ANON_KEY = 'PULTOK_SUPABASE_ANON_KEY';

  var sbClient = null;
  var channel = null;
  var roomCode = '';
  var myId = 'u_' + Math.random().toString(36).slice(2, 8);
  var joinedAt = Date.now();
  var myTurn = true;
  var isOnline = false;

  function setStatus(text) {
    var el = document.getElementById('pt-online-status');
    if (el) el.textContent = text;
  }

  function loadClient() {
    if (sbClient) return Promise.resolve(sbClient);
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      return Promise.resolve(sbClient);
    }
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://jsdelivr.net';
      s.onload = function () {
        if (window.supabase && typeof window.supabase.createClient === 'function') {
          sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
          resolve(sbClient);
        } else {
          reject(new Error('SDK yuklenmedi'));
        }
      };
      s.onerror = function () {
        reject(new Error('Internet xetasi'));
      };
      document.head.appendChild(s);
    });
  }

  function syncTurnLock() {
    var playBtn = document.getElementById('pt-game-play');
    if (!playBtn || !isOnline) return;
    playBtn.disabled = !myTurn;
    playBtn.style.opacity = myTurn ? '1' : '0.45';
    if (!myTurn) {
      playBtn.textContent = 'Rəqibin növbəsi gözlənilir...';
    }
  }

  function showOpponentMove(payload) {
    var stage = document.getElementById('pt-game-stage');
    if (!stage) return;
    var note = stage.querySelector('.pt-game-sub');
    var msg = 'Rəqib gediş etdi — indi sənin növbəndir!';
    if (payload.dice) {
      msg = 'Rəqib zər atdı: ' + payload.dice + ' — indi sənin növbəndir!';
    } else if (payload.card) {
      msg = 'Rəqib UNO kartı atdı: ' + payload.card + ' — indi sənin növbəndir!';
    } else if (payload.tile) {
      msg = 'Rəqib Domino qoydu: ' + payload.tile.a + ' | ' + payload.tile.b + ' — indi sənin növbəndir!';
    }
    if (note) note.textContent = msg;
    setStatus('Masa #' + roomCode + ' • ' + msg);
  }

  async function join(code) {
    var clean = String(code || '').trim() || '101';
    if (SUPABASE_URL.indexOf('http') !== 0) {
      setStatus('Əvvəl game-online.js içində Supabase URL və açarı yaz');
      return;
    }

    setStatus('Masa #' + clean + ' qoşulur...');
    var sb;
    try {
      sb = await loadClient();
    } catch (err) {
      setStatus('Bağlantı xətası: ' + err.message);
      return;
    }

    if (channel) {
      sb.removeChannel(channel);
      channel = null;
    }

    roomCode = clean;
    joinedAt = Date.now();
    isOnline = true;

    var ch = sb.channel('pultok_live_table_' + clean, {
      config: {
        broadcast: { self: false },
        presence: { key: myId }
      }
    });

    ch.on('presence', { event: 'sync' }, function () {
      var state = ch.presenceState ? ch.presenceState() : {};
      var ids = Object.keys(state);
      if (ids.length < 2) {
        myTurn = true;
        setStatus('Masa #' + clean + ' • 1/2 oyunçu (kodu rəqibə göndər)');
      } else {
        var list = ids.map(function (id) {
          var meta = state[id] && state[id][0] ? state[id][0] : {};
          return { id: id, at: Number(meta.at || 0) };
        });
        list.sort(function (a, b) {
          return a.at - b.at || a.id.localeCompare(b.id);
        });
        myTurn = list[0].id === myId;
        setStatus(
          myTurn
            ? 'Masa #' + clean + ' • 2 oyunçu canlıdır • İlk növbə SƏNDƏDİR'
            : 'Masa #' + clean + ' • 2 oyunçu canlıdır • İlk növbə RƏQİBDƏDİR'
        );
      }
      syncTurnLock();
    });

    ch.on('broadcast', { event: 'turn_move' }, function (packet) {
      var payload = packet && packet.payload ? packet.payload : null;
      if (!payload || payload.sender === myId) return;
      myTurn = true;
      showOpponentMove(payload);
      syncTurnLock();
      if (window.PulTokSFX) {
        window.PulTokSFX.playMove();
      }
    });

    ch.subscribe(function (status) {
      if (status === 'SUBSCRIBED') {
        ch.track({ id: myId, at: joinedAt });
      }
    });

    channel = ch;
  }

  function sendTurn(payload) {
    if (!isOnline || !channel) return;
    channel.send({
      type: 'broadcast',
      event: 'turn_move',
      payload: Object.assign({ sender: myId }, payload)
    });
    myTurn = false;
    setTimeout(syncTurnLock, 40);
  }

  document.addEventListener('click', function (e) {
    if (!isOnline || !myTurn) return;
    var target = e.target && e.target.closest ? e.target.closest('#pt-game-play, [data-u], [data-d]') : null;
    if (!target) return;

    if (target.id === 'pt-game-play') {
      setTimeout(function () {
        var dieEl = document.querySelector('#pt-game-stage .pt-die');
        var pips = dieEl ? dieEl.querySelectorAll('.pt-pip').length : 0;
        sendTurn(pips ? { dice: pips } : { action: 'draw' });
      }, 30);
    } else if (target.hasAttribute('data-u')) {
      var val = target.textContent ? target.textContent.trim() : '';
      sendTurn({ card: val });
    } else if (target.hasAttribute('data-d')) {
      var halves = target.querySelectorAll('.pt-dom-half');
      var a = halves[0] ? halves[0].querySelectorAll('.pt-dom-dot').length : 0;
      var b = halves[1] ? halves[1].querySelectorAll('.pt-dom-dot').length : 0;
      sendTurn({ tile: { a: a, b: b } });
    }
  });

  function mountBar(card) {
    if (!card || card.querySelector('#pt-online-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'pt-online-bar';
    bar.style.cssText = 'display:flex;gap:6px;margin-bottom:6px;align-items:center;';
    bar.innerHTML =
      '<input id="pt-online-code" type="text" value="' + (roomCode || '101') + '" placeholder="Masa kodu" ' +
      'style="flex:1;min-width:0;padding:7px 10px;border-radius:10px;border:1px solid rgba(245,196,81,0.35);background:rgba(9,5,18,0.75);color:#fff;font-size:12px;" />' +
      '<button id="pt-online-join" type="button" ' +
      'style="border:0;border-radius:10px;padding:7px 12px;font-size:12px;font-weight:700;background:#f5c451;color:#1c0f00;cursor:pointer;">Canlı Qoşul</button>';

    var status = document.createElement('div');
    status.id = 'pt-online-status';
    status.style.cssText = 'font-size:11px;color:#ffe28a;margin-bottom:8px;text-align:center;';
    status.textContent = 'İki telefonda eyni kodu (məs. 101) yazıb Canlı Qoşul bas';

    var stage = card.querySelector('#pt-game-stage');
    if (stage && stage.parentNode) {
      stage.parentNode.insertBefore(bar, stage);
      stage.parentNode.insertBefore(status, stage);
    }

    bar.querySelector('#pt-online-join').addEventListener('click', function () {
      join(bar.querySelector('#pt-online-code').value);
    });
  }

  new MutationObserver(function () {
    var hub = document.getElementById('pt-game-hub');
    if (hub) mountBar(hub.querySelector('.pt-game-card'));
  }).observe(document.documentElement, { childList: true, subtree: true });

  window.PulTokGameOnline = { join: join };
})();
