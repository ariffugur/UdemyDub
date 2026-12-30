const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['suffix', 'glossary']) require(`../src/core/${name}.js`);
const { guessTopic, speakable, normalizeTopic } = globalThis.UD;

test('konu kurs başlığından tahmin edilir', () => {
  assert.equal(guessTopic('complete-guitar-system-beginner-to-advanced'), 'guitar');
  assert.equal(guessTopic('the-complete-javascript-course'), 'software');
  assert.equal(guessTopic('Python for Data Science'), 'software');
});

test('emin olunamayan başlıkta genel sözlük kalır', () => {
  for (const title of ['', 'personal-development-masterclass', 'build-a-guitar-app-with-react', 'digital-marketing']) {
    assert.equal(guessTopic(title), 'general', title);
  }
});

test('elle seçim tahminin önüne geçer', () => {
  assert.equal(normalizeTopic('auto', 'guitar-course'), 'guitar');
  assert.equal(normalizeTopic('software', 'guitar-course'), 'software');
});

test('okunuş yalnızca listedeki terimleri ekleriyle değiştirir', () => {
  assert.equal(speakable("Bir API yazıp API'yi deneyin."), 'Bir ey pi ay yazıp ey pi ayı deneyin.');
  assert.equal(speakable("commit'leri npm ile"), 'komitleri en pi em ile');
  assert.equal(speakable('Şimdi git ve telleri çal.'), 'Şimdi git ve telleri çal.');
  assert.equal(speakable('kapital'), 'kapital');
});
