(function () {
  const defaultQuestions = [
    {
      q: 'Azərbaycanın paytaxtı hansı şəhərdir?',
      options: ['Gəncə', 'Bakı', 'Sumqayıt', 'Şəki'],
      answer: 1,
    },
    {
      q: 'Günəş sistemində ən böyük planet hansıdır?',
      options: ['Mars', 'Venera', 'Yupiter', 'Saturn'],
      answer: 2,
    },
    {
      q: '1 saatda neçə dəqiqə var?',
      options: ['30', '45', '60', '90'],
      answer: 2,
    },
  ];

  let quizTimer = null;

  async function translateText(text, targetLang, sourceLang) {
    const clean = String(text || '').trim();
    if (!clean) return '';
    const to = targetLang || 'az';
    const from = sourceLang || 'auto';
    const url =
      'https://googleapis.com' +
      encodeURIComponent(from) +
      '&tl=' +
      encodeURIComponent(to) +
      '&dt=t&q=' +
      encodeURIComponent(clean);

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error('Tərcümə xidməti cavab vermədi');
    }
    const data = await res.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) return clean;
    return data[0]
      .map(function (part) {
        return part && part[0] ? part[0] : '';
      })
      .join('');
  }

  function closeQuiz() {
    if (quizTimer) {
      clearInterval(quizTimer);
      quizTimer = null;
    }
    const old = document.getElementById('pt-live-quiz');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function openQuiz(options) {
    const opts = options || {};
    const list =
      Array.isArray(opts.questions) && opts.questions.length > 0
        ? opts.questions
        : defaultQuestions;
    const item = list[Math.floor(Math.random() * list.length)];
    let left = Number(opts.seconds || 15);
    let answered = false;

    closeQuiz();

    const overlay = document.createElement('div');
    overlay.id = 'pt-live-quiz';
    overlay.className = 'pt-game-overlay';
    overlay.innerHTML =
      '<div class="pt-game-card">' +
      '<div class="pt-game-head">' +
      '<span class="pt-game-title">Canlı Viktorina (' + left + 's)</span>' +
      '<button type="button" class="pt-game-close" aria-label="Bağla">×</button>' +
      '</div>' +
      '<div class="pt-game-stage">' +
      '<div class="pt-game-sub" id="pt-quiz-q"></div>' +
      '</div>' +
      '<div id="pt-quiz-opts" style="display:grid;gap:8px;"></div>' +
      '</div>';

    document.body.appendChild(overlay);

    const titleEl = overlay.querySelector('.pt-game-title');
    const qEl = overlay.querySelector('#pt-quiz-q');
    const optsEl = overlay.querySelector('#pt-quiz-opts');
    qEl.textContent = item.q;

    overlay.querySelector('.pt-game-close').addEventListener('click', closeQuiz);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeQuiz();
    });

    item.options.forEach(function (label, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pt-game-tab';
      btn.textContent = label;
      btn.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        if (quizTimer) {
          clearInterval(quizTimer);
          quizTimer = null;
        }
        const ok = idx === item.answer;
        btn.classList.toggle('is-active', ok);
        qEl.textContent = ok
          ? 'Düzgün cavab! +10 xal qazandın.'
          : 'Səhv cavab. Düzgün variant: ' + item.options[item.answer];
        if (ok && typeof opts.onReward === 'function') {
          opts.onReward(10);
        }
      });
      optsEl.appendChild(btn);
    });

    quizTimer = setInterval(function () {
      left -= 1;
      titleEl.textContent = 'Canlı Viktorina (' + Math.max(0, left) + 's)';
      if (left <= 0) {
        clearInterval(quizTimer);
        quizTimer = null;
        if (!answered) {
          answered = true;
          qEl.textContent = 'Vaxt bitdi! Düzgün variant: ' + item.options[item.answer];
        }
      }
    }, 1000);
  }

  window.PulTokTools = {
    translateText,
    openQuiz,
    closeQuiz,
  };
})();
