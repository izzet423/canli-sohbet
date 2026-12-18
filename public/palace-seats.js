(function () {
  function createSeats(count) {
    var total = Math.max(2, Number(count || 8));
    var list = [];
    for (var i = 0; i < total; i++) {
      list.push({
        seatNumber: i + 1,
        occupantId: null,
        occupantName: '',
        occupantAvatarUrl: '',
        isMuted: true,
        isCameraOn: false,
        isHost: i === 0,
      });
    }
    return list;
  }

  function sitInSeat(seats, seatNumber, user) {
    if (!Array.isArray(seats) || !user || !user.id) return seats || [];
    return seats.map(function (s) {
      if (s.occupantId === user.id) {
        return Object.assign({}, s, {
          occupantId: null,
          occupantName: '',
          occupantAvatarUrl: '',
          isMuted: true,
          isCameraOn: false,
        });
      }
      if (s.seatNumber === seatNumber && !s.occupantId) {
        return Object.assign({}, s, {
          occupantId: user.id,
          occupantName: user.fullName || 'İştirakçı',
          occupantAvatarUrl: user.avatarUrl || '',
          isMuted: false,
          isCameraOn: Boolean(user.isCameraOn),
        });
      }
      return s;
    });
  }

  function toggleSeatField(seats, userId, field) {
    if (!Array.isArray(seats) || !userId) return seats || [];
    return seats.map(function (s) {
      if (s.occupantId !== userId) return s;
      var next = Object.assign({}, s);
      next[field] = !Boolean(s[field]);
      return next;
    });
  }

  window.PulTokPalaceSeats = {
    createSeats: createSeats,
    sitInSeat: sitInSeat,
    toggleMic: function (seats, userId) {
      return toggleSeatField(seats, userId, 'isMuted');
    },
    toggleCamera: function (seats, userId) {
      return toggleSeatField(seats, userId, 'isCameraOn');
    },
  };
})();
