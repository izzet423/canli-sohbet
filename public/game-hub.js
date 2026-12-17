(function () {
  const PIP_MAP = {
    0: [],
    1:,
    2:,
    3:,
    4:,
    5:,
    6:,
  };

  const RING_PATH = [, [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
, [6, 2], [6, 3], [6, 4], [6, 5], [6, 6],
, [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
, [0, 4], [0, 3], [0, 2], [0, 1], [3, 3],
  ];

  const UNO_COLORS = [
    { key: 'red', cls: 'pt-uno-red' },
    { key: 'blue', cls: 'pt-uno-blue' },
    { key: 'green', cls: 'pt-uno-green' },
    { key: 'yellow', cls: 'pt-uno-yellow' },
  ];
  const UNO_VALS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '+2'];

  let activeGame = 'ludo';
  let activeChannel = null;

  let ludoMe = 0;
  let ludoBot = 12;
  let ludoStepsMe = 0;
  let ludoStepsBot = 0;
  let ludoDie = 6;
  let ludoMsg = 'Zər at — 4 evli taxtada taca birinci çat';

  let unoCenter = null;
  let unoHand = [];
  let unoMsg = 'Eyni rəng və ya rəqəm kartına toxun';

  let domChain = [];
  let domHand = [];
  let domMsg = 'Uclara uyğun domino daşına toxun';

  function rand(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function makePipsHtml(n, dotCls) {
    const active = PIP_MAP[n] || [];
    let out = '';
    for (let i = 0; i < 9; i++) {
      out += active.indexOf(i) !== -1 ? '<span class="' + dotCls + '"></span>' : '<span></span>';
    }
    return out;
  }

  function makeUnoCard() {
    const c = rand(UNO_COLORS);
    return { color: c.key, cls: c.cls, val: rand(UNO_VALS) };
  }

  function resetUno() {
    unoCenter = makeUnoCard();
    unoHand = [makeUnoCard(), makeUnoCard(), makeUnoCard(), makeUnoCard(), makeUnoCard()];
    unoMsg = 'Eyni rəng və ya rəqəm kartına toxun';
  }

  function makeDomTile() {
    return [Math.floor(Math.random() * 7), Math.floor(Math.random() * 7)];
  }

  function resetDomino() {
    domChain = [[3, 5]];
    domHand = [
      [5, Math.floor(Math.random() * 7)],
      [Math.floor(Math.random() * 7), 3],
      makeDomTile(),
      makeDomTile(),
    ];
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
        payload: Object.assign({ game: activeGame, at: Date.now() }, payload),
      });
    }
  }

  function buildLudoBoardHtml() {
    const meCoord = ludoStepsMe >= 23 ? RING_PATH[23] : RING_PATH[ludoMe % 23];
    const botCoord = ludoStepsBot >= 23 ? RING_PATH[23] : RING_PATH[ludoBot % 23];
    let html =
      '<div style="width:100%;max-width:252px;display:grid;grid-template-columns:repeat(7,1fr);gap:3px;padding:6px;border-radius:14px;background:rgba(12,6,26,0.92);border:1px solid rgba(245,196,81,0.45);">';

    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        let bg = 'rgba(255,255,255,0.08)';
        let border = '1px solid rgba(255,255,255,0.12)';
        let content = '';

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
        } else {
          bg = 'rgba(255,255,255,0.13)';
        }

        let pawns = '';
        if (meCoord[0] === x && meCoord[1] === y) {
          pawns += '<span class="pt-pawn pt-pawn-me"></span>';
        }
        if (botCoord[0] === x && botCoord[1] === y) {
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
    const old = document.getElementById('pt-game-hub');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function open(options) {
    const opts = options || {};
    activeGame = opts.game || 'ludo';
    activeChannel = opts.channel || null;
    if (!unoCenter) resetUno();
    if (!domChain.length) resetDomino();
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
      '<div class="pt-game-stage" id="pt-game-stage"></div>' +
      '<button type="button" class="pt-game-action" id="pt-game-play"></button>' +
      '</div>';

    document.body.appendChild(overlay);

    const stage = overlay.querySelector('#pt-game-stage');
    const playBtn = overlay.querySelector('#pt-game-play');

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
        const handHtml = unoHand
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

        stage.querySelectorAll('[data-uno-idx]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const idx = Number(btn.getAttribute('data-uno-idx'));
            const card = unoHand[idx];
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

      function tileHtml(pair, idx) {
        return (
          '<button type="button" class="pt-dom-tile"' +
          (idx != null ? ' data-dom-idx="' + idx + '"' : '') +
          '>' +
          '<span class="pt-dom-half">' + makePipsHtml(pair[0], 'pt-dom-dot') + '</span>' +
          '<span class="pt-dom-sep"></span>' +
          '<span class="pt-dom-half">' + makePipsHtml(pair[1], 'pt-dom-dot') + '</span>' +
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

      stage.querySelectorAll('[data-dom-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const idx = Number(btn.getAttribute('data-dom-idx'));
          const tile = domHand[idx];
          if (!tile) return;
          const leftEnd = domChain[0][0];
          const rightEnd = domChain[domChain.length - 1][1];
          if (tile[0] === rightEnd) {
            domChain.push(tile);
          } else if (tile[1] === rightEnd) {
            domChain.push([tile[1], tile[0]]);
          } else if (tile[1] === leftEnd) {
            domChain.unshift(tile);
          } else if (tile[0] === leftEnd) {
            domChain.unshift([tile[1], tile[0]]);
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
const botRoll = Math.floor(Math.random() * 6) + 1;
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
close: close,
};
})();
<FollowUp>
  </FollowUp>
