// Denetleyiciyi sahte video, saat ve ses motoruyla dener: başlayan cümle ne zaman susar?
const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['core/settings', 'core/scheduler', 'content/controller']) require(`../src/${name}.js`);
const { UD } = globalThis;

const STEP = 0.025;

class FakeVideo extends EventTarget {
  currentTime = 0;
  playbackRate = 1;
  paused = false;
  seeking = false;
  ended = false;
  readyState = 4;
  isConnected = true;
  fire(type) {
    this.dispatchEvent(new Event(type));
  }
  pause() {
    this.paused = true;
  }
  async play() {
    this.paused = false;
    this.fire('play');
  }
}

async function setup(t, { natural = 3 } = {}) {
  t.mock.timers.enable({ apis: ['setInterval'] });
  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'warn', () => {});
  globalThis.window = new EventTarget();
  const video = new FakeVideo();
  const sounds = [];
  const requests = [];
  const clock = { time: 0, running: true };

  UD.createPlayer = () => ({
    now: () => clock.time,
    latency: () => 0.03,
    createBuffer: (samples) => ({ duration: samples.length / 100 }),
    play: (buffer, when, offset = 0) => {
      const sound = { when, offset, end: when + buffer.duration - offset, stoppedAt: null };
      sound.stop = () => (sound.stoppedAt = clock.time);
      sounds.push(sound);
      return sound;
    },
    setRunning: (value) => (clock.running = value),
    close: () => {},
  });
  UD.createDucker = () => ({ update() {}, restore() {} });
  UD.tts = {
    predict: async () => natural,
    synthesize: async (text, voice, tempo) => {
      requests.push({ text, tempo });
      return { samples: new Float32Array(Math.round((natural * 100) / tempo)), sampleRate: 100 };
    },
  };

  const segments = Array.from({ length: 12 }, (_, i) => ({ start: 1 + i * 2, end: 3 + i * 2, text: `${i}` }));
  const dub = UD.createDub({
    video,
    segments,
    settings: UD.normalizeSettings(),
    onStatus() {},
    onStop() {},
  });
  t.after(() => dub.stop());

  const run = async (seconds, { stalled = false } = {}) => {
    for (let i = 0; i < seconds / STEP; i++) {
      if (clock.running) clock.time += STEP;
      if (!video.paused && !stalled) video.currentTime += STEP * video.playbackRate;
      t.mock.timers.tick(25);
      await new Promise(setImmediate);
    }
  };
  // Başlamış cümleler; başlamadan iptal edilenler sayılmaz.
  const started = () => sounds.filter((s) => clock.time > s.when && (s.stoppedAt ?? Infinity) > s.when);
  const cut = () => started().filter((s) => s.stoppedAt !== null && s.stoppedAt < s.end - 1e-6);
  return { video, clock, dub, run, started, cut, requests, sounds };
}

test('sığmayan cümleler kesilmez, üst üste binmez; video bekler', async (t) => {
  const { video, run, started, cut } = await setup(t);
  video.playbackRate = 2;
  video.fire('ratechange');
  await run(14);
  const sounds = started();
  assert.ok(sounds.length >= 5);
  assert.equal(cut().length, 0);
  for (let i = 1; i < sounds.length; i++) assert.ok(sounds[i].when >= sounds[i - 1].end - 1e-6);
});

test('hız değişince çalan cümle biter, sonrakiler yeni tempoyla üretilir', async (t) => {
  const { video, run, started, cut, requests } = await setup(t);
  await run(2);
  assert.equal(started().length, 1);
  const before = requests.length;
  video.playbackRate = 1.2;
  video.fire('ratechange');
  video.fire('ratechange');
  await run(6);
  assert.equal(cut().length, 0);
  const fresh = requests.slice(before);
  assert.ok(fresh.every((request) => request.tempo >= 1.2));
  assert.equal(new Set(fresh.map((r) => r.text)).size, fresh.length, 'yinelenen olay yeniden üretmemeli');
});

test('video takılınca veya oynatıcı konumu azıcık düzeltince ses sürer', async (t) => {
  const { video, clock, run, cut, started } = await setup(t);
  await run(2);
  video.readyState = 2;
  video.fire('waiting');
  await run(0.3, { stalled: true });
  assert.equal(clock.running, true);
  video.currentTime += 0.1;
  video.fire('seeking');
  video.fire('seeked');
  video.readyState = 4;
  await run(3);
  assert.equal(cut().length, 0);
  assert.ok(started().length >= 2);
});

test('konum öne kayınca yeniden planlanan cümle, çalan cümlenin üstüne binmez', async (t) => {
  const { video, clock, run, started, cut, sounds: all } = await setup(t, { natural: 1.9 });
  const nudged = new Set();
  for (let i = 0; i < 480; i++) {
    await run(STEP);
    const waiting = all.at(-1);
    if (!waiting || waiting.when <= clock.time || nudged.size >= started().length) continue;
    nudged.add(waiting);
    video.currentTime += 0.2;
  }
  assert.ok(nudged.size >= 2);
  const sounds = started();
  assert.ok(sounds.length >= 4);
  assert.equal(cut().length, 0);
  for (let i = 1; i < sounds.length; i++) assert.ok(sounds[i].when >= sounds[i - 1].end - 1e-6);
});

test('duraklatma sesi dondurur, sarma ve kapatma susturur', async (t) => {
  const { video, clock, dub, run, cut } = await setup(t);
  await run(2);
  video.pause();
  video.fire('pause');
  assert.equal(clock.running, false);
  assert.equal(cut().length, 0);
  await video.play();
  await run(0.2);
  video.currentTime = 11;
  video.fire('seeking');
  video.fire('seeked');
  assert.equal(cut().length, 1);
  await run(1);
  dub.stop();
  assert.equal(cut().length, 2);
});
