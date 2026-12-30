// Çeviriden önce terimleri işarete çevirir, sonra denetleyip geri koyar. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  // Okunuşu ünlüyle biten sayılar seçildi: "X2'yi" (belirtme) ile "X2'si" (iyelik) ayırt edilir.
  const MARKS = [
    [2, 'iki'], [6, 'altı'], [7, 'yedi'], [12, 'iki'], [16, 'altı'],
    [17, 'yedi'], [20, 'yirmi'], [22, 'iki'], [26, 'altı'], [27, 'yedi'],
  ].map(([id, sound]) => ({ id: String(id), sound }));

  const EXTENSIONS =
    'jsx?|tsx?|json|html?|css|scss|py|java|md|txt|ya?ml|xml|sh|sql|env|php|cs|cpp|rb|go|rs|vue|svelte|toml|png|jpe?g|svg|csv|pdf';
  // Komut: araç + bilinen alt komut + varsa betik adı ve seçenekler.
  const COMMANDS = [
    '(?:npm|npx|yarn|pnpm) (?:run [\\w:-]+|install|start|test|init|build|update|publish|create)(?: --?[\\w-]+)*',
    'git (?:add|commit|push|pull|clone|checkout|merge|status|init|log|stash|rebase|branch|fetch)(?: --?[\\w-]+)*',
    'pip3? install(?: [\\w-]+)?',
    'docker (?:run|build|compose|pull|push)(?: --?[\\w-]+)*',
  ];
  const CODE = [
    ...COMMANDS,
    '`[^`]+`',
    'https?:\\/\\/[^\\s,]+[^\\s,.?!]',
    'localhost(?::\\d+)?',
    `[\\w-]*\\.?[\\w-]+\\.(?:${EXTENSIONS})`,
    '\\w+\\(\\)',
    '[A-Za-z]\\w*_\\w+',
    '[a-z]+[A-Z]\\w*',
    '[A-Z][a-z]+[A-Z]\\w*',
  ];
  // Büyük/küçük harf yalnızca kod biçimlerinde ayırt edicidir.
  const CODE_REGEX = new RegExp(`(?<![\\w.])(?:${CODE.join('|')})(?![\\w])`, 'g');

  const COMMAND_REGEX = new RegExp(`^(?:${COMMANDS.join('|')})$`);
  // Çıplak komutta model "type" fiilini isim sanıyor ("npm install tipi").
  const TYPING = /\b(?:typ(?:e|es|ed|ing)|enter|write|run|execute)(?: in)? $/i;

  // Uzantının okunuşu eki belirler: index.js'i, data.json'u.
  const CODE_SOUNDS = { js: 'es', jsx: 'eks', ts: 'es', tsx: 'eks', css: 'es', json: 'son', html: 'el', py: 'pay', md: 'de', install: 'ol' };

  const words = (list) => new Set(list.split(' '));
  const DETERMINERS = words(
    'the a an this that these those my your our his her its their each every another any some no which one two three four five six first second third fourth fifth sixth last next previous new same other single main current entire whole'
  );
  const COUNTS = words('two three four five six seven eight nine ten twelve many several few both 2 3 4 5 6 7 8 9 10 12');
  // Terimden sonra nesne veya ilgeç geliyorsa kelime büyük olasılıkla eylemdir.
  const OBJECTS = words('a an the my your our his her their this that these those it them any some one up out together over through');

  const neighbor = (text) => text.toLowerCase().match(/[\w']+/g) ?? [];
  const isSafeNoun = (entry, before, after) => {
    if (!entry.verb) return true;
    // Cümle veya yan cümle sınırının ötesine bakılmaz.
    const previous = neighbor(before.split(/[,.;:?!]/).at(-1)).at(-1);
    const next = /^\s/.test(after) ? neighbor(after.split(/[,.;:?!]/)[0])[0] : undefined;
    if (OBJECTS.has(next)) return false;
    return DETERMINERS.has(previous) || Boolean(entry.after?.includes(previous));
  };

  const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const findCode = (text) =>
    [...text.matchAll(CODE_REGEX)].map((match) => {
      const source = match[0];
      const name = source.replaceAll('`', '');
      const tail = name.toLowerCase().match(/[a-z]+(?=[^a-z]*$)/)?.[0] ?? name;
      return {
        start: match.index,
        source,
        noun: { text: name, foreign: true, sound: CODE_SOUNDS[tail] ?? tail },
        plural: false,
      };
    });

  const findTerms = (text, topic) =>
    UD.GLOSSARIES[topic].flatMap((entry) => {
      const regex = new RegExp(`(?<![\\w-])${escape(entry.term)}(s?)(?![\\w-])`, entry.exact ? 'g' : 'gi');
      return [...text.matchAll(regex)]
        .filter((match) => isSafeNoun(entry, text.slice(0, match.index), text.slice(match.index + match[0].length)))
        .map((match) => ({
          start: match.index,
          source: match[0],
          noun: entry.noun,
          plural:
            !entry.fixed && match[1] === 's' && !COUNTS.has(neighbor(text.slice(0, match.index)).at(-1)),
        }));
    });

  /**
   * @returns {{text: string, items: object[]}} terim yoksa `items` boştur
   */
  UD.protectTerms = (text, topic) => {
    if (/\bx\s?\d/i.test(text)) return { text, items: [] };
    // Uzun eşleşme önce gelir; üst üste binenler elenir.
    const taken = [];
    for (const item of [...findCode(text), ...findTerms(text, topic)].sort((a, b) => b.source.length - a.source.length)) {
      const end = item.start + item.source.length;
      if (taken.every((other) => end <= other.start || item.start >= other.start + other.source.length)) taken.push(item);
    }
    const items = taken
      .sort((a, b) => a.start - b.start)
      .slice(0, MARKS.length)
      .map((item, index) => ({ ...item, mark: MARKS[index] }));

    let result = '';
    let position = 0;
    for (const item of items) {
      const mark = `X${item.mark.id}`;
      const end = item.start + item.source.length;
      const bare =
        COMMAND_REGEX.test(item.source) &&
        TYPING.test(text.slice(0, item.start)) &&
        !/^ commands?\b/i.test(text.slice(end));
      result += text.slice(position, item.start) + (bare ? `the ${mark} command` : mark);
      position = end;
    }
    return { text: result + text.slice(position), items };
  };

  const upperFirst = (text) => text[0].toLocaleUpperCase('tr') + text.slice(1);

  /**
   * İşaretlerin yerine terimleri koyar.
   * @returns {string | null} işaret eksik, fazla, yabancı veya eki tanınmıyorsa null
   */
  UD.restoreTerms = (text, items) => {
    const used = new Set();
    let valid = true;
    const result = text.replace(
      /(?<![\p{L}\d])X\s?(\d+)(?:['’]?(\p{L}+))?/giu,
      (whole, id, suffix = '', offset) => {
        const item = items.find((candidate) => candidate.mark.id === id);
        const form = item && UD.parseSuffix(suffix, item.mark.sound);
        if (!form || used.has(id)) {
          valid = false;
          return whole;
        }
        used.add(id);
        const word = UD.inflect(item.noun, { ...form, plural: form.plural || item.plural });
        const startsSentence = /(^|[.?!…]\s+)["“']?$/.test(text.slice(0, offset));
        return startsSentence && !item.noun.foreign ? upperFirst(word) : word;
      }
    );
    if (!valid || used.size !== items.length) return null;
    // Numarasını yitirmiş işaret.
    return /(?<![\p{L}\d])X(?![\p{L}\d])/u.test(result) ? null : result;
  };
})();
