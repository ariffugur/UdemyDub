const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core/audio.js');

const { trimSilence } = globalThis.UD;

test('baştaki ve sondaki sessizliği kırpar, pay bırakır', () => {
  const samples = new Float32Array(1000);
  samples.fill(0.5, 400, 600);
  assert.equal(trimSilence(samples, 1000).length, 240);
});

test('cümle içindeki sessizliğe dokunmaz', () => {
  const samples = new Float32Array(1000);
  samples[100] = 0.5;
  samples[900] = -0.5;
  assert.equal(trimSilence(samples, 1000, { padding: 0 }).length, 801);
});

test('tamamen sessiz kayıt boş döner', () => {
  assert.equal(trimSilence(new Float32Array(100), 1000).length, 0);
});
