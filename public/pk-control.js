(function () {
  var activeBattles = {};

  function startPk(roomId, options) {
    try {
      var opts = options || {};
      var nowMs = Number(opts.startedAtMs || Date.now());
      var durationSec = Math.max(30, Number(opts.durationSec || 180));
      var state = {
        active: true,
        mode: opts.mode === 'video' ? 'video' : 'voice',
        startedAtMs: nowMs,
        durationSec: durationSec,
        seat1Score: 0,
        seat2Score: 0,
        leftName: opts.leftName || 'Sol Komanda',
        rightName: opts.rightName || 'Sağ Komanda',
        leftAvatar: opts.leftAvatar || '',
        rightAvatar: opts.rightAvatar || '',
        rightUserId: opts.rightUserId || undefined,
      };
      if (roomId) {
        activeBattles[roomId] = state;
      }
      return state;
    } catch (e) {
      return null;
    }
  }

  function endPk(roomId, currentState, customScores) {
    try {
      var base = currentState || (roomId ? activeBattles[roomId] : null) || {};
      var s1 = Number(
        customScores && typeof customScores.s1 === 'number'
          ? customScores.s1
          : base.seat1Score || 0
      );
      var s2 = Number(
        customScores && typeof customScores.s2 === 'number'
          ? customScores.s2
          : base.seat2Score || 0
      );
      var winnerSide = s1 > s2 ? 'red' : s2 > s1 ? 'blue' : 'draw';
      var winnerName =
        winnerSide === 'red'
          ? base.leftName || 'Sol Komanda'
          : winnerSide === 'blue'
          ? base.rightName || 'Sağ Komanda'
          : 'Bərabərlik!';
      var ended = {
        active: false,
        mode: base.mode || 'voice',
        startedAtMs: base.startedAtMs || Date.now(),
        durationSec: base.durationSec || 180,
        seat1Score: s1,
        seat2Score: s2,
        leftName: base.leftName || 'Sol Komanda',
        rightName: base.rightName || 'Sağ Komanda',
        leftAvatar: base.leftAvatar || '',
        rightAvatar: base.rightAvatar || '',
        rightUserId: base.rightUserId,
        winnerSide: winnerSide,
        winnerName: winnerName,
        endedAtMs: Date.now(),
      };
      if (roomId) {
        delete activeBattles[roomId];
      }
      return ended;
    } catch (e) {
      return null;
    }
  }

  function resetPk(roomId) {
    try {
      if (roomId) {
        delete activeBattles[roomId];
      }
    } catch (e) {}
    return null;
  }

  function getRemainingSec(pkState, nowMs) {
    try {
      if (!pkState || !pkState.active) return 0;
      var refNow = typeof nowMs === 'number' ? nowMs : Date.now();
      var elapsed = Math.floor((refNow - Number(pkState.startedAtMs || refNow)) / 1000);
      return Math.max(0, Number(pkState.durationSec || 180) - elapsed);
    } catch (e) {
      return 0;
    }
  }

  function getWinnerSide(pkState) {
    try {
      if (!pkState) return 'draw';
      var s1 = Number(pkState.seat1Score || 0);
      var s2 = Number(pkState.seat2Score || 0);
      return s1 > s2 ? 'red' : s2 > s1 ? 'blue' : 'draw';
    } catch (e) {
      return 'draw';
    }
  }

  function getComboMultiplierLabel(count) {
    var n = Math.max(1, Math.floor(Number(count || 1)));
    return 'x' + n;
  }

  window.PulTokPkControl = {
    startPk: startPk,
    endPk: endPk,
    resetPk: resetPk,
    getRemainingSec: getRemainingSec,
    getWinnerSide: getWinnerSide,
    getComboMultiplierLabel: getComboMultiplierLabel,
    getBattle: function (roomId) {
      return activeBattles[roomId] || null;
    },
  };
})();
