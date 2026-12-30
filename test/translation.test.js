const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['suffix', 'glossary', 'terms', 'phrases', 'translation']) require(`../src/core/${name}.js`);
const { cleanTranslation, createTranslation } = globalThis.UD;

test('baştaki fazladan çizgi temizlenir, kaynakta varsa da okunmaz', () => {
  assert.equal(cleanTranslation('- Çok büyük!'), 'Çok büyük!');
  assert.equal(cleanTranslation(' — – Tamam.'), 'Tamam.');
  assert.equal(cleanTranslation('-5 derece'), '-5 derece');
});

const fake = (answers) => {
  const calls = [];
  const engine = {
    name: 'sahte',
    translate: async (texts) => {
      calls.push(texts);
      return texts.map((text) => answers[text] ?? `TR(${text})`);
    },
  };
  return { engine, calls };
};

test('işaret kaybolursa cümle işaretsiz yeniden çevrilir', async () => {
  const { engine, calls } = fake({
    'Hold the X2 and press the X6.': 'X2 tutun.',
    'Hold the pick and press the string.': 'Penayı tutun ve tele basın.',
    'Press the X2.': "X2'ye basın.",
  });
  const translation = createTranslation(engine);
  const results = await translation.run(['Hold the pick and press the string.', 'Press the string.'], 'guitar');
  assert.deepEqual(results, [
    { text: 'Penayı tutun ve tele basın.', terms: 2, fallback: true },
    { text: 'Tele basın.', terms: 1, fallback: false },
  ]);
  assert.deepEqual(calls[1], ['Hold the pick and press the string.']);
});

test('aynı cümle aynı konuda ikinci kez çevrilmez', async () => {
  const { engine, calls } = fake({});
  const translation = createTranslation(engine);
  await translation.run(['Hello.', 'Hello.'], 'general');
  await translation.run(['Hello.'], 'general');
  assert.deepEqual(calls, [['Hello.']]);
  await translation.run(['Hello.'], 'guitar');
  assert.equal(calls.length, 2);
});

test('çeviri boş dönerse hata verir, İngilizce metin geri verilmez', async () => {
  const { engine } = fake({ 'Hello.': '' });
  await assert.rejects(createTranslation(engine).run(['Hello.'], 'general'), /çevrilemedi/);
});

test('selam sadeleşir, gitar konusunda "oynamak" düzelir', async () => {
  const { engine } = fake({ 'Hello everyone!': 'Herkese merhaba!', 'Play a X2.': 'Bir X2 oynayın.' });
  const results = await createTranslation(engine).run(['Hey everyone!', 'Play a chord.'], 'guitar');
  assert.deepEqual(results.map((result) => result.text), ['Herkese merhaba!', 'Bir akor çalın.']);
});
