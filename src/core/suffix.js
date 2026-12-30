// Türkçe isim çekim eklerini tanır ve başka bir kelimeye uyarlar. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  // A: a/e, I: ı/i/u/ü, D: d/t; parantez içindeki kaynaştırma harfi gerekirse yazılır.
  const CASES = ['', '(y)I', '(y)A', 'DA', 'DAn', '(n)In', '(y)lA', 'DAki', '(n)Inki', 'DIr', 'lI', 'sIz', 'lIk', '(y)DI', '(y)sA', 'cA'];
  // Üçüncü kişi iyelikten sonra hâl eki "n" ile bağlanır.
  const AFTER_POSSESSIVE = ['', 'nI', 'nA', 'nDA', 'nDAn', 'nIn', 'ylA', 'nDAki', 'nInki', 'DIr', 'lI', 'sIz', 'lIk', 'yDI', 'ysA', 'ncA'];
  const POSSESSIVES = ['', '(s)I', '(I)mIz', '(I)nIz', '(I)m', '(I)n'];
  const THIRD = 1;

  const lower = (text) => text.toLocaleLowerCase('tr');
  const isVowel = (char) => 'aeıioöuü'.includes(char);
  const lastVowel = (text) => [...text].reverse().find(isVowel) ?? 'e';

  const pattern = ({ plural, possessive, kase }) =>
    (plural ? 'lAr' : '') +
    POSSESSIVES[possessive] +
    (possessive === THIRD ? AFTER_POSSESSIVE : CASES)[kase];

  /** Kalıbı, `sound` gibi biten bir kelimenin ekine dönüştürür. */
  const realize = (template, sound) => {
    let word = lower(sound);
    const start = word.length;
    for (const [, buffer, plain] of template.matchAll(/\((.)\)|(.)/g)) {
      const afterVowel = isVowel(word.at(-1));
      if (buffer && (buffer === 'I') === afterVowel) continue;
      const letter = buffer ?? plain;
      const vowel = lastVowel(word);
      const back = 'aıou'.includes(vowel);
      if (letter === 'A') word += back ? 'a' : 'e';
      else if (letter === 'I') word += 'oöuü'.includes(vowel) ? (back ? 'u' : 'ü') : back ? 'ı' : 'i';
      else if (letter === 'D') word += 'fstkçşhp'.includes(word.at(-1)) ? 't' : 'd';
      else word += letter;
    }
    return word.slice(start);
  };

  const FORMS = [false, true].flatMap((plural) =>
    POSSESSIVES.flatMap((_, possessive) => CASES.map((__, kase) => ({ plural, possessive, kase })))
  );
  const loose = (template) =>
    new RegExp(
      `^${template
        .replace(/\((.)\)/g, '$1?')
        .replace(/A/g, '[ae]')
        .replace(/I/g, '[ıiuü]')
        .replace(/D/g, '[dt]')}$`
    );
  const LOOSE = FORMS.map((form) => ({ form, regex: loose(pattern(form)) }));

  /**
   * @param {string} suffix kesmeden sonraki ek
   * @param {string} sound ekin eklendiği kelimenin okunuşu
   * @returns {{plural: boolean, possessive: number, kase: number} | null}
   */
  UD.parseSuffix = (suffix, sound) => {
    const wanted = lower(suffix);
    return (
      FORMS.find((form) => realize(pattern(form), sound) === wanted) ??
      LOOSE.find(({ regex }) => regex.test(wanted))?.form ??
      null
    );
  };

  /**
   * @param {object} noun
   * @param {string} noun.text
   * @param {string} [noun.sound] okunuşu yazılışından farklıysa
   * @param {string} [noun.stem] ünlüyle başlayan ekten önceki biçim (metin > metn-)
   * @param {string} [noun.possessed] iyelik eki taşıyan tamlamanın eksiz biçimi
   * @param {boolean} [noun.foreign] ek kesmeyle ayrılır
   */
  UD.inflect = ({ text, sound = text, stem, possessed, foreign }, form) => {
    if (possessed) {
      const possessive = form.possessive || THIRD;
      return possessed + realize(pattern({ ...form, possessive }), possessed);
    }
    const suffix = realize(pattern(form), sound);
    if (!suffix) return text;
    if (foreign) return `${text}'${suffix}`;
    return (stem && isVowel(suffix[0]) ? stem : text) + suffix;
  };
})();
