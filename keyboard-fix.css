(function () {
  const root = document.documentElement;

  function updateViewport() {
    const vv = window.visualViewport;
    if (!vv) {
      root.style.setProperty('--app-height', `${window.innerHeight}px`);
      root.style.setProperty('--kb-offset', '0px');
      return;
    }

    const visibleHeight = Math.round(vv.height);
    const keyboardGap = Math.max(0, Math.round(window.innerHeight - (vv.height + vv.offsetTop)));

    root.style.setProperty('--app-height', `${visibleHeight}px`);
    root.style.setProperty('--kb-offset', `${keyboardGap}px`);

    const messages = document.querySelector('.chat-messages');
    if (messages && keyboardGap > 80) {
      messages.scrollTop = messages.scrollHeight;
    }
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', updateViewport);
    window.visualViewport.addEventListener('scroll', updateViewport);
  }

  window.addEventListener('resize', updateViewport);
  window.addEventListener('orientationchange', () => setTimeout(updateViewport, 150));

  document.addEventListener('focusin', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      setTimeout(updateViewport, 120);
      setTimeout(updateViewport, 350);
    }
  });

  document.addEventListener('focusout', () => {
    setTimeout(updateViewport, 150);
  });

  updateViewport();
})();
