(function () {
  const M10_NUMBER = '+994773771896';
  const PACKAGES = [
    { id: 'pack_100', coins: 100, priceAzn: 2 },
    { id: 'pack_500', coins: 500, priceAzn: 8 },
    { id: 'pack_1500', coins: 1500, priceAzn: 20 },
  ];

  function isApkMode() {
    return Boolean(
      window.__PULTOK_IN_APP__ ||
        (window.Capacitor &&
          typeof window.Capacitor.isNativePlatform === 'function' &&
          window.Capacitor.isNativePlatform())
    );
  }

  function applyAdPolicy() {
    if (!isApkMode()) return;
    const style = document.createElement('style');
    style.id = 'pt-hide-web-ads';
    style.textContent =
      'ins.adsbygoogle, .ad-banner, [data-web-ad] { display: none !important; }';
    if (!document.getElementById('pt-hide-web-ads')) {
      document.head.appendChild(style);
    }
  }

  async function showRewardedAd(onReward) {
    const admob =
      window.Capacitor &&
      window.Capacitor.Plugins &&
      window.Capacitor.Plugins.AdMob;

    if (isApkMode() && admob && typeof admob.showRewardVideoAd === 'function') {
      const reward = await admob.showRewardVideoAd();
      if (typeof onReward === 'function') onReward(reward || { coins: 10 });
      return { ok: true, source: 'admob' };
    }

    return { ok: false, source: isApkMode() ? 'admob_not_linked' : 'web' };
  }

  function closeCoinModal() {
    const old = document.getElementById('pt-coin-modal');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function openCoinModal(options) {
    const opts = options || {};
    let selected = PACKAGES[0];
    closeCoinModal();

    const overlay = document.createElement('div');
    overlay.id = 'pt-coin-modal';
    overlay.className = 'pt-game-overlay';
    overlay.innerHTML =
      '<div class="pt-game-card">' +
      '<div class="pt-game-head">' +
      '<span class="pt-game-title">Sikkə Al (M10)</span>' +
      '<button type="button" class="pt-game-close" aria-label="Bağla">×</button>' +
      '</div>' +
      '<div class="pt-game-tabs" id="pt-coin-packs"></div>' +
      '<div class="pt-game-stage">' +
      '<div class="pt-game-value" id="pt-coin-summary"></div>' +
      '<div class="pt-game-sub">M10 nömrəsi: ' + M10_NUMBER + '</div>' +
      '</div>' +
      '<input id="pt-receipt-input" type="text" placeholder="Qəbz / əməliyyat kodu" style="width:100%;box-sizing:border-box;margin-bottom:10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(245,196,81,0.35);background:rgba(9,5,18,0.7);color:#fff;" />' +
      '<button type="button" class="pt-game-action" id="pt-coin-submit">Qəbzi göndər</button>' +
      '<div class="pt-game-sub" id="pt-coin-status" style="margin-top:8px;text-align:center;"></div>' +
      '</div>';

    document.body.appendChild(overlay);

    const packsEl = overlay.querySelector('#pt-coin-packs');
    const summaryEl = overlay.querySelector('#pt-coin-summary');
    const receiptEl = overlay.querySelector('#pt-receipt-input');
    const statusEl = overlay.querySelector('#pt-coin-status');

    function sync() {
      summaryEl.textContent = selected.coins + ' Sikkə — ' + selected.priceAzn + ' AZN';
      packsEl.querySelectorAll('.pt-game-tab').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-pack') === selected.id);
      });
    }

    PACKAGES.forEach(function (pack) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pt-game-tab';
      btn.setAttribute('data-pack', pack.id);
      btn.textContent = pack.coins + ' (' + pack.priceAzn + '₼)';
      btn.addEventListener('click', function () {
        selected = pack;
        sync();
      });
      packsEl.appendChild(btn);
    });

    overlay.querySelector('.pt-game-close').addEventListener('click', closeCoinModal);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeCoinModal();
    });

    overlay.querySelector('#pt-coin-submit').addEventListener('click', async function () {
      const code = receiptEl.value.trim();
      if (!code) {
        statusEl.textContent = 'Əvvəlcə qəbz kodunu yaz.';
        return;
      }
      if (opts.supabase && opts.userId) {
        const { error } = await opts.supabase.from('coin_orders').insert({
          user_id: opts.userId,
          package_id: selected.id,
          coins: selected.coins,
          amount_azn: selected.priceAzn,
          receipt_code: code,
          status: 'pending',
        });
        if (error) {
          statusEl.textContent = 'Xəta: ' + error.message;
          return;
        }
      }
      statusEl.textContent = 'Sifariş göndərildi, yoxlanışdadır.';
      receiptEl.value = '';
    });

    sync();
  }

  applyAdPolicy();
  window.addEventListener('DOMContentLoaded', applyAdPolicy);

  window.PulTokMoney = {
    isApkMode,
    applyAdPolicy,
    showRewardedAd,
    openCoinModal,
    closeCoinModal,
  };
})();
