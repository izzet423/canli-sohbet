(function () {
  var root = document.documentElement;
  if (!root) return;

  function applyViewportHeight() {
    try {
      var vv = window.visualViewport;
      var h = vv && vv.height ? Math.round(vv.height) : window.innerHeight;
      if (h && h > 100) {
        root.style.setProperty('--app-height', h + 'px');
      } else {
        root.style.setProperty('--app-height', '100dvh');
      }
      if (vv && typeof vv.offsetTop === 'number') {
        root.style.setProperty('--viewport-offset-top', Math.max(0, Math.round(vv.offsetTop)) + 'px');
      }
    } catch (e) {
      root.style.setProperty('--app-height', '100dvh');
    }
  }

  applyViewportHeight();
  window.addEventListener('resize', applyViewportHeight, { passive: true });
  window.addEventListener('orientationchange', function () {
    window.setTimeout(applyViewportHeight, 120);
  }, { passive: true });

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', applyViewportHeight, { passive: true });
    window.visualViewport.addEventListener('scroll', applyViewportHeight, { passive: true });
  }

  window.PulTokViewport = {
    refresh: applyViewportHeight,
    scrollContainerToBottom: function (el, force) {
      if (!el) return;
      var distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      if (force || distance <= 120) {
        el.scrollTop = el.scrollHeight;
      }
    },
  };
})();
