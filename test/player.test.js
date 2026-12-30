// Orijinal sesi kısma: düzey, kullanıcının ses ayarı ve sonradan değişen yüzde.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/content/player.js');
const { createDucker } = globalThis.UD;

function setup(t, level, volume = 0.8) {
  let time = 0;
  t.mock.method(performance, 'now', () => time);
  const video = { volume };
  const ducker = createDucker(video, level);
  const run = (duck, seconds = 1) => {
    for (let i = 0; i < seconds * 40; i++) {
      time += 25;
      ducker.update(duck);
    }
    return Math.round(video.volume * 1000) / 1000;
  };
  return { video, ducker, run };
}

test('yalnızca cümle okunurken, kullanıcının düzeyine göre kısar', (t) => {
  const { run } = setup(t, 0.15);
  assert.equal(run(false), 0.8);
  assert.equal(run(true), 0.12);
  assert.equal(run(false), 0.8);
});

test('düzey cümle sürerken değişince hemen uygulanır, uçlarda takılmaz', (t) => {
  const { ducker, run } = setup(t, 0.15);
  run(true);
  ducker.setLevel(1);
  assert.equal(run(true), 0.8);
  ducker.setLevel(0);
  assert.equal(run(true), 0);
  ducker.setLevel(0.5);
  assert.equal(run(true), 0.4);
  assert.equal(run(false), 0.8);
});

test('kullanıcının değiştirdiği düzey korunur', (t) => {
  const { video, ducker, run } = setup(t, 0.15);
  run(true);
  video.volume = 0.4;
  assert.equal(run(true), 0.06);
  assert.equal(run(false), 0.4);
  run(true);
  ducker.restore();
  assert.equal(video.volume, 0.4);
});
