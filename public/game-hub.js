(function () {
  var GAMES = [
    {
      id: 'ludo',
      name: 'Ludo Kral',
      emoji: '🎲',
      color: 'from-rose-500 via-amber-400 to-emerald-500',
      themeClass: 'gt-table-wood',
      accent: '#fbbf24',
      description: '3D taxta 15x15 lövhə, parlaq şüşə fiqurlar və kubik zər yarışı!',
      playersLabel: '2–4 Oyunçu',
      minPlayers: 2,
      maxPlayers: 4,
      points: 50,
    },
    {
      id: 'uno',
      name: 'UNO Party',
      emoji: '🃏',
      color: 'from-sky-500 via-violet-500 to-rose-500',
      themeClass: 'gt-table-royal',
      accent: '#a855f7',
      description: 'Qatlı kartlar, neon rəng halqası, rəng çarxı və 3D çevrilmə!',
      playersLabel: '2–4 Oyunçu',
      minPlayers: 2,
      maxPlayers: 4,
      points: 45,
    },
    {
      id: 'domino',
      name: 'Domino 101',
      emoji: '🀄',
      color: 'from-amber-400 via-emerald-400 to-teal-600',
      themeClass: 'gt-table-emerald',
      accent: '#10b981',
      description: 'Yaşıl məxmər masa, bürünc pinli 3D fil sümüyü daşlar!',
      playersLabel: '2–4 Oyunçu',
      minPlayers: 2,
      maxPlayers: 4,
      points: 40,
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

  function getGameMeta(gameId) {
    try {
      for (var i = 0; i < GAMES.length; i++) {
        if (GAMES[i].id === gameId) return GAMES[i];
      }
      return GAMES[0];
    } catch (e) {
      return GAMES[0];
    }
  }

  window.PulTokGameHub = {
    games: GAMES,
    createSession: createSession,
    getGameMeta: getGameMeta,
    tableThemes: {
      ludo: 'gt-table-wood',
      uno: 'gt-table-royal',
      domino: 'gt-table-emerald',
    },
  };
})();
