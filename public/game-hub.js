(function () {
  const unoColors = ['Qırmızı', 'Mavi', 'Yaşıl', 'Sarı'];
  const unoValues = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+2', 'Dön', 'Keç'];

  let activeGame = 'ludo';
  let ludoPos = 0;
  let activeChannel = null;

  function randomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function playMove() {
    if (activeGame === 'ludo') {
      const dice = Math.floor(Math.random() * 6) + 1;
      ludoPos = Math.min(57, ludoPos + dice);
      const done = ludoPos >= 57;
      if (done) ludoPos = 0;
      return {
        game: 'ludo',
        main: 'Zər: ' + dice,
        sub: done ? 'Finişə çatdın! Yeni tur hazırdır.' : 'Xana: ' + ludoPos + ' / 57',
      };
    }

    if (activeGame === 'uno') {
      const card = randomItem(unoColors) + ' ' + randomItem(unoValues);
      return {
        game: 'uno',
        main: card,
        sub: 'Masa üstünə yeni UNO kartı atıldı',
      };
    }

    const left = Math.floor(Math.random() * 7);
    const right = Math.floor(Math.random() * 7);
    return {
      game: 'domino',
      main: '[ ' + left + ' | ' + right + ' ]',
      sub: left === right ? 'Qoşa daş düşdü!' : 'Domino daşı oynandı',
    };
  }

  function broadcastMove(result) {
    if (activeChannel && typeof activeChannel.send === 'function') {
      activeChannel.send({
        type: 'broadcast',
        event: 'game_move',
        payload: Object.assign({ at: Date.now() }, result),
      });
    }
  }

  function close() {
    const old = document.getElementById('pt-game-hub');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function open(options) {
    const opts = options || {};
    activeGame = opts.game || 'ludo';
    activeChannel = opts.channel || null;
    close();

    const overlay = document.createElement('div');
    overlay.id = 'pt-game-hub';
    overlay.className = 'pt-game-overlay';
    overlay.innerHTML =
      '<div class="pt-game-card">' +
      '<div class="pt-game-head">' +
      '<span class="pt-game-title">Oyun Mərkəzi</span>' +
      '<button type="button" class="pt-game-close" aria-label="Bağla">×</button>' +
      '</div>' +
      '<div class="pt-game-tabs">' +
      '<button type="button" class="pt-game-tab" data-game="ludo">Ludo</button>' +
      '<button type="button" class="pt-game-tab" data-game="uno">UNO</button>' +
      '<button type="button" class="pt-game-tab" data-game="domino">Domino</button>' +
      '</div>' +
      '<div class="pt-game-stage">' +
      '<div class="pt-game-value" id="pt-game-main">Hazırdır</div>' +
      '<div class="pt-game-sub" id="pt-game-sub">Başlamaq üçün düyməyə bas</div>' +
      '</div>' +
      '<button type="button" class="pt-game-action" id="pt-game-play">Gediş et</button>' +
      '</div>';

    document.body.appendChild(overlay);

    const mainEl = overlay.querySelector('#pt-game-main');
    const subEl = overlay.querySelector('#pt-game-sub');
    const playBtn = overlay.querySelector('#pt-game-play');

    function syncTabs() {
      overlay.querySelectorAll('.pt-game-tab').forEach(function (tab) {
        tab.classList.toggle('is-active', tab.getAttribute('data-game') === activeGame);
      });
      playBtn.textContent =
        activeGame === 'ludo' ? 'Zər at' : activeGame === 'uno' ? 'Kart at' : 'Daş qoy';
    }

    overlay.querySelector('.pt-game-close').addEventListener('click', close);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close();
    });

    overlay.querySelectorAll('.pt-game-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        activeGame = tab.getAttribute('data-game');
        mainEl.textContent = 'Hazırdır';
        subEl.textContent = activeGame.toUpperCase() + ' seçildi';
        syncTabs();
      });
    });

    playBtn.addEventListener('click', function () {
      const result = playMove();
      mainEl.textContent = result.main;
      subEl.textContent = result.sub;
      broadcastMove(result);
      if (typeof opts.onMove === 'function') opts.onMove(result);
    });

    syncTabs();
  }

  window.PulTokGames = {
    open,
    close,
  };
})();
