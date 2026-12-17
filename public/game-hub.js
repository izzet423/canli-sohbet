(function () {
  var PIP_MAP = {
    0: [],
    1: new Array(4),
    2: new Array(0, 8),
    3: new Array(0, 4, 8),
    4: new Array(0, 2, 6, 8),
    5: new Array(0, 2, 4, 6, 8),
    6: new Array(0, 2, 3, 5, 6, 8)
  };

  function pt(x, y) {
    return { x: x, y: y };
  }

  var RING_PATH = new Array(
    pt(0, 0), pt(1, 0), pt(2, 0), pt(3, 0), pt(4, 0), pt(5, 0),
    pt(6, 0), pt(6, 1), pt(6, 2), pt(6, 3), pt(6, 4), pt(6, 5),
    pt(6, 6), pt(5, 6), pt(4, 6), pt(3, 6), pt(2, 6), pt(1, 6),
    pt(0, 6), pt(0, 5), pt(0, 4), pt(0, 3), pt(0, 2), pt(3, 3)
  );

  var UNO_COLORS = new Array(
    { key: 'red', cls: 'pt-uno-red' },
    { key: 'blue', cls: 'pt-uno-blue' },
    { key: 'green', cls: 'pt-uno-green' },
    { key: 'yellow', cls: 'pt-uno-yellow' }
  );
  var UNO_VALS = new Array('1', '2', '3', '4', '5', '6', '7', '8', '9', '+2');

  var activeGame = 'ludo';
  var activeChannel = null;

  var ludoMe = 0;
  var ludoBot = 12;
  var ludoStepsMe = 0;
  var ludoStepsBot = 0;
  var ludoDie = 6;
  var ludoMsg = 'Zər at — 4 evli taxtada taca birinci çat';

  var unoCenter = null;
  var unoHand = new Array();
  var unoMsg = 'Eyni rəng və ya rəqəm kartına toxun';

  var domChain = new Array();
  var domHand = new Array();
  var domMsg = 'Uclara uyğun domino daşına toxun';

  function rand(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function makePipsHtml(n, dotCls) {
    var active = PIP_MAP[n] || new Array();
    var out = '';
    for (var i = 0; i < 9; i++) {
      out += active.indexOf(i) !== -1 ? '<span class="' + dotCls + '"></span>' : '<span></span>';
    }
    return out;
  }

  function makeUnoCard() {
    var c = rand(UNO_COLORS);
    return { color: c.key, cls: c.cls, val: rand(UNO_VALS) };
  }

  function resetUno() {
    unoCenter = makeUnoCard();
    unoHand = new Array(
      makeUnoCard(),
      makeUnoCard(),
      makeUnoCard(),
      makeUnoCard(),
      makeUnoCard()
    );
    unoMsg = 'Eyni rəng və ya rəqəm kartına toxun';
  }

  function makeDomTile() {
    return { a: Math.floor(Math.random() * 7), b: Math.floor(Math.random() * 7) };
  }

  function resetDomino() {
    domChain = new Array({ a: 3, b: 5 });
    domHand = new Array(
      { a: 5, b: Math.floor(Math.random() * 7) },
      { a: Math.floor(Math.random() * 7), b: 3 },
      makeDomTile(),
      makeDomTile()
    );
    domMsg = 'Uclara (3 və ya 5) uyğun daşa toxun';
  }

  function notifyWin(msg) {
    if (window.PulTokSFX) {
      window.PulTokSFX.playWin();
      window.PulTokSFX.showToast(msg);
    }
  }

  function sendMove(payload) {
    if (activeChannel && typeof activeChannel.send === 'function') {
      activeChannel.send({
        type: 'broadcast',
        event: 'game_move',
        payload: Object.assign({ game: activeGame, at: Date.now() }, payload)
      });
    }
  }

  function buildLudoBoardHtml() {
    var meCoord = ludoStepsMe >= 23 ? RING_PATH[23] : RING_PATH[ludoMe % 23];
    var botCoord = ludoStepsBot >= 23 ? RING_PATH[23] : RING_PATH[ludoBot % 23];
    var html =
      '<div style="width:100%;max-width:252px;display:grid;grid-template-columns:repeat(7,1fr);gap:3px;padding:6px;border-radius:14px;background:rgba(12,6,26,0.92);border:1px solid rgba(245,196,81,0.45);">';

    for (var y = 0; y < 7; y++) {
      for (var x = 0; x < 7; x++) {
        var bg = 'rgba(255,255,255,0.13)';
        var border = '1px solid rgba(255,255,255,0.12)';
        var content = '';

        if (x === 3 && y === 3) {
          bg = 'linear-gradient(135deg,#ffe28a,#9333ea)';
          border = '1px solid #ffe28a';
          content = '♛';
        } else if (x >= 1 && x <= 2 && y >= 1 && y <= 2) {
          bg = 'rgba(220,38,38,0.62)';
        } else if (x >= 4 && x <= 5 && y >= 1 && y <= 2) {
          bg = 'rgba(22,163,74,0.62)';
        } else if (x >= 1 && x <= 2 && y >= 4 && y <= 5) {
          bg = 'rgba(37,99,235,0.62)';
        } else if (x >= 4 && x <= 5 && y >= 4 && y <= 5) {
          bg = 'rgba(202,138,4,0.68)';
        }

        var pawns = '';
        if (meCoord.x === x && meCoord.y === y) {
          pawns += '<span class="pt-pawn pt-pawn-me"></span>';
        }
        if (botCoord.x === x && botCoord.y === y) {
          pawns += '<span class="pt-pawn pt-pawn-bot"></span>';
        }

        html +=
          '<div style="height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;gap:1px;font-size:12px;color:#fff;background:' +
          bg +
          ';border:' +
          border +
          ';">' +
          (pawns || content) +
          '</div>';
      }
    }

    html += '</div>';
    return html;
  }

  function close() {
    var old = document.getElementById('pt-game-hub');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function open(options) {
    var opts = options || {};
    activeGame = opts.game || 'ludo';
    activeChannel = opts.channel || null;
    if (!unoCenter) resetUno();
    if (!domChain.length) resetDomino();
    close();

    var overlay = document.createElement('div');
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
      '<div class="pt-game-stage" id="pt-game-stage"></div>' +
      '<button type="button" class="pt-game-action" id="pt-game-play"></button>' +
      '</div>';

    document.body.appendChild(overlay);

    var stage = overlay.querySelector('#pt-game-stage');
    var playBtn = overlay.querySelector('#pt-game-play');

    function renderStage() {
      overlay.querySelectorAll('.pt-game-tab').forEach(function (tab) {
        tab.classList.toggle('is-active', tab.getAttribute('data-game') === activeGame);
      });

      if (activeGame === 'ludo') {
        stage.innerHTML =
          buildLudoBoardHtml() +
          '<div class="pt-die">' + makePipsHtml(ludoDie, 'pt-pip') + '</div>' +
          '<div class="pt-game-sub">' + ludoMsg + '</div>';
        playBtn.textContent = 'Zər at';
        return;
      }

      if (activeGame === 'uno') {
        var handHtml = unoHand
          .map(function (c, i) {
            return (
              '<button type="button" class="pt-uno-card ' + c.cls + '" data-uno-idx="' + i + '">' +
              '<span class="pt-uno-oval">' + c.val + '</span>' +
              '</button>'
            );
          })
          .join('');
        stage.innerHTML =
          '<div class="pt-uno-card pt-uno-center ' + unoCenter.cls + '">' +
          '<span class="pt-uno-oval">' + unoCenter.val + '</span>' +
          '</div>' +
          '<div class="pt-uno-hand">' + handHtml + '</div>' +
          '<div class="pt-game-sub">' + unoMsg + '</div>';
        playBtn.textContent = 'Dəstədən kart çək';

        stage.querySelectorAll('.pt-uno-card').forEach(function (btn) {
          var attr = btn.getAttribute('data-uno-idx');
          if (attr === null) return;
          btn.addEventListener('click', function () {
            var idx = Number(attr);
            var card = unoHand[idx];
            if (!card) return;
            if (card.color === unoCenter.color || card.val === unoCenter.val) {
              unoCenter = card;
              unoHand.splice(idx, 1);
              if (unoHand.length === 0) {
                unoMsg = 'UNO! Qalib gəldin — yeni əl paylandı.';
                notifyWin('UNO qələbəsi!');
                setTimeout(function () {
                  resetUno();
                  renderStage();
                }, 900);
              } else {
                unoMsg = 'Əla gediş! ' + unoHand.length + ' kartın qaldı.';
              }
              sendMove({ card: card.color + '_' + card.val });
            } else {
              unoMsg = 'Bu kart uyğun deyil — eyni rəng/rəqəm seç və ya kart çək.';
            }
            renderStage();
          });
        });
        return;
      }

      function tileHtml(tile, idx) {
        return (
          '<button type="button" class="pt-dom-tile"' +
          (idx !== null ? ' data-dom-idx="' + idx + '"' : '') +
          '>' +
          '<span class="pt-dom-half">' + makePipsHtml(tile.a, 'pt-dom-dot') + '</span>' +
          '<span class="pt-dom-sep"></span>' +
          '<span class="pt-dom-half">' + makePipsHtml(tile.b, 'pt-dom-dot') + '</span>' +
          '</button>'
        );
      }

      stage.innerHTML =
        '<div class="pt-dom-chain">' +
        domChain.slice(-4).map(function (t) { return tileHtml(t, null); }).join('') +
        '</div>' +
        '<div class="pt-dom-hand">' +
        domHand.map(function (t, i) { return tileHtml(t, i); }).join('') +
        '</div>' +
        '<div class="pt-game-sub">' + domMsg + '</div>';
      playBtn.textContent = 'Bazardan daş çək';

      stage.querySelectorAll('.pt-dom-tile').forEach(function (btn) {
        var attr = btn.getAttribute('data-dom-idx');
        if (attr === null) return;
        btn.addEventListener('click', function () {
          var idx = Number(attr);
          var tile = domHand[idx];
          if (!tile) return;
          var leftEnd = domChain[0].a;
          var rightEnd = domChain[domChain.length - 1].b;
          if (tile.a === rightEnd) {
            domChain.push(tile);
          } else if (tile.b === rightEnd) {
            domChain.push({ a: tile.b, b: tile.a });
          } else if (tile.b === leftEnd) {
            domChain.unshift(tile);
          } else if (tile.a === leftEnd) {
            domChain.unshift({ a: tile.b, b: tile.a });
} else {
domMsg = 'Uyğun gəlmədi — uclar ' + leftEnd + ' və ' + rightEnd + ' olmalıdır.';
renderStage();
return;
}
domHand.splice(idx, 1);
domMsg = domHand.length === 0 ? 'Domino! Bütün daşları qoydun!' : 'Daş masaya düzüldü!';
sendMove({ tile: tile });
if (domHand.length === 0) {
notifyWin('Domino qələbəsi!');
setTimeout(function () {
resetDomino();
renderStage();
}, 900);
}
renderStage();
});
});
}
overlay.querySelector('.pt-game-close').addEventListener('click', close);
overlay.addEventListener('click', function (e) {
if (e.target === overlay) close();
});
overlay.querySelectorAll('.pt-game-tab').forEach(function (tab) {
tab.addEventListener('click', function () {
activeGame = tab.getAttribute('data-game');
renderStage();
});
});
playBtn.addEventListener('click', function () {
if (activeGame === 'ludo') {
ludoDie = Math.floor(Math.random() * 6) + 1;
ludoStepsMe = Math.min(23, ludoStepsMe + ludoDie);
ludoMe = (ludoMe + ludoDie) % 23;
var botRoll = Math.floor(Math.random() * 6) + 1;
ludoStepsBot = Math.min(23, ludoStepsBot + botRoll);
ludoBot = (ludoBot + botRoll) % 23;
if (ludoStepsMe >= 23) {
ludoMsg = 'Qalib gəldin! Yeni yarış başladı.';
notifyWin('Ludo qələbəsi!');
ludoMe = 0;
ludoBot = 12;
ludoStepsMe = 0;
ludoStepsBot = 0;
} else if (ludoStepsBot >= 23) {
ludoMsg = 'Rəqib birinci çatdı! Yenidən başla.';
ludoMe = 0;
ludoBot = 12;
ludoStepsMe = 0;
ludoStepsBot = 0;
} else {
ludoMsg = 'Sən (sarı): ' + ludoStepsMe + '/23 • Rəqib: ' + ludoStepsBot + '/23';
}
sendMove({ dice: ludoDie });
} else if (activeGame === 'uno') {
if (unoHand.length < 7) {
unoHand.push(makeUnoCard());
unoMsg = 'Yeni kart əlavə olundu.';
} else {
resetUno();
}
} else {
if (domHand.length < 6) {
domHand.push(makeDomTile());
domMsg = 'Bazardan yeni daş götürüldü.';
} else {
resetDomino();
}
}
renderStage();
});
renderStage();
}
window.PulTokGames = {
open: open,
close: close
};
})();
