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

test('ses saati kendiliğinden durduysa yeniden başlatılır', (t) => {
  let resumed = 0;
  const context = {
    state: 'running',
    resume: async () => resumed++,
    suspend: async () => {},
    close: async () => {},
  };
  globalThis.AudioContext = function () {
    return context;
  };
  t.after(() => delete globalThis.AudioContext);
  const player = globalThis.UD.createPlayer();
  player.setRunning(true);
  assert.equal(resumed, 0);
  context.state = 'interrupted';
  player.setRunning(true);
  assert.equal(resumed, 1);
});

test('uyandırma ses saatine göre kurulur', (t) => {
  const source = { connect() {}, start() {}, stop: (when) => (source.stopAt = when) };
  globalThis.AudioContext = function () {
    return { currentTime: 5, createConstantSource: () => source };
  };
  t.after(() => delete globalThis.AudioContext);
  let woken = 0;
  globalThis.UD.createPlayer().wake(0.25, () => woken++);
  assert.equal(source.stopAt, 5.25);
  source.onended();
  assert.equal(woken, 1);
});
