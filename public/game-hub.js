(function () {
  var GAMES = [
    {
      id: 'ludo',
      name: 'Ludo Kral',
      emoji: '🎲',
      color: 'from-rose-500 via-amber-400 to-emerald-500',
      description: '4 rəngli 15x15 lövhə, ulduzlu xanalar və zər yarışı!',
      playersLabel: '2–4 Oyunçu',
    },
    {
      id: 'uno',
      name: 'UNO Party',
      emoji: '🃏',
      color: 'from-sky-500 via-violet-500 to-rose-500',
      description: '+2, +4, Skip, Reverse, Wild kartlar və UNO! düyməsi!',
      playersLabel: '2–6 Oyunçu',
    },
    {
      id: 'domino',
      name: 'Domino 101',
      emoji: '🀄',
      color: 'from-amber-400 via-yellow-300 to-orange-500',
      description: 'Fil sümüyü daşları sol və sağ uca düz, qalib gəl!',
      playersLabel: '2–4 Oyunçu',
    },
  ];

  function createSession(gameId, hostName) {
    try {
      return {
        id: 'gm_' + Date.now(),
        gameId: gameId || 'ludo',
        roomCode: Math.random().toString(36).slice(2, 8).toUpperCase(),
        turnIndex: 0,
        turnPlayer: hostName || 'Oyunçu 1',
        lastMove: 'Oyun başladı!',
        winner: null,
        round: 1,
      };
    } catch (e) {
      return {
        id: 'gm_fallback',
        gameId: 'ludo',
        roomCode: 'PULTOK',
        turnIndex: 0,
        turnPlayer: hostName || 'Oyunçu 1',
        lastMove: 'Oyun başladı!',
        winner: null,
        round: 1,
      };
    }
  }

  window.PulTokGameHub = {
    games: GAMES,
    createSession: createSession,
  };
})();
