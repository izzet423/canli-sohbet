(function () {
  function createSeats(count) {
    try {
      var total = Math.max(2, Number(count || 8));
      var list = [];
      for (var i = 0; i < total; i++) {
        list.push({
          seatNumber: i + 1,
          occupantId: null,
          occupantName: '',
          occupantAvatarUrl: '',
          countryFlag: '🇦🇿',
          coins: 0,
          isMuted: true,
          isCameraOn: false,
          isHost: i === 0,
        });
      }
      return list;
    } catch (e) {
      return [];
    }
  }

  function createVideoGroupSeats(count) {
    return createSeats(count || 6);
  }

  function sitInSeat(seats, seatNumber, user) {
    try {
      if (!Array.isArray(seats) || !user || !user.id) return seats || [];
      return seats.map(function (s) {
        if (s.occupantId === user.id) {
          return Object.assign({}, s, {
            occupantId: null,
            occupantName: '',
            occupantAvatarUrl: '',
            countryFlag: '🇦🇿',
            coins: 0,
            isMuted: true,
            isCameraOn: false,
          });
        }
        if (s.seatNumber === seatNumber && !s.occupantId) {
          return Object.assign({}, s, {
            occupantId: user.id,
            occupantName: user.fullName || 'İştirakçı',
            occupantAvatarUrl: user.avatarUrl || '',
            countryFlag: user.countryFlag || '🇦🇿',
            coins: Number(user.coins || 0),
            isMuted: false,
            isCameraOn: Boolean(user.isCameraOn),
          });
        }
        return s;
      });
    } catch (e) {
      return seats || [];
    }
  }

  function toggleSeatField(seats, userId, field) {
    try {
      if (!Array.isArray(seats) || !userId) return seats || [];
      return seats.map(function (s) {
        if (s.occupantId !== userId) return s;
        var next = Object.assign({}, s);
        next[field] = !Boolean(s[field]);
        return next;
      });
    } catch (e) {
      return seats || [];
    }
  }

  function getSeatLayout(count) {
    var total = Number(count || 9);
    if (total <= 6) return { mode: 'video_2x3', cols: 3, rows: 2 };
    if (total <= 9) return { mode: 'voice_3x3', cols: 3, rows: 3 };
    return { mode: 'voice_4x3', cols: 3, rows: 4 };
  }

  window.PulTokPalaceSeats = {
    createSeats: createSeats,
    createVideoGroupSeats: createVideoGroupSeats,
    getSeatLayout: getSeatLayout,
    sitInSeat: sitInSeat,
    toggleMic: function (seats, userId) {
      return toggleSeatField(seats, userId, 'isMuted');
    },
    toggleCamera: function (seats, userId) {
      return toggleSeatField(seats, userId, 'isCameraOn');
    },
  };
})();
