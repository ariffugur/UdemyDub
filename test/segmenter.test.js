const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core/segmenter.js');

const { mergeCues } = globalThis.UD;
const cue = (start, end, text) => ({ start, end, text });

test('bölünmüş satırları tek cümlede birleştirir', () => {
  assert.deepEqual(
    mergeCues([cue(0, 2, 'In this lesson'), cue(2, 4, 'we learn loops.'), cue(4, 5, 'Ready?')]),
    [cue(0, 4, 'In this lesson we learn loops.'), cue(4, 5, 'Ready?')]
  );
});

test('uzun boşlukta böler', () => {
  assert.equal(mergeCues([cue(0, 1, 'first'), cue(4, 5, 'second')]).length, 2);
});

test('noktalama yoksa karakter sınırında böler', () => {
  const cues = Array.from({ length: 10 }, (_, i) => cue(i, i + 1, 'word word'));
  const result = mergeCues(cues, { maxChars: 30 });
  assert.ok(result.length > 1);
  assert.ok(result.every((s) => s.text.length <= 30));
});

test('etiketleri ve boş satırları temizler', () => {
  assert.deepEqual(mergeCues([cue(0, 1, ' '), cue(1, 2, '<i>Hello</i>\nworld.')]), [
    cue(1, 2, 'Hello world.'),
  ]);
});

test('sürüm numarasındaki nokta cümleyi bölmez', () => {
  assert.equal(mergeCues([cue(0, 1, 'Install Python 3.12 now')])[0].text, 'Install Python 3.12 now');
});

test('ses betimlemesi, nota işareti ve konuşmacı çizgisi okunmaz', () => {
  const texts = ['[Music]', '♪ ♪', '- Yes.', '>> Hello.', 'Use arr[0] here.', '-5 degrees.'];
  const cues = texts.map((text, i) => ({ start: i * 5, end: i * 5 + 1, text }));
  assert.deepEqual(
    globalThis.UD.mergeCues(cues).map((segment) => segment.text),
    ['Yes.', 'Hello.', 'Use arr[0] here.', '-5 degrees.']
  );
});
