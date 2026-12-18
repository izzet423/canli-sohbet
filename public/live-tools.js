(function () {
  var COUNTRIES = [
    { code: 'AZ', name: 'Azərbaycan', dial: '+994', flag: '🇦🇿' },
    { code: 'TR', name: 'Türkiyə', dial: '+90', flag: '🇹🇷' },
    { code: 'RU', name: 'Rusiya', dial: '+7', flag: '🇷🇺' },
    { code: 'GE', name: 'Gürcüstan', dial: '+995', flag: '🇬🇪' },
    { code: 'DE', name: 'Almaniya', dial: '+49', flag: '🇩🇪' },
    { code: 'US', name: 'ABŞ', dial: '+1', flag: '🇺🇸' },
    { code: 'GB', name: 'Böyük Britaniya', dial: '+44', flag: '🇬🇧' },
    { code: 'UA', name: 'Ukrayna', dial: '+380', flag: '🇺🇦' },
    { code: 'FR', name: 'Fransa', dial: '+33', flag: '🇫🇷' },
    { code: 'AE', name: 'BƏƏ', dial: '+971', flag: '🇦🇪' },
    { code: 'SA', name: 'Səudiyyə Ərəbistanı', dial: '+966', flag: '🇸🇦' },
    { code: 'KZ', name: 'Qazaxıstan', dial: '+7', flag: '🇰🇿' },
  ];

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
    SA: '🇸🇦',
    KZ: '🇰🇿',
    AZƏRBAYCAN: '🇦🇿',
    TÜRKİYƏ: '🇹🇷',
    RUSİYA: '🇷🇺',
    ALMANİYA: '🇩🇪',
    GÜRCÜSTAN: '🇬🇪',
  };

  var LANGUAGES = [
    { code: 'az', label: 'AZ' },
    { code: 'tr', label: 'TR' },
    { code: 'en', label: 'EN' },
    { code: 'ru', label: 'RU' },
    { code: 'ar', label: 'AR' },
  ];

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
    try {
      if (!countryCodeOrName) return '🇦🇿';
      var key = String(countryCodeOrName).trim().toUpperCase();
      if (COUNTRY_FLAGS[key]) return COUNTRY_FLAGS[key];
      for (var i = 0; i < COUNTRIES.length; i++) {
        if (COUNTRIES[i].dial === key || COUNTRIES[i].flag === countryCodeOrName) {
          return COUNTRIES[i].flag;
        }
      }
      return '🇦🇿';
    } catch (e) {
      return '🇦🇿';
    }
  }

  function translateText(text, targetLang) {
    try {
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
    } catch (e) {
      return Promise.resolve(String(text || '').trim());
    }
  }

  window.PulTokLiveTools = {
    countries: COUNTRIES,
    languages: LANGUAGES,
    getCountryFlag: getCountryFlag,
    translateText: translateText,
    quizQuestions: QUIZ_QUESTIONS,
  };
})();
