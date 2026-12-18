(function () {
  function playTurn(session, playerName, gameId) {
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
      gameId: gameId || s.gameId || 'ludo',
      turnIndex: Number(s.turnIndex || 0) + 1,
      turnPlayer: playerName,
      lastMove: moveText,
      winner: won ? playerName : null,
      round: nextRound,
    };
  }

  window.PulTokGameOnline = {
    playTurn: playTurn,
  };
})();
