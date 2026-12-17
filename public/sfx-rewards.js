(function () {
  let audioCtx = null;

  function getCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(freq, durationMs, type, delayMs) {
    const ctx = getCtx();
    if (!ctx) return;
    const start = ctx.currentTime + (delayMs || 0) / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.08, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationMs / 1000);
  }

  function playMove() {
    playTone(420, 55, 'triangle', 0);
    playTone(620, 65, 'sine', 45);
  }

  function playWin() {
    playTone(523, 120, 'triangle', 0);
    playTone(659, 120, 'triangle', 110);
    playTone(784, 180, 'triangle', 220);
  }

  function showToast(text) {
    const old = document.getElementById('pt-sfx-toast');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    const el = document.createElement('div');
    el.id = 'pt-sfx-toast';
    el.textContent = text;
    el.style.cssText =
      'position:fixed;left:50%;bottom:146px;transform:translateX(-50%);z-index:9900;' +
      'padding:8px 14px;border-radius:9999px;font-family:Outfit,sans-serif;font-size:12px;' +
      'font-weight:700;color:#1c0f00;background:linear-gradient(90deg,#ffe28a,#f5c451);' +
      'box-shadow:0 8px 22px rgba(0,0,0,0.45);';
    document.body.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2200);
  }

  document.addEventListener('click', function (e) {
    const target = e.target && e.target.closest
      ? e.target.closest('#pt-game-play, [data-uno-idx], [data-dom-idx]')
      : null;
    if (target) {
      playMove();
    }
  });

  window.PulTokSFX = {
    playMove: playMove,
    playWin: playWin,
    showToast: showToast,
  };
})();
