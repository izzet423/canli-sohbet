(function () {
  var channels = {};

  function subscribeRoom(roomId, onEvent) {
    if (!roomId) return null;
    channels[roomId] = onEvent;
    return function unsubscribe() {
      delete channels[roomId];
    };
  }

  function emitRoomEvent(roomId, eventName, payload) {
    var handler = channels[roomId];
    if (typeof handler === 'function') {
      try {
        handler({ event: eventName, payload: payload });
      } catch (e) {}
    }
  }

  window.PulTokRoomBridge = {
    subscribeRoom: subscribeRoom,
    emitRoomEvent: emitRoomEvent,
  };
})();
