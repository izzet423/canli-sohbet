(function () {
  function generateRoomCode() {
    return Math.random().toString(36).slice(2, 8).toUpperCase();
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

  function createLudoDeckState() {
    return {
      red: [0, 0],
      green: [0, 0],
      yellow: [0, 0],
      blue: [0, 0],
      activeColor: 'red',
      lastDice: 1,
    };
  }

  function createUnoDeck() {
    var colors = ['red', 'blue', 'yellow', 'green'];
    var values = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+2', 'Skip', 'Reverse'];
    var deck = [];
    for (var c = 0; c < colors.length; c++) {
      for (var v = 0; v < values.length; v++) {
        deck.push({ id: colors[c] + '_' + values[v] + '_' + Math.random().toString(36).slice(2, 6), color: colors[c], value: values[v] });
      }
    }
    for (var w = 0; w < 4; w++) {
      deck.push({ id: 'wild_' + w + '_' + Math.random().toString(36).slice(2, 5), color: 'wild', value: w % 2 === 0 ? 'Wild' : '+4' });
    }
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }
    return deck;
  }

  function createDominoSet() {
    var set = [];
    for (var a = 0; a <= 6; a++) {
      for (var b = a; b <= 6; b++) {
        set.push({ id: a + '_' + b, left: a, right: b });
      }
    }
    for (var i = set.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = set[i];
      set[i] = set[j];
      set[j] = tmp;
    }
    return set;
  }

  window.PulTokGameOnline = {
    generateRoomCode: generateRoomCode,
    playTurn: playTurn,
    createLudoDeckState: createLudoDeckState,
    createUnoDeck: createUnoDeck,
    createDominoSet: createDominoSet,
  };
})();
