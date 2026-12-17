(function () {
  var PIPS = { 0: '', 1: '4', 2: '0,8', 3: '0,4,8', 4: '0,2,6,8', 5: '0,2,4,6,8', 6: '0,2,3,5,6,8' };
  var COLS = ['red', 'blue', 'green', 'yellow'];
  var VALS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '+2'];
  var game = 'ludo';
  var me = 0;
  var bot = 0;
  var die = 6;
  var topCard = { c: 'red', v: '5' };
  var hand = [];
  var chain = [];
  var tiles = [];
  var note = 'Hazırdır';

  function rnd(n) { return Math.floor(Math.random() * n); }
  function dots(n, cls) {
    var list = PIPS[n] ? PIPS[n].split(',') : [];
    var out = '';
    for (var i = 0; i < 9; i++) {
      out += list.indexOf(String(i)) !== -1 ? '<span class="' + cls + '"></span>' : '<span></span>';
    }
    return out;
  }
  function mkCard() { return { c: COLS[rnd(4)], v: VALS[rnd(VALS.length)] }; }
  function mkTile() { return { a: rnd(7), b: rnd(7) }; }
  function resetAll() {
    hand = [mkCard(), mkCard(), mkCard(), mkCard(), mkCard()];
    chain = [{ a: 3, b: 5 }];
    tiles = [{ a: 5, b: rnd(7) }, { a: rnd(7), b: 3 }, mkTile(), mkTile()];
  }
  function close() {
    var old = document.getElementById('pt-game-hub');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }
  function open(opts) {
    game = (opts && opts.game) || 'ludo';
    if (!hand.length) resetAll();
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
        var cells = '';
        for (var i = 0; i < 24; i++) {
          var p = (me === i ? '<span class="pt-pawn pt-pawn-me"></span>' : '') + (bot === i ? '<span class="pt-pawn pt-pawn-bot"></span>' : '');
          cells += '<div class="pt-ludo-cell pt-ludo-c' + (i % 4) + '">' + (p || (i === 23 ? '♛' : '')) + '</div>';
        }
        stage.innerHTML = '<div class="pt-ludo-track">' + cells + '</div><div class="pt-die">' + dots(die, 'pt-pip') + '</div><div class="pt-game-sub">' + note + '</div>';
        play.textContent = 'Zər at';
      } else if (game === 'uno') {
        stage.innerHTML =
          '<div class="pt-uno-card pt-uno-center pt-uno-' + topCard.c + '"><span class="pt-uno-oval">' + topCard.v + '</span></div>' +
          '<div class="pt-uno-hand">' + hand.map(function (c, i) {
            return '<button type="button" class="pt-uno-card pt-uno-' + c.c + '" data-u="' + i + '"><span class="pt-uno-oval">' + c.v + '</span></button>';
          }).join('') + '</div><div class="pt-game-sub">' + note + '</div>';
        play.textContent = 'Kart çək';
        stage.querySelectorAll('[data-u]').forEach(function (b) {
          b.addEventListener('click', function () {
            var idx = Number(b.getAttribute('data-u'));
            var c = hand[idx];
            if (c && (c.c === topCard.c || c.v === topCard.v)) {
              topCard = c;
              hand.splice(idx, 1);
              note = hand.length ? 'Qalan kart: ' + hand.length : 'UNO! Qazandın!';
              if (!hand.length) resetAll();
            } else {
              note = 'Eyni rəng və ya rəqəm seç';
            }
            draw();
          });
        });
      } else {
        function tileBtn(t, idx) {
          return '<button type="button" class="pt-dom-tile"' + (idx !== null ? ' data-d="' + idx + '"' : '') + '>' +
            '<span class="pt-dom-half">' + dots(t.a, 'pt-dom-dot') + '</span><span class="pt-dom-sep"></span>' +
            '<span class="pt-dom-half">' + dots(t.b, 'pt-dom-dot') + '</span></button>';
        }
        stage.innerHTML =
          '<div class="pt-dom-chain">' + chain.slice(-4).map(function (t) { return tileBtn(t, null); }).join('') + '</div>' +
          '<div class="pt-dom-hand">' + tiles.map(function (t, i) { return tileBtn(t, i); }).join('') + '</div>' +
          '<div class="pt-game-sub">' + note + '</div>';
        play.textContent = 'Daş çək';
        stage.querySelectorAll('[data-d]').forEach(function (b) {
          b.addEventListener('click', function () {
            var idx = Number(b.getAttribute('data-d'));
            var t = tiles[idx];
            var L = chain[0].a;
            var R = chain[chain.length - 1].b;
            if (t.a === R) chain.push(t);
            else if (t.b === R) chain.push({ a: t.b, b: t.a });
            else if (t.b === L) chain.unshift(t);
            else if (t.a === L) chain.unshift({ a: t.b, b: t.a });
            else { note = 'Uclar ' + L + ' və ' + R + ' olmalıdır'; draw(); return; }
            tiles.splice(idx, 1);
            note = tiles.length ? 'Daş qoyuldu' : 'Domino! Qazandın!';
            if (!tiles.length) resetAll();
            draw();
          });
        });
      }
    }

    box.querySelector('.pt-game-close').addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    box.querySelectorAll('.pt-game-tab').forEach(function (t) {
      t.addEventListener('click', function () { game = t.getAttribute('data-game'); draw(); });
    });
    play.addEventListener('click', function () {
      if (game === 'ludo') {
        die = rnd(6) + 1;
        me = Math.min(23, me + die);
        bot = Math.min(23, bot + rnd(6) + 1);
        note = me >= 23 ? 'Qazandın!' : 'Sən: ' + me + '/23 • Rəqib: ' + bot + '/23';
        if (me >= 23 || bot >= 23) { me = 0; bot = 0; }
      } else if (game === 'uno') {
        if (hand.length < 7) hand.push(mkCard()); else resetAll();
      } else {
        if (tiles.length < 6) tiles.push(mkTile()); else resetAll();
      }
      draw();
    });
    draw();
  }

  window.PulTokGames = { open: open, close: close };
})();
