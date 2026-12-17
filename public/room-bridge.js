(function () {
  const GIFTS = [
    { name: 'Qızıl Gül', coins: 10 },
    { name: 'Saray Tacı', coins: 50 },
    { name: 'Lüks Avto', coins: 200 },
    { name: 'Qızıl Saray', coins: 500 },
  ];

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
      window.PulTokSFX.showToast(giftName + ' göndərildi!');
    }

    return data;
  }

  function closeGiftModal() {
    const old = document.getElementById('pt-gift-modal');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function openGiftModal(receiverId, roomId) {
    let selected = GIFTS[0];
    closeGiftModal();

    const overlay = document.createElement('div');
    overlay.id = 'pt-gift-modal';
    overlay.className = 'pt-game-overlay';
    overlay.innerHTML =
      '<div class="pt-game-card">' +
      '<div class="pt-game-head">' +
      '<span class="pt-game-title">Hədiyyə Göndər</span>' +
      '<button type="button" class="pt-game-close" aria-label="Bağla">×</button>' +
      '</div>' +
      '<div id="pt-gift-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px;"></div>' +
      '<div class="pt-game-sub" id="pt-gift-status" style="margin-bottom:8px;">40% alıcıya, 60% platformaya bölünür</div>' +
      '<button type="button" class="pt-game-action" id="pt-gift-send">Göndər</button>' +
      '</div>';

    document.body.appendChild(overlay);

    const grid = overlay.querySelector('#pt-gift-grid');
    const statusEl = overlay.querySelector('#pt-gift-status');
    const sendBtn = overlay.querySelector('#pt-gift-send');

    function sync() {
      sendBtn.textContent = selected.name + ' göndər (' + selected.coins + ' sikkə)';
      grid.querySelectorAll('[data-gift-idx]').forEach(function (btn) {
        const active = Number(btn.getAttribute('data-gift-idx')) === GIFTS.indexOf(selected);
        btn.classList.toggle('is-active', active);
      });
    }

    GIFTS.forEach(function (gift, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pt-game-tab';
      btn.setAttribute('data-gift-idx', String(idx));
      btn.textContent = gift.name + ' • ' + gift.coins;
      btn.addEventListener('click', function () {
        selected = gift;
        sync();
      });
      grid.appendChild(btn);
    });

    overlay.querySelector('.pt-game-close').addEventListener('click', closeGiftModal);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeGiftModal();
    });

    sendBtn.addEventListener('click', async function () {
      const targetId = receiverId || window.__PULTOK_TARGET_USER_ID__ || '';
      if (!targetId) {
        statusEl.textContent = 'Əvvəlcə otaqda alıcı istifadəçi seçilməlidir.';
        return;
      }
      try {
        await sendGift(
          targetId,
          selected.coins,
          selected.name,
          roomId || window.__PULTOK_ROOM_ID__ || null
        );
        statusEl.textContent = 'Hədiyyə uğurla göndərildi!';
      } catch (err) {
        statusEl.textContent = 'Xəta: ' + err.message;
      }
    });

    sync();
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
    openGiftModal: openGiftModal,
    closeGiftModal: closeGiftModal,
  };
})();
