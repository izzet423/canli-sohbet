(function () {
  function getFrameClass(level) {
    const n = Number(level || 0);
    if (n >= 3) return 'svip-frame-3';
    if (n === 2) return 'svip-frame-2';
    if (n === 1) return 'svip-frame-1';
    return '';
  }

  function showEntryBanner(name, level) {
    const old = document.querySelector('.pt-entry-banner');
    if (old && old.parentNode) old.parentNode.removeChild(old);

    const n = Number(level || 0);
    const el = document.createElement('div');
    el.className = 'pt-entry-banner';

    const badge = document.createElement('span');
    badge.className = 'svip-badge';
    badge.textContent = n > 0 ? 'SVIP ' + n : 'VIP';

    const text = document.createElement('span');
    text.textContent = (name || 'Qonaq') + ' saray otağına daxil oldu';

    el.appendChild(badge);
    el.appendChild(text);
    document.body.appendChild(el);

    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  window.PulTokSVIP = {
    getFrameClass,
    showEntryBanner,
  };
})();
