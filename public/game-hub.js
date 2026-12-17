(function () {
  var PIPS = {
    0: '',
    1: '4',
    2: '0,8',
    3: '0,4,8',
    4: '0,2,6,8',
    5: '0,2,4,6,8',
    6: '0,2,3,5,6,8'
  };

  var PATH = '0,0|1,0|2,0|3,0|4,0|5,0|6,0|6,1|6,2|6,3|6,4|6,5|6,6|5,6|4,6|3,6|2,6|1,6|0,6|0,5|0,4|0,3|0,2|3,3'
    .split('|')
    .map(function (pair) {
      var p = pair.split(',');
      return { x: Number(p.at(0)), y: Number(p.at(1)) };
    });

  var COLORS = 'red:pt-uno-red|blue:pt-uno-blue|green:pt-uno-green|yellow:pt-uno-yellow'
    .split('|')
    .map(function (item) {
      var p = item.split(':');
      return { k: p.at(0), c: p.at(1) };
    });

  var VALS = '1,2,3,4,5,6,7,8,9,+2'.split(',');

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

  function pick(list) {
    return list.at(Math.floor(Math.random() * list.length));
  }

  function dots(n, cls) {
    var raw = PIPS[n] || '';
    var active = raw ? raw.split(',').map(Number) : [];
    var html = '';
    for (var i = 0; i < 9; i++) {
      html += active.indexOf(i) !== -1 ? '<span class="' + cls + '"></span>' : '<span></span>';
    }
    return html;
  }

  function newCard() {
    var col = pick(COLORS);
    return { k: col.k, c: col.c, v: pick(VALS) };
  }

  function resetUno() {
    unoTop = newCard();
    unoHand = [newCard(), newCard(), newCard(), newCard(), newCard()];
    unoNote = 'Eyni rəng və ya rəqəm kartına toxun';
  }

  function newTile() {
    return { a: Math.floor(Math.random() * 7), b: Math.floor(Math.random() * 7) };
  }

  function resetDom() {
    domLine = [{ a: 3, b: 5 }];
    domHand = [
      { a: 5, b: Math.floor(Math.random() * 7) },
      { a: Math.floor(Math.random() * 7), b: 3 },
      newTile(),
      newTile()
    ];
    domNote = 'Uclara (3 və ya 5) uyğun daşa toxun';
  }

  function winFx(text) {
    if (window.PulTokSFX) {
      window.PulTokSFX.playWin();
      window.PulTokSFX.showToast(text);
    }
  }

  function emit(data) {
    if (chan && typeof chan.send === 'function') {
      chan.send({
        type: 'broadcast',
        event: 'game_move',
        payload: Object.assign({ game: game }, data)
      });
    }
  }

  function ludoHtml() {
    var mp = PATH.at(Math.min(23, meStep));
    var bp = botStep >= 23 ? PATH.at(23) : PATH.at((botStep + 12) % 23);
    var html =
      '<div style="width:100%;max-width:252px;display:grid;grid-template-columns:repeat(7,1fr);gap:3px;padding:6px;border-radius:14px;background:rgba(12,6,26,.92);border:1px solid rgba(245,196,81,.45);">';
    for (var y = 0; y < 7; y++) {
      for (var x = 0; x < 7; x++) {
        var bg = 'rgba(255,255,255,.13)';
        var txt = '';
        if (x === 3 && y === 3) {
          bg = 'linear-gradient(135deg,#ffe28a,#9333ea)';
          txt = '♛';
        } else if (x >= 1 && x <= 2 && y >= 1 && y <= 2) {
          bg = 'rgba(220,38,38,.62)';
        } else if (x >= 4 && x <= 5 && y >= 1 && y <= 2) {
          bg = 'rgba(22,163,74,.62)';
        } else if (x >= 1 && x <= 2 && y >= 4 && y <= 5) {
          bg = 'rgba(37,99,235,.62)';
        } else if (x >= 4 && x <= 5 && y >= 4 && y <= 5) {
          bg = 'rgba(202,138,4,.68)';
        }
        var pawn = '';
        if (mp.x === x && mp.y === y) pawn += '<span class="pt-pawn pt-pawn-me"></span>';
        if (bp.x === x && bp.y === y) pawn += '<span class="pt-pawn pt-pawn-bot"></span>';
        html +=
          '<div style="height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:12px;color:#fff;background:' +
          bg +
          ';">' +
          (pawn || txt) +
          '</div>';
      }
    }
    return html + '</div>';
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
      box.querySelectorAll('.pt-game-tab').forEach(function (tab) {
        tab.classList.toggle('is-active', tab.getAttribute('data-game') === game);
      });

      if (game === 'ludo') {
        stage.innerHTML =
          ludoHtml() +
          '<div class="pt-die">' + dots(die, 'pt-pip') + '</div>' +
          '<div class="pt-game-sub">' + ludoNote + '</div>';
        play.textContent = 'Zər at';
        return;
      }

      if (game === 'uno') {
        stage.innerHTML =
          '<div class="pt-uno-card pt-uno-center ' + unoTop.c + '"><span class="pt-uno-oval">' + unoTop.v + '</span></div>' +
          '<div class="pt-uno-hand">' +
          unoHand
            .map(function (c, i) {
              return '<button type="button" class="pt-uno-card ' + c.c + '" data-u="' + i + '"><span class="pt-uno-oval">' + c.v + '</span></button>';
            })
            .join('') +
          '</div>' +
          '<div class="pt-game-sub">' + unoNote + '</div>';
        play.textContent = 'Dəstədən kart çək';
        stage.querySelectorAll('.pt-uno-card').forEach(function (btn) {
          var attr = btn.getAttribute('data-u');
          if (attr === null) return;
          btn.addEventListener('click', function () {
            var idx = Number(attr);
            var c = unoHand.at(idx);
            if (!c) return;
            if (c.k === unoTop.k || c.v === unoTop.v) {
              unoTop = c;
              unoHand.splice(idx, 1);
              emit({ card: c.k + '_' + c.v });
              if (!unoHand.length) {
                winFx('UNO qələbəsi!');
                resetUno();
              } else {
                unoNote = 'Əla gediş! ' + unoHand.length + ' kart qaldı.';
              }
            } else {
              unoNote = 'Eyni rəng və ya rəqəm seç.';
            }
            draw();
          });
        });
        return;
      }

      function tHtml(tile, idx) {
        return (
          '<button type="button" class="pt-dom-tile"' +
          (idx !== null ? ' data-d="' + idx + '"' : '') +
          '>' +
          '<span class="pt-dom-half">' + dots(tile.a, 'pt-dom-dot') + '</span>' +
          '<span class="pt-dom-sep"></span>' +
          '<span class="pt-dom-half">' + dots(tile.b, 'pt-dom-dot') + '</span>' +
          '</button>'
        );
      }

      stage.innerHTML =
        '<div class="pt-dom-chain">' +
        domLine.slice(-4).map(function (t) { return tHtml(t, null); }).join('') +
        '</div>' +
        '<div class="pt-dom-hand">' +
        domHand.map(function (t, i) { return tHtml(t, i); }).join('') +
        '</div>' +
        '<div class="pt-game-sub">' + domNote + '</div>';
      play.textContent = 'Bazardan daş çək';
      stage.querySelectorAll('.pt-dom-tile').forEach(function (btn) {
        var attr = btn.getAttribute('data-d');
        if (attr === null) return;
        btn.addEventListener('click', function () {
          var idx = Number(attr);
          var t = domHand.at(idx);
          var leftEnd = domLine.at(0).a;
          var rightEnd = domLine.at(-1).b;
          if (t.a === rightEnd) domLine.push(t);
          else if (t.b === rightEnd) domLine.push({ a: t.b, b: t.a });
          else if (t.b === leftEnd) domLine.unshift(t);
          else if (t.a === leftEnd) domLine.unshift({ a: t.b, b: t.a });
          else {
            domNote = 'Uclar ' + leftEnd + ' və ' + rightEnd + ' olmalıdır.';
            draw();
            return;
          }
          domHand.splice(idx, 1);
          emit({ tile: t });
          if (!domHand.length) {
            winFx('Domino qələbəsi!');
            resetDom();
          } else {
            domNote = 'Daş masaya düzüldü!';
          }
          draw();
        });
      });
    }

    box.querySelector('.pt-game-close').addEventListener('click', close);
    box.addEventListener('click', function (e) {
      if (e.target === box) close();
    });
    box.querySelectorAll('.pt-game-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        game = tab.getAttribute('data-game');
        draw();
      });
    });
    play.addEventListener('click', function () {
      if (game === 'ludo') {
        die = Math.floor(Math.random() * 6) + 1;
        meStep = Math.min(23, meStep + die);
        botStep = Math.min(23, botStep + Math.floor(Math.random() * 6) + 1);
        emit({ dice: die });
        if (meStep >= 23) {
          winFx('Ludo qələbəsi!');
          meStep = 0;
          botStep = 0;
          ludoNote = 'Qalib gəldin! Yeni tur.';
        } else if (botStep >= 23) {
          meStep = 0;
          botStep = 0;
          ludoNote = 'Rəqib çatdı! Yenidən at.';
        } else {
          ludoNote = 'Sən: ' + meStep + '/23 • Rəqib: ' + botStep + '/23';
        }
      } else if (game === 'uno') {
if (unoHand.length < 7) unoHand.push(newCard());
else resetUno();
} else {
if (domHand.length < 6) domHand.push(newTile());
else resetDom();
}
draw();
});
draw();
}
window.PulTokGames = { open: open, close: close };
})();
