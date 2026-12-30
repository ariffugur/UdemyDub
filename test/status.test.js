// Popup'a bildirilen dublaj durumu.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core/status.js');

const state = (input) => globalThis.UD.dubState({ lecture: true, starting: false, active: false, message: '', ...input });

test('ders sayfası değilse durum yok', () => {
  assert.equal(state({ lecture: false, active: true }).state, 'none');
});

test('açık, hazırlanıyor ve kapalı', () => {
  assert.equal(state({}).state, 'off');
  assert.equal(state({ starting: true, message: 'Ses modeli yükleniyor…' }).state, 'busy');
  assert.equal(state({ active: true }).state, 'on');
  assert.equal(state({ active: true, message: 'Duraklatıldı' }).state, 'on');
  assert.equal(state({ active: true, message: 'Hazırlanıyor…' }).state, 'busy');
});

test('kapalıyken hata nedeni taşınır', () => {
  assert.deepEqual(state({ message: 'Altyazı bulunamadı.' }), { state: 'off', message: 'Altyazı bulunamadı.' });
});
