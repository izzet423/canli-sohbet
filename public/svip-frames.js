(function () {
  function getFrameClass(coinsOrDiamonds, isVip) {
    var score = Number(coinsOrDiamonds || 0);
    if (score >= 10000) return 'svip-frame-royal';
    if (isVip || score >= 2500) return 'svip-frame-gold';
    if (score >= 500) return 'svip-frame-emerald';
    return '';
  }

  function getSvipLabel(coinsOrDiamonds, isVip) {
    var score = Number(coinsOrDiamonds || 0);
    if (score >= 10000) return 'SVIP 5';
    if (score >= 5000) return 'SVIP 4';
    if (isVip || score >= 2500) return 'SVIP 3';
    if (score >= 1000) return 'SVIP 2';
    if (score >= 500) return 'SVIP 1';
    return '';
  }

  window.PulTokSvip = {
    getFrameClass: getFrameClass,
    getSvipLabel: getSvipLabel,
  };
})();
