const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core/audio.js');

const { trimSilence, encodePcm16, decodePcm16 } = globalThis.UD;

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

test('PCM16 base64 gidiş dönüşü sesi korur', () => {
  const samples = Float32Array.from({ length: 70000 }, (_, i) => Math.sin(i / 10));
  const decoded = decodePcm16(encodePcm16(samples));
  assert.equal(decoded.length, samples.length);
  assert.ok(decoded.every((value, i) => Math.abs(value - samples[i]) < 1e-4));
});

test('PCM16 sınır dışı değerleri taşırmaz', () => {
  const decoded = decodePcm16(encodePcm16(Float32Array.of(2, -2)));
  assert.ok(decoded[0] > 0.99 && decoded[1] < -0.99);
});
