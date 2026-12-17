(function () {
  var PIPS = { 0: [], 1:, 2:, 3:, 4:, 5:, 6: [0, 2, 3, 5, 6, 8] };
  var PATH = [
    [0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],
    [6,6],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,5],[0,4],[0,3],[0,2],[3,3]
  ];
  var COLORS = [
    { k: 'red', c: 'pt-uno-red' },
    { k: 'blue', c: 'pt-uno-blue' },
    { k: 'green', c: 'pt-uno-green' },
    { k: 'yellow', c: 'pt-uno-yellow' }
  ];
  var VALS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '+2'];

  var game = 'ludo';
  var chan = null;
  var meStep = 0;
  var botStep = 0;
  var die = 6;
  var ludoNote = 'Zər at və taca birinci çat';
  var unoTop = null;
  var unoHand = [];
  var unoNote = 'Eyni rəng və ya rəqəm kartına toxun';
  var domLine = [];
  var domHand = [];
  var domNote = 'Uclara uyğun daşa toxun';

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function dots(n, cls) {
    var list = PIPS[n] || [];
    var s = '';
    for (var i = 0; i < 9; i++) {
      s += list.indexOf(i) !== -1 ? '<span class="' + cls + '"></span>' : '<span></span>';
    }
    return s;
  }
  function newCard() { var x = pick(COLORS); return { k: x.k, c: x.c, v: pick(VALS) }; }
  function resetUno() {
    unoTop = newCard();
    unoHand = [newCard(), newCard(), newCard(), newCard(), newCard()];
    unoNote = 'Eyni rəng və ya rəqəm kartına toxun';
  }
  function newTile() { return [Math.floor(Math.random() * 7), Math.floor(Math.random() * 7)]; }
  function resetDom() {
    domLine = [[3, 5]];
    domHand = [[5, Math.floor(Math.random() * 7)], [Math.floor(Math.random() * 7), 3], newTile(), newTile()];
    domNote = 'Uclara (3 və ya 5) uyğun daşa toxun';
  }
  function winFx(t) {
    if (window.PulTokSFX) {
      window.PulTokSFX.playWin();
      window.PulTokSFX.showToast(t);
    }
  }
  function emit(data) {
    if (chan && typeof chan.send === 'function') {
      chan.send({ type: 'broadcast', event: 'game_move', payload: Object.assign({ game: game }, data) });
    }
  }
  function ludoHtml() {
    var mp = PATH[Math.min(23, meStep)];
    var bp = PATH[Math.min(23, (botStep + 12) % 23)];
    if (botStep >= 23) bp = PATH[23];
    var h = '<div style="width:100%;max-width:252px;display:grid;grid-template-columns:repeat(7,1fr);gap:3px;padding:6px;border-radius:14px;background:rgba(12,6,26,.92);border:1px solid rgba(245,196,81,.45);">';
    for (var y = 0; y < 7; y++) {
      for (var x = 0; x < 7; x++) {
        var bg = 'rgba(255,255,255,.13)';
        var txt = '';
        if (x === 3 && y === 3) { bg = 'linear-gradient(135deg,#ffe28a,#9333ea)'; txt = '♛'; }
        else if (x >= 1 && x <= 2 && y >= 1 && y <= 2) bg = 'rgba(220,38,38,.62)';
        else if (x >= 4 && x <= 5 && y >= 1 && y <= 2) bg = 'rgba(22,163,74,.62)';
        else if (x >= 1 && x <= 2 && y >= 4 && y <= 5) bg = 'rgba(37,99,235,.62)';
        else if (x >= 4 && x <= 5 && y >= 4 && y <= 5) bg = 'rgba(202,138,4,.68)';
        var p = '';
        if (mp[0] === x && mp[1] === y) p += '<span class="pt-pawn pt-pawn-me"></span>';
        if (bp[0] === x && bp[1] === y) p += '<span class="pt-pawn pt-pawn-bot"></span>';
        h += '<div style="height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:12px;color:#fff;background:' + bg + ';">' + (p || txt) + '</div>';
      }
    }
    return h + '</div>';
  }
  function close() {
    var old = document.getElementById('pt-game-hub');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }
  function open(opts) {
    opts = opts || {};
    game = opts.game || 'ludo';
    chan = opts.channel || chan;
    if (!unoTop) resetUno();
    if (!domLine.length) resetDom();
    close();

    var box = document.createElement('div');
    box.id = 'pt-game-hub';
    box.className = 'pt-game-overlay';
    box.innerHTML =
      '<div class="pt-game-card">' +
      '<div class="pt-game-head"><span class="pt-game-title">Oyun Mərkəzi</span><button type="button" class="pt-game-close">×</button></div>' +
      '<div class="pt-game-tabs">' +
      '<button type="button" class="pt-game-tab" data-game="ludo">Ludo</button>' +
      '<button type="button" class="pt-game-tab" data-game="uno">UNO</button>' +
      '<button type="button" class="pt-game-tab" data-game="domino">Domino</button>' +
      '</div>' +
      '<div class="pt-game-stage" id="pt-game-stage"></div>' +
      '<button type="button" class="pt-game-action" id="pt-game-play"></button>' +
      '</div>';
    document.body.appendChild(box);

    var stage = box.querySelector('#pt-game-stage');
    var play = box.querySelector('#pt-game-play');

    function draw() {
      box.querySelectorAll('.pt-game-tab').forEach(function (t) {
        t.classList.toggle('is-active', t.getAttribute('data-game') === game);
      });
      if (game === 'ludo') {
        stage.innerHTML = ludoHtml() + '<div class="pt-die">' + dots(die, 'pt-pip') + '</div><div class="pt-game-sub">' + ludoNote + '</div>';
        play.textContent = 'Zər at';
        return;
      }
      if (game === 'uno') {
        stage.innerHTML =
          '<div class="pt-uno-card pt-uno-center ' + unoTop.c + '"><span class="pt-uno-oval">' + unoTop.v + '</span></div>' +
          '<div class="pt-uno-hand">' + unoHand.map(function (c, i) {
            return '<button type="button" class="pt-uno-card ' + c.c + '" data-u="' + i + '"><span class="pt-uno-oval">' + c.v + '</span></button>';
          }).join('') + '</div>' +
          '<div class="pt-game-sub">' + unoNote + '</div>';
        play.textContent = 'Dəstədən kart çək';
        stage.querySelectorAll('[data-u]').forEach(function (b) {
          b.addEventListener('click', function () {
            var idx = Number(b.getAttribute('data-u'));
            var c = unoHand[idx];
            if (!c) return;
            if (c.k === unoTop.k || c.v === unoTop.v) {
              unoTop = c;
              unoHand.splice(idx, 1);
              emit({ card: c.k + '_' + c.v });
              if (!unoHand.length) { winFx('UNO qələbəsi!'); resetUno(); }
              else unoNote = 'Əla gediş! ' + unoHand.length + ' kart qaldı.';
            } else {
              unoNote = 'Eyni rəng və ya rəqəm seç.';
            }
            draw();
          });
        });
        return;
      }
      function tHtml(pair, idx) {
        return '<button type="button" class="pt-dom-tile"' + (idx !== null ? ' data-d="' + idx + '"' : '') + '>' +
          '<span class="pt-dom-half">' + dots(pair[0], 'pt-dom-dot') + '</span><span class="pt-dom-sep"></span>' +
          '<span class="pt-dom-half">' + dots(pair[1], 'pt-dom-dot') + '</span></button>';
      }
      stage.innerHTML =
        '<div class="pt-dom-chain">' + domLine.slice(-4).map(function (p) { return tHtml(p, null); }).join('') + '</div>' +
        '<div class="pt-dom-hand">' + domHand.map(function (p, i) { return tHtml(p, i); }).join('') + '</div>' +
        '<div class="pt-game-sub">' + domNote + '</div>';
      play.textContent = 'Bazardan daş çək';
      stage.querySelectorAll('[data-d]').forEach(function (b) {
        b.addEventListener('click', function () {
          var idx = Number(b.getAttribute('data-d'));
          var t = domHand[idx];
          var L = domLine[0][0];
          var R = domLine[domLine.length - 1][1];
          if (t[0] === R) domLine.push(t);
          else if (t[1] === R) domLine.push([t[1], t[0]]);
          else if (t[1] === L) domLine.unshift(t);
          else if (t[0] === L) domLine.unshift([t[1], t[0]]);
          else { domNote = 'Uclar ' + L + ' və ' + R + ' olmalıdır.'; draw(); return; }
          domHand.splice(idx, 1);
          emit({ tile: { a: t[0], b: t[1] } });
          if (!domHand.length) { winFx('Domino qələbəsi!'); resetDom(); }
          else domNote = 'Daş masaya düzüldü!';
          draw();
        });
      });
    }

    box.querySelector('.pt-game-close').addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    box.querySelectorAll('.pt-game-tab').forEach(function (t) {
      t.addEventListener('click', function () { game = t.getAttribute('data-game'); draw(); });
    });
    play.addEventListener('click', function () {
      if (game === 'ludo') {
        die = Math.floor(Math.random() * 6) + 1;
        meStep = Math.min(23, meStep + die);
        botStep = Math.min(23, botStep + Math.floor(Math.random() * 6) + 1);
        emit({ dice: die });
        if (meStep >= 23) { winFx('Ludo qələbəsi!'); meStep = 0; botStep = 0; ludoNote = 'Qalib gəldin! Yeni tur.'; }
        else if (botStep >= 23) { meStep = 0; botStep = 0; ludoNote = 'Rəqib çatdı! Yenidən at.'; }
        else ludoNote = 'Sən: ' + meStep + '/23 • Rəqib: ' + botStep + '/23';
      } else if (game === 'uno') {
        if (unoHand.length < 7) unoHand.push(newCard()); else resetUno();
      } else {
        if (domHand.length < 6) domHand.push(newTile()); else resetDom();
      }
      draw();
    });
    draw();
  }

  window.PulTokGames = { open: open, close: close };
})();
