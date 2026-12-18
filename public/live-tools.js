(function () {
  var COUNTRY_FLAGS = {
    AZ: '🇦🇿',
    TR: '🇹🇷',
    RU: '🇷🇺',
    US: '🇺🇸',
    GB: '🇬🇧',
    DE: '🇩🇪',
    FR: '🇫🇷',
    UA: '🇺🇦',
    GE: '🇬🇪',
    AE: '🇦🇪',
    AZƏRBAYCAN: '🇦🇿',
    TÜRKİYƏ: '🇹🇷',
    RUSİYA: '🇷🇺',
    ALMANİYA: '🇩🇪',
    GÜRCÜSTAN: '🇬🇪',
  };

  var QUIZ_QUESTIONS = [
    {
      id: 'q1',
      question: 'Azərbaycanın paytaxtı hansı şəhərdir?',
      options: ['Bakı', 'Gəncə', 'Şəki', 'Naxçıvan'],
      correctIndex: 0,
      rewardCoins: 10,
    },
    {
      id: 'q2',
      question: 'Dünyanın ən dərin gölü hansıdır?',
      options: ['Xəzər', 'Baykal', 'Viktoriya', 'Titicaca'],
      correctIndex: 1,
      rewardCoins: 15,
    },
    {
      id: 'q3',
      question: 'Su molekulunun kimyəvi formulu hansıdır?',
      options: ['CO2', 'O2', 'H2O', 'NaCl'],
      correctIndex: 2,
      rewardCoins: 10,
    },
    {
      id: 'q4',
      question: '1 saat neçə saniyədir?',
      options: ['1800', '2400', '3600', '6000'],
      correctIndex: 2,
      rewardCoins: 10,
    },
    {
      id: 'q5',
      question: 'Günəş sistemində ən böyük planet hansıdır?',
      options: ['Mars', 'Saturn', 'Yupiter', 'Neptun'],
      correctIndex: 2,
      rewardCoins: 15,
    },
  ];

  function getCountryFlag(countryCodeOrName) {
    if (!countryCodeOrName) return '🇦🇿';
    var key = String(countryCodeOrName).trim().toUpperCase();
    return COUNTRY_FLAGS[key] || '🌍';
  }

  function translateText(text, targetLang) {
    var clean = String(text || '').trim();
    var lang = String(targetLang || 'az').toLowerCase();
    if (!clean) return Promise.resolve('');
    var url =
      'https://api.mymemory.translated.net/get?q=' +
      encodeURIComponent(clean) +
      '&langpair=autodetect|' +
      encodeURIComponent(lang);

    return fetch(url)
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        var translated =
          data &&
          data.responseData &&
          typeof data.responseData.translatedText === 'string'
            ? data.responseData.translatedText
            : '';
        if (translated && translated.toUpperCase().indexOf('MYMEMORY WARNING') === -1) {
          return translated;
        }
        return clean;
      })
      .catch(function () {
        return clean;
      });
  }

  window.PulTokLiveTools = {
    getCountryFlag: getCountryFlag,
    translateText: translateText,
    quizQuestions: QUIZ_QUESTIONS,
  };
})();
