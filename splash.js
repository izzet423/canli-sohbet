(function () {
  // Köhnə splash elementləri varsa dərhal sil
  const oldSelectors = [
    "#loader",
    "#preloader",
    "#splash",
    ".loader",
    ".preloader",
    ".old-splash",
    ".loading-screen"
  ];
  oldSelectors.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el) => el.remove());
  });

  // Yalnız 1 saniyəlik neon açılışı göstər
  const splash = document.getElementById("pultok-neon-splash");
  if (!splash) return;

  setTimeout(() => {
    splash.classList.add("hide");
    setTimeout(() => splash.remove(), 200);
  }, 800);
})();
