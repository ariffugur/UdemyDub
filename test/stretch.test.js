const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core/stretch.js');

const { stretch } = globalThis.UD;
const RATE = 44100;
const tone = (hz, seconds) =>
  Float32Array.from({ length: Math.round(RATE * seconds) }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / RATE));

// Yükselen sıfır geçişlerinden perde; uçlar ölçüme katılmaz.
const pitch = (samples) => {
  const part = samples.subarray(4000, samples.length - 4000);
  let count = 0;
  for (let i = 1; i < part.length; i++) if (part[i - 1] < 0 && part[i] >= 0) count++;
  return (count * RATE) / part.length;
};

test('ses istenen oranda kısalır, perdesi değişmez', () => {
  for (const hz of [90, 220]) {
    for (const factor of [1.1, 1.41, 1.9]) {
      const input = tone(hz, 2);
      const output = stretch(input, RATE, factor);
      assert.ok(Math.abs(output.length / (input.length / factor) - 1) < 0.01, `süre ${hz} ${factor}`);
      assert.ok(Math.abs(pitch(output) / hz - 1) < 0.03, `perde ${hz} ${factor}: ${pitch(output)}`);
    }
  }
});

test('ses düzeyi korunur, taşma ve bozuk değer olmaz', () => {
  const output = stretch(tone(150, 1), RATE, 1.4);
  const peak = output.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  assert.ok(output.every(Number.isFinite));
  assert.ok(peak > 0.45 && peak < 0.56, `tepe ${peak}`);
});

test('cümlenin sonundaki ses kaybolmaz', () => {
  const input = new Float32Array(RATE);
  input.set(tone(200, 0.1), RATE - Math.round(RATE * 0.1));
  const output = stretch(input, RATE, 1.4);
  const tail = output.subarray(output.length - Math.round(RATE * 0.05));
  assert.ok(tail.some((value) => Math.abs(value) > 0.4));
});

test('oran 1 ise ve ses çok kısaysa aynen döner', () => {
  const input = tone(200, 0.5);
  assert.equal(stretch(input, RATE, 1), input);
  const tiny = tone(200, 0.01);
  assert.equal(stretch(tiny, RATE, 1.5), tiny);
  assert.equal(stretch(new Float32Array(0), RATE, 1.5).length, 0);
});
