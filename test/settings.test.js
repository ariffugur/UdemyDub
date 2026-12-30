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
    level: 15,
  });
});

test('konu seçimi saklanır, bilinmeyen değer otomatiğe döner', () => {
  assert.equal(normalizeSettings({ topic: 'guitar' }).topic, 'guitar');
  assert.equal(normalizeSettings({ topic: 'constructor' }).topic, 'auto');
});

test('orijinal ses düzeyi 0-100 arasında tam sayıdır, varsayılan 15', () => {
  assert.equal(normalizeSettings().level, 15);
  assert.equal(normalizeSettings({ level: 0 }).level, 0);
  assert.equal(normalizeSettings({ level: 100 }).level, 100);
  assert.equal(normalizeSettings({ level: 140 }).level, 100);
  assert.equal(normalizeSettings({ level: -3 }).level, 0);
  assert.equal(normalizeSettings({ level: 'x' }).level, 15);
});
