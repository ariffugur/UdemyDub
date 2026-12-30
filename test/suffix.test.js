const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core/suffix.js');

const { parseSuffix, inflect } = globalThis.UD;
// Model işareti "X2" (iki) diye okuyup ekler; ek yeni kelimeye uyarlanır.
const move = (suffix, noun, plural = false) => {
  const form = parseSuffix(suffix, 'iki');
  return inflect(noun, { ...form, plural: form.plural || plural });
};

test('ek, yeni kelimenin ünlü ve ünsüzüne uyar', () => {
  const cases = [
    ['nin', 'tel', 'telin'], ['sinde', 'perde', 'perdesinde'], ['ye', 'akor', 'akora'],
    ['yi', 'pena', 'penayı'], ['de', 'fonksiyon', 'fonksiyonda'], ['den', 'akort', 'akorttan'],
    ['yle', 'pena', 'penayla'], ['si', 'dizi', 'dizisi'], ['yi', 'döngü', 'döngüyü'],
    ['deki', 'tel', 'teldeki'], ['miz', 'değişken', 'değişkenimiz'], ['dir', 'dizi', 'dizidir'],
    ['ler', 'akor', 'akorlar'], ['lerini', 'tel', 'tellerini'], ['', 'tel', 'tel'],
  ];
  for (const [suffix, text, expected] of cases) assert.equal(move(suffix, { text }), expected);
});

test('ünlüsü düşen ve zaten iyelik eki taşıyan kelimeler', () => {
  const metin = { text: 'metin', stem: 'metn' };
  assert.equal(move('yi', metin), 'metni');
  assert.equal(move('de', metin), 'metinde');
  const vurus = { text: 'ritim vuruşu', possessed: 'ritim vuruş' };
  assert.equal(move('', vurus), 'ritim vuruşu');
  assert.equal(move('yi', vurus), 'ritim vuruşunu');
  assert.equal(move('ye', vurus, true), 'ritim vuruşlarına');
});

test('kaynaktaki çoğul korunur, iki kez eklenmez', () => {
  assert.equal(move('yi', { text: 'tel' }, true), 'telleri');
  assert.equal(inflect({ text: 'tel' }, { ...parseSuffix('leri', 'iki') }), 'telleri');
});

test('İngilizce kalan terimde ek okunuşa göre kesmeyle yazılır', () => {
  assert.equal(move('yi', { text: 'commit', foreign: true, sound: 'komit' }), "commit'i");
  assert.equal(move('ye', { text: 'state', foreign: true, sound: 'steyt' }), "state'e");
  assert.equal(move('yi', { text: 'API', foreign: true, sound: 'api' }), "API'yi");
});

test('tanınmayan ek null döner', () => {
  assert.equal(parseSuffix('zorp', 'iki'), null);
});
