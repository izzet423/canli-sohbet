(function () {
  function unlockScroll() {
    document.documentElement.style.setProperty('overflow-y', 'auto', 'important');
    document.documentElement.style.setProperty('height', 'auto', 'important');
    document.documentElement.style.setProperty('touch-action', 'pan-y', 'important');

    if (document.body) {
      document.body.style.setProperty('overflow-y', 'auto', 'important');
      document.body.style.setProperty('height', 'auto', 'important');
      document.body.style.setProperty('position', 'static', 'important');
      document.body.style.setProperty('touch-action', 'pan-y', 'important');
    }

    // Ekranı gizli örtən boş qatları barmaq toxunuşundan çıxarır
    var all = document.querySelectorAll('div, section, aside');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var st = window.getComputedStyle(el);
      if (
        st.position === 'fixed' &&
        (st.opacity === '0' || st.visibility === 'hidden' || st.backgroundColor === 'rgba(0, 0, 0, 0)') &&
        el.offsetHeight >= window.innerHeight * 0.8 &&
        el.innerText.trim() === ''
      ) {
        el.style.setProperty('pointer-events', 'none', 'important');
      }
    }
  }

  // Barmaqla sürüşdürməni bloklayan preventDefault-u zərərsizləşdirir
  window.addEventListener('touchmove', function (e) {
    e.stopImmediatePropagation();
  }, true);

  document.addEventListener('DOMContentLoaded', unlockScroll);
  window.addEventListener('load', unlockScroll);
  setTimeout(unlockScroll, 1500);
})();
