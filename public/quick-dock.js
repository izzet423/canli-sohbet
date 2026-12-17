(function () {
  if (document.getElementById('pt-quick-dock')) return;

  const style = document.createElement('style');
  style.textContent =
    '#pt-quick-dock{position:fixed;right:12px;bottom:84px;z-index:9200;display:flex;flex-direction:column;align-items:flex-end;gap:8px;font-family:Outfit,sans-serif;}' +
    '#pt-dock-toggle{width:46px;height:46px;border-radius:9999px;border:1px solid rgba(255,226,138,.7);background:linear-gradient(135deg,#ffe28a,#f5c451 55%,#7c3aed);color:#1c0f00;font-weight:800;font-size:18px;box-shadow:0 8px 24px rgba(8,3,20,.55);cursor:pointer;}' +
    '#pt-dock-menu{display:none;flex-direction:column;gap:6px;padding:8px;border-radius:16px;background:rgba(24,12,48,.92);border:1px solid rgba(245,196,81,.4);backdrop-filter:blur(12px);}' +
    '#pt-dock-menu.is-open{display:flex;}' +
    '.pt-dock-btn{border:1px solid rgba(245,196,81,.28);background:rgba(255,255,255,.07);color:#f8fafc;border-radius:10px;padding:8px 12px;font-size:12px;font-weight:700;text-align:left;cursor:pointer;white-space:nowrap;}';
  document.head.appendChild(style);

  const dock = document.createElement('div');
  dock.id = 'pt-quick-dock';
  dock.innerHTML =
    '<div id="pt-dock-menu">' +
    '<button type="button" class="pt-dock-btn" data-act="games">Oyun Mərkəzi</button>' +
    '<button type="button" class="pt-dock-btn" data-act="quiz">Canlı Viktorina</button>' +
    '<button type="button" class="pt-dock-btn" data-act="coins">Sikkə Al (M10)</button>' +
    '<button type="button" class="pt-dock-btn" data-act="svip">SVIP Giriş Testi</button>' +
    '</div>' +
    '<button type="button" id="pt-dock-toggle" aria-label="PulTok Menyu">★</button>';

  document.body.appendChild(dock);

  const menu = dock.querySelector('#pt-dock-menu');
  const toggle = dock.querySelector('#pt-dock-toggle');

  toggle.addEventListener('click', function () {
    menu.classList.toggle('is-open');
  });

  dock.querySelectorAll('.pt-dock-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const act = btn.getAttribute('data-act');
      menu.classList.remove('is-open');
      if (act === 'games' && window.PulTokGames) {
        window.PulTokGames.open();
      } else if (act === 'quiz' && window.PulTokTools) {
        window.PulTokTools.openQuiz();
      } else if (act === 'coins' && window.PulTokMoney) {
        window.PulTokMoney.openCoinModal({
          supabase: window.supabaseClient || window.supabase || null,
          userId: window.__PULTOK_USER_ID__ || null,
        });
      } else if (act === 'svip' && window.PulTokSVIP) {
        window.PulTokSVIP.showEntryBanner('PulTok VIP', 3);
      }
    });
  });
})();
