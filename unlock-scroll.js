(function () {
  function unlockScroll() {
    // html və body kilidlərini zorla aç
    document.documentElement.style.setProperty("overflow-y", "auto", "important");
    document.documentElement.style.setProperty("height", "auto", "important");
    document.documentElement.style.setProperty("position", "static", "important");

    document.body.style.setProperty("overflow-y", "auto", "important");
    document.body.style.setProperty("height", "auto", "important");
    document.body.style.setProperty("position", "static", "important");
    document.body.style.setProperty("touch-action", "pan-y", "important");

    // Ekranı tam örtən, amma artıq boş/gizli qalan qatları tap və barmaq toxunuşunu burax
    document.querySelectorAll("div, section, aside").forEach((el) => {
      if (el.id === "pultok-neon-splash") return;
      const st = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const coversScreen =
        (st.position === "fixed" || st.position === "absolute") &&
        rect.width >= window.innerWidth * 0.9 &&
        rect.height >= window.innerHeight * 0.9;

      if (coversScreen) {
        if (st.overflowY === "hidden") {
          el.style.setProperty("overflow-y", "auto", "important");
          el.style.setProperty("-webkit-overflow-scrolling", "touch", "important");
        }
        if (st.opacity === "0" || st.visibility === "hidden") {
          el.style.setProperty("pointer-events", "none", "important");
        }
      }
    });
  }

  unlockScroll();
  setTimeout(unlockScroll, 1100);
  window.addEventListener("load", () => setTimeout(unlockScroll, 200));
})();
