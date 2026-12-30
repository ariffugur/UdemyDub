const test = require('node:test');
const assert = require('node:assert/strict');

for (const name of ['core/suffix', 'core/glossary', 'core/terms', 'core/translation']) require(`../src/${name}.js`);

const load = (t, Translator) => {
  const path = require.resolve('../src/content/translator.js');
  delete require.cache[path];
  if (Translator) globalThis.Translator = Translator;
  t.after(() => delete globalThis.Translator);
  globalThis.UD.tts = { translate: async (texts) => texts.map((text) => `yerel ${text}`) };
  require(path);
  return globalThis.UD.openTranslation;
};

test('tarayıcı çevirisi varsa o kullanılır, indirme ilerlemesi bildirilir', async (t) => {
  const progress = [];
  const open = load(t, {
    availability: async () => 'downloadable',
    create: async ({ monitor }) => {
      monitor({ addEventListener: (_, listener) => listener({ loaded: 0.42 }) });
      return { translate: async (text) => `tarayıcı ${text}` };
    },
  });
  const translation = await open((text) => progress.push(text));
  assert.match(translation.name, /Translator API/);
  assert.match(progress[0], /%42/);
  assert.equal((await translation.run(['Hi.'], 'general'))[0].text, 'tarayıcı Hi.');
});

test('tarayıcı çevirisi yoksa veya açılamazsa yerel motora geçilir', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const broken = {
    availability: async () => 'available',
    create: async () => {
      throw new Error('izin yok');
    },
  };
  for (const Translator of [undefined, { availability: async () => 'unavailable' }, broken]) {
    const translation = await load(t, Translator)();
    assert.match(translation.name, /Bergamot/);
    delete globalThis.Translator;
  }
});
