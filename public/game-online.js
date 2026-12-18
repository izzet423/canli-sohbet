(function () {
  function generateRoomCode() {
    return Math.random().toString(36).slice(2, 8).toUpperCase();
  }

  function shuffleArray(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function playTurn(session, playerName, gameId) {
    try {
      var s = session || {};
      var nextRound = Number(s.round || 1) + 1;
      var moveText = '';
      var won = false;

      if (gameId === 'ludo') {
        var dice = Math.floor(Math.random() * 6) + 1;
        moveText = playerName + ' zər atdı: 🎲 ' + dice + ' xal irəlilədi!';
        won = nextRound >= 6 && dice === 6;
      } else if (gameId === 'uno') {
        var colors = ['🔴 Qırmızı', '🔵 Mavi', '🟡 Sarı', '🟢 Yaşıl'];
        var vals = ['+2', '7', '9', 'Dönüş', 'Blok', '+4'];
        var pickColor = colors[Math.floor(Math.random() * colors.length)];
        var pickVal = vals[Math.floor(Math.random() * vals.length)];
        moveText = playerName + ' kart oynadı: ' + pickColor + ' ' + pickVal;
        won = nextRound >= 6 && pickVal === '+4';
      } else {
        var a = Math.floor(Math.random() * 7);
        var b = Math.floor(Math.random() * 7);
        moveText = playerName + ' daş qoydu: [' + a + '|' + b + ']';
        won = nextRound >= 6 && a === b;
      }

      return {
        id: s.id || 'gm_' + Date.now(),
        roomCode: s.roomCode || generateRoomCode(),
        gameId: gameId || s.gameId || 'ludo',
        turnIndex: Number(s.turnIndex || 0) + 1,
        turnPlayer: playerName,
        lastMove: moveText,
        winner: won ? playerName : null,
        round: nextRound,
      };
    } catch (e) {
      return session || {};
    }
  }

  /* ============================================================
     LUDO 15x15 Perimeter Path & Home Stretch Coordinates
     ============================================================ */
  var LUDO_PATH = [
    // Red start (row 6, col 1) -> up toward center
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
    // Up green column left side
    [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
    [0, 7], [0, 8],
    // Down green column right side (Green start index 13 = [1,8])
    [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
    // Right top arm
    [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
    [7, 14], [8, 14],
    // Left bottom arm (Blue start index 26 = [8,13])
    [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
    // Down blue column right side
    [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
    [14, 7], [14, 6],
    // Up yellow column left side (Yellow start index 39 = [13,6])
    [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
    // Left bottom red arm
    [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
    [7, 0], [6, 0],
  ];

  var LUDO_START_INDEX = {
    red: 0,
    green: 13,
    blue: 26,
    yellow: 39,
  };

  var LUDO_HOME_STRETCH = {
    red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
    green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
    blue: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
    yellow: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
  };

  var LUDO_HOME_YARDS = {
    red: [[2, 2], [2, 3], [3, 2], [3, 3]],
    green: [[2, 11], [2, 12], [3, 11], [3, 12]],
    yellow: [[11, 2], [11, 3], [12, 2], [12, 3]],
    blue: [[11, 11], [11, 12], [12, 11], [12, 12]],
  };

  // steps: 0 = home yard, 1..52 = outer loop, 53..57 = home stretch, 58 = finished crown
  function getLudoCoord(color, steps, tokenIdx) {
    try {
      var yard = LUDO_HOME_YARDS[color] || LUDO_HOME_YARDS.red;
      if (!steps || steps <= 0) {
        var slot = yard[(tokenIdx || 0) % yard.length];
        return { r: slot[0], c: slot[1], finished: false, yard: true };
      }
      if (steps >= 58) {
        return { r: 7, c: 7, finished: true, yard: false };
      }
      if (steps <= 52) {
        var startIdx = LUDO_START_INDEX[color] || 0;
        var pathIdx = (startIdx + steps - 1) % LUDO_PATH.length;
        return { r: LUDO_PATH[pathIdx][0], c: LUDO_PATH[pathIdx][1], finished: false, yard: false };
      }
      var stretch = LUDO_HOME_STRETCH[color] || LUDO_HOME_STRETCH.red;
      var sIdx = Math.min(stretch.length - 1, Math.max(0, steps - 53));
      return { r: stretch[sIdx][0], c: stretch[sIdx][1], finished: false, yard: false };
    } catch (e) {
      return { r: 7, c: 7, finished: false, yard: false };
    }
  }

  function createLudoDeckState() {
    return {
      red: [0, 0, 0, 0],
      green: [0, 0, 0, 0],
      yellow: [0, 0, 0, 0],
      blue: [0, 0, 0, 0],
      activeColor: 'red',
      lastDice: 1,
    };
  }

  /* ============================================================
     UNO Deck & Playability Rules
     ============================================================ */
  function createUnoDeck() {
    var colors = ['red', 'blue', 'yellow', 'green'];
    var values = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+2', 'Skip', 'Reverse'];
    var deck = [];
    for (var c = 0; c < colors.length; c++) {
      for (var v = 0; v < values.length; v++) {
        deck.push({
          id: colors[c] + '_' + values[v] + '_' + Math.random().toString(36).slice(2, 6),
          color: colors[c],
          value: values[v],
        });
        if (values[v] !== '0') {
          deck.push({
            id: colors[c] + '_' + values[v] + 'b_' + Math.random().toString(36).slice(2, 6),
            color: colors[c],
            value: values[v],
          });
        }
      }
    }
    for (var w = 0; w < 4; w++) {
      deck.push({ id: 'wild_' + w + '_' + Math.random().toString(36).slice(2, 5), color: 'wild', value: 'Wild' });
      deck.push({ id: 'wild4_' + w + '_' + Math.random().toString(36).slice(2, 5), color: 'wild', value: '+4' });
    }
    return shuffleArray(deck);
  }

  function canPlayUnoCard(card, topCard, activeColor) {
    try {
      if (!card) return false;
      if (card.color === 'wild') return true;
      var effectiveColor = activeColor || (topCard && topCard.color) || 'red';
      if (card.color === effectiveColor) return true;
      if (topCard && card.value === topCard.value) return true;
      return false;
    } catch (e) {
      return true;
    }
  }

  /* ============================================================
     DOMINO Double-Six Set & Matching Rules
     ============================================================ */
  function createDominoSet() {
    var set = [];
    for (var a = 0; a <= 6; a++) {
      for (var b = a; b <= 6; b++) {
        set.push({ id: a + '_' + b, left: a, right: b });
      }
    }
    return shuffleArray(set);
  }

  function canPlaceDominoTile(tile, leftEnd, rightEnd) {
    try {
      if (!tile) return { left: false, right: false };
      if (leftEnd === null || rightEnd === null || leftEnd === undefined || rightEnd === undefined) {
        return { left: true, right: true };
      }
      return {
        left: tile.left === leftEnd || tile.right === leftEnd,
        right: tile.left === rightEnd || tile.right === rightEnd,
      };
    } catch (e) {
      return { left: true, right: true };
    }
  }

  function orientDominoTile(tile, side, leftEnd, rightEnd) {
    try {
      if (!tile) return tile;
      if (side === 'left') {
        if (leftEnd === null || leftEnd === undefined) return { id: tile.id, left: tile.left, right: tile.right };
        if (tile.right === leftEnd) return { id: tile.id, left: tile.left, right: tile.right };
        return { id: tile.id, left: tile.right, right: tile.left };
      }
      if (rightEnd === null || rightEnd === undefined) return { id: tile.id, left: tile.left, right: tile.right };
      if (tile.left === rightEnd) return { id: tile.id, left: tile.left, right: tile.right };
      return { id: tile.id, left: tile.right, right: tile.left };
    } catch (e) {
      return tile;
    }
  }

  function createMatchmakingPayload(gameId, user) {
    return {
      id: (user && user.id) || 'u_' + Math.random().toString(36).slice(2, 7),
      name: (user && user.name) || 'Oyunçu',
      flag: (user && user.flag) || '🇦🇿',
      avatar: (user && user.avatar) || '',
      gameId: gameId || 'ludo',
      joinedAt: Date.now(),
    };
  }

  window.PulTokGameOnline = {
    generateRoomCode: generateRoomCode,
    shuffleArray: shuffleArray,
    playTurn: playTurn,
    LUDO_PATH: LUDO_PATH,
    LUDO_START_INDEX: LUDO_START_INDEX,
    LUDO_HOME_STRETCH: LUDO_HOME_STRETCH,
    LUDO_HOME_YARDS: LUDO_HOME_YARDS,
    getLudoCoord: getLudoCoord,
    createLudoDeckState: createLudoDeckState,
    createUnoDeck: createUnoDeck,
    canPlayUnoCard: canPlayUnoCard,
    createDominoSet: createDominoSet,
    canPlaceDominoTile: canPlaceDominoTile,
    orientDominoTile: orientDominoTile,
    createMatchmakingPayload: createMatchmakingPayload,
  };
})();
