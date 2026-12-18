(function () {
  var GAMES = [
    {
      id: 'ludo',
      name: 'Ludo Kral',
      emoji: '🎲',
      description: 'Zər at, fiqurları irəlilət və rəqibləri keç!',
      playersLabel: '2–4 Oyunçu',
    },
    {
      id: 'uno',
      name: 'UNO Party',
      emoji: '🃏',
      description: 'Rəng və ya rəqəm uyğunlaşdır, kartları ilk bitir!',
      playersLabel: '2–6 Oyunçu',
    },
    {
      id: 'domino',
      name: 'Domino 101',
      emoji: '🀄',
      description: 'Daşları düzgün qoş, xal topla və qalib gəl!',
      playersLabel: '2–4 Oyunçu',
    },
  ];

  function createSession(gameId, hostName) {
    return {
      id: 'gm_' + Date.now(),
      gameId: gameId || 'ludo',
      turnIndex: 0,
      turnPlayer: hostName || 'Oyunçu 1',
      lastMove: 'Oyun başladı!',
      winner: null,
      round: 1,
    };
  }

  window.PulTokGameHub = {
    games: GAMES,
    createSession: createSession,
  };
})();
