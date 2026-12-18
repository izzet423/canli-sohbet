function updateAppHeight() {
  const height = window.visualViewport
    ? window.visualViewport.height
    : window.innerHeight;
  document.documentElement.style.setProperty("--app-height", `${height}px`);
}

updateAppHeight();
window.addEventListener("resize", updateAppHeight);

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", updateAppHeight);
  window.visualViewport.addEventListener("scroll", updateAppHeight);
}
