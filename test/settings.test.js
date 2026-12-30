const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core/settings.js');

const { normalizeSettings, voiceId } = globalThis.UD;

test('varsayılan Kadın 1', () => {
  assert.equal(voiceId(normalizeSettings({})), 'F1');
});

test('seçilen sesi verir', () => {
  assert.equal(voiceId(normalizeSettings({ gender: 'male', number: 4 })), 'M4');
});

test('bozuk değerleri düzeltir', () => {
  assert.deepEqual(normalizeSettings({ gender: 'x', number: 9 }), normalizeSettings());
});

test('eskiden kaydedilmiş konuşma hızı yok sayılır', () => {
  assert.deepEqual(normalizeSettings({ gender: 'male', number: 2, speed: 1.3 }), {
    gender: 'male',
    number: 2,
    topic: 'auto',
  });
});

test('konu seçimi saklanır, bilinmeyen değer otomatiğe döner', () => {
  assert.equal(normalizeSettings({ topic: 'guitar' }).topic, 'guitar');
  assert.equal(normalizeSettings({ topic: 'constructor' }).topic, 'auto');
});
