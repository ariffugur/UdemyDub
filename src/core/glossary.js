// Terim sözlükleri, konu tahmini ve okunuş listesi. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  // `verb`: kelime eylem de olabilir; yalnızca güvenli isim kullanımında korunur.
  // `after`: kelimeyi isim yapan, bu terime özgü önceki kelimeler.
  const keep = (term, options = {}) => ({ ...options, term, noun: { text: term, foreign: true, ...options.noun } });
  const turn = (term, text, options = {}) => ({ ...options, term, noun: { text, ...options.noun } });

  // Kod, komut ve dosya adları ayrıca her konuda korunur (terms.js).
  const GENERAL = [
    keep('API', { noun: { sound: 'api' } }),
    keep('npm', { noun: { sound: 'en pi em' } }),
  ];

  const GUITAR = [
    turn('barre chord', 'bare akor'),
    turn('bar chord', 'bare akor'),
    turn('open string', 'boş tel'),
    turn('guitar string', 'gitar teli', { noun: { possessed: 'gitar tel' } }),
    turn('guitar pick', 'pena'),
    turn('fret', 'perde', { verb: true }),
    turn('string', 'tel', { verb: true, after: ['e', 'b', 'g', 'd', 'a', 'bass', 'thick', 'thin', 'high', 'low'] }),
    turn('pick', 'pena', { verb: true, after: ['with', 'thick', 'thin'] }),
    turn('chord', 'akor'),
    turn('strumming', 'ritim vuruşu', { noun: { possessed: 'ritim vuruş' } }),
    turn('fingerpicking', 'parmakla çalma'),
  ];

  const SOFTWARE = [
    keep('framework', { noun: { sound: 'freymvörk' } }),
    keep('deploy', { verb: true, noun: { sound: 'diploy' } }),
    keep('commit', { verb: true, noun: { sound: 'komit' } }),
    keep('branch', { verb: true, after: ['main', 'feature', 'master'], noun: { sound: 'brenç' } }),
    keep('async', { noun: { sound: 'eysink' } }),
    keep('callback', { noun: { sound: 'kolbek' } }),
    keep('props', { fixed: true }),
    keep('state', { verb: true, after: ['update', 'updates', 'manage', 'managing', 'local', 'global', 'component', 'react', 'of'], noun: { sound: 'steyt' } }),
    keep('Git', { exact: true, noun: { sound: 'git' } }),
    turn('function', 'fonksiyon', { verb: true, after: ['arrow', 'callback', 'async', 'main', 'helper', 'call'] }),
    turn('variable', 'değişken'),
    turn('array', 'dizi'),
    turn('loop', 'döngü', { verb: true, after: ['for', 'while', 'infinite', 'nested', 'event'] }),
    turn('string', 'metin', { noun: { stem: 'metn' } }),
  ];

  UD.GLOSSARIES = {
    general: GENERAL,
    guitar: [...GUITAR, ...GENERAL],
    software: [...SOFTWARE, ...GENERAL],
  };

  const HINTS = {
    guitar: /\b(guitars?|guitarists?|gitar|fingerstyle|ukulele)\b/i,
    software:
      /\b(programming|programlama|coding|developers?|software|yazılım|python|java|javascript|typescript|react|angular|vue|node|nodejs|django|flask|laravel|php|html|css|sql|devops|docker|kubernetes|git|github|api|apis|backend|frontend|full[- ]stack|web development|spring boot|flutter|kotlin|swift|golang|rust|algorithms?)\b/i,
  };

  /** Yalnızca tek konuya işaret eden başlıkta karar verir. */
  UD.guessTopic = (title) => {
    const text = title.replace(/-/g, ' ');
    const found = Object.keys(HINTS).filter((topic) => HINTS[topic].test(text));
    return found.length === 1 ? found[0] : 'general';
  };

  /** Kullanıcının seçimi; "auto" ise başlıktan tahmin. */
  UD.normalizeTopic = (choice, title) => (choice in UD.GLOSSARIES ? choice : UD.guessTopic(title));

  // Yalnızca sese giden metni etkiler; yazılı çeviri değişmez.
  UD.PRONUNCIATIONS = {
    'npm install': 'en pi em instol',
    API: 'ey pi ay',
    npm: 'en pi em',
    framework: 'freymvörk',
    deploy: 'diploy',
    commit: 'komit',
    branch: 'brenç',
    async: 'eysink',
    callback: 'kolbek',
    state: 'steyt',
    useState: 'yuz steyt',
  };

  const SPOKEN = new Map(Object.entries(UD.PRONUNCIATIONS).map(([term, sound]) => [term.toLowerCase(), sound]));
  const SPOKEN_REGEX = new RegExp(
    `(?<![\\p{L}\\d_.])(${Object.keys(UD.PRONUNCIATIONS)
      .sort((a, b) => b.length - a.length)
      .join('|')})(?:['’]([\\p{L}]+))?(?![\\p{L}\\d_]|\\.\\p{L})`,
    'giu'
  );

  /** Metni ses motoruna verilecek okunuşa çevirir. */
  UD.speakable = (text) =>
    text.replace(SPOKEN_REGEX, (whole, term, suffix) => {
      const sound = SPOKEN.get(term.toLowerCase());
      if (!sound) return whole;
      if (!suffix) return sound;
      const form = UD.parseSuffix(suffix, term);
      return form ? UD.inflect({ text: sound }, form) : `${sound}'${suffix}`;
    });
})();
