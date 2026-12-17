(function () {
  if (document.getElementById('pt-fast-splash')) return;

  const splash = document.createElement('div');
  splash.id = 'pt-fast-splash';
  splash.innerHTML =
    '<div class="pt-splash-mark">PT</div>' +
    '<div class="pt-splash-title">PulTok</div>';

  document.body.prepend(splash);

  function closeSplash() {
    splash.classList.add('pt-hide');
    setTimeout(function () {
      if (splash.parentNode) splash.parentNode.removeChild(splash);
    }, 300);
  }

  setTimeout(closeSplash, 900);
})();
