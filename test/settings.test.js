const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core/settings.js');
require('../src/core/scheduler.js');

const { normalizeSettings, voiceId } = globalThis.UD;

test('varsayılan Kadın 1 ve 1,0x', () => {
  const settings = normalizeSettings({});
  assert.equal(voiceId(settings), 'F1');
  assert.equal(settings.speed, 1);
});

test('seçilen sesi verir', () => {
  assert.equal(voiceId(normalizeSettings({ gender: 'male', number: 4 })), 'M4');
});

test('bozuk ve sınır dışı değerleri düzeltir', () => {
  assert.deepEqual(normalizeSettings({ gender: 'x', number: 9, speed: 'a' }), normalizeSettings());
  assert.equal(normalizeSettings({ speed: 3 }).speed, 1.35);
  assert.equal(normalizeSettings({ speed: 0.5 }).speed, 1);
});

test('seçilebilen hız, modelin kelime yutmadığı sınırı aşmaz', () => {
  assert.equal(globalThis.UD.SPEED.max, globalThis.UD.MAX_TEMPO);
});
