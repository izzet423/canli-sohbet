(function () {
  function getSupabase() {
    return window.supabaseClient || window.supabase || null;
  }

  async function sendGift(receiverId, amount, giftName, roomId) {
    const sb = getSupabase();
    if (!sb || typeof sb.rpc !== 'function') {
      throw new Error('Supabase qoşulmayıb');
    }

    const { data, error } = await sb.rpc('send_gift_rpc', {
      p_receiver_id: String(receiverId || ''),
      p_amount: Number(amount || 0),
      p_gift_name: String(giftName || 'Hediyye'),
      p_room_id: roomId ? String(roomId) : null,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (window.PulTokSFX) {
      window.PulTokSFX.playWin();
      window.PulTokSFX.showToast('Hədiyyə göndərildi!');
    }

    return data;
  }

  document.addEventListener(
    'click',
    function (e) {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;

      const label = String(btn.textContent || '').trim().toLowerCase();
      if (label === 'pk bitir' || label.indexOf('pk bitir') !== -1) {
        if (window.PulTokPK && typeof window.PulTokPK.endPk === 'function') {
          window.PulTokPK.endPk({
            supabase: getSupabase(),
            roomId: window.__PULTOK_ROOM_ID__ || null,
            tableName: window.__PULTOK_ROOM_TABLE__ || null,
            channel: window.__PULTOK_ROOM_CHANNEL__ || null,
            onEnded: function () {
              if (window.PulTokSFX) {
                window.PulTokSFX.showToast('PK bitirildi');
              }
            },
          });
        }
      }
    },
    true
  );

  window.PulTokRoomBridge = {
    sendGift: sendGift,
  };
})();
