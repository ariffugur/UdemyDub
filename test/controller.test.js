// Denetleyiciyi sahte video, saat ve ses motoruyla dener: başlayan cümle ne zaman susar?
const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['core/settings', 'core/suffix', 'core/glossary', 'core/scheduler', 'content/controller']) require(`../src/${name}.js`);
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

async function setup(t, { natural = 3, translate, count = 12, keepListeners = false } = {}) {
  t.mock.timers.enable({ apis: ['setInterval'] });
  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'warn', () => {});
  globalThis.window = new EventTarget();
  const video = new FakeVideo();
  // `signal` yok sayılır: dinleyiciler kapanıştan sonra da kalır.
  if (keepListeners) video.addEventListener = (type, handler) => EventTarget.prototype.addEventListener.call(video, type, handler);
  const sounds = [];
  const requests = [];
  const stops = [];
  const clock = { time: 0, running: true };
  let wall = 0; // Duvar saati (ms); ses saati dursa da ilerler.
  t.mock.method(performance, 'now', () => wall);
  let players = 0;
  let wakes = []; // Ses saatine bağlı uyandırmalar; zamanlayıcı yavaşlasa da gelir.

  UD.createPlayer = () => (players++, (clock.frozen = false), {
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
    wake: (delay, callback) => wakes.push({ at: clock.time + delay, callback }),
    close: () => {},
  });
  const ducker = { restored: false };
  UD.createDucker = () => ({ update() {}, setLevel() {}, restore: () => (ducker.restored = true) });
  UD.tts = {
    predict: async () => natural,
    synthesize: async (text, voice, tempo) => {
      requests.push({ text, tempo });
      return { samples: new Float32Array(Math.round((natural * 100) / tempo)), sampleRate: 100 };
    },
  };

  const segments = Array.from({ length: count }, (_, i) => ({ start: 1 + i * 2, end: 3 + i * 2, text: `${i}` }));
  const dub = UD.createDub({
    video,
    segments,
    settings: UD.normalizeSettings(),
    translate,
    onStatus() {},
    onStop: (error) => stops.push(error),
  });
  t.after(() => dub.stop());

  const lags = []; // Ses başladığında videonun cümle başını ne kadar geçtiği (sn).
  const heard = new Set();
  // `every`: zamanlayıcı yalnızca bu kadar saniyede bir çalışır (arka plan sekmesi).
  const run = async (seconds, { stalled = false, every = STEP } = {}) => {
    const skip = Math.round(every / STEP);
    for (let i = 0; i < seconds / STEP; i++) {
      wall += STEP * 1000;
      if (clock.running && !clock.frozen) clock.time += STEP;
      if (!video.paused && !stalled) video.currentTime += STEP * video.playbackRate;
      if (i % skip === 0) t.mock.timers.tick(25);
      const due = wakes.filter((wake) => wake.at <= clock.time);
      wakes = wakes.filter((wake) => wake.at > clock.time);
      due.forEach((wake) => wake.callback());
      await new Promise(setImmediate);
      for (const sound of sounds) {
        if (heard.has(sound) || sound.stoppedAt !== null || clock.time < sound.when) continue;
        heard.add(sound);
        lags.push(video.currentTime - segments[heard.size - 1].start);
      }
    }
  };
  // Başlamış cümleler; başlamadan iptal edilenler sayılmaz.
  const started = () => sounds.filter((s) => clock.time > s.when && (s.stoppedAt ?? Infinity) > s.when);
  const cut = () => started().filter((s) => s.stoppedAt !== null && s.stoppedAt < s.end - 1e-6);
  return { players: () => players, lags, video, clock, dub, run, started, cut, requests, sounds, stops, ducker };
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

test('çeviri sesin önünde gider, yalnızca Türkçe metin okunur', async (t) => {
  const batches = [];
  const translate = async (texts) => {
    batches.push(texts);
    return texts.map((text) => `Çeviri ${text}`);
  };
  const { run, requests, started, cut } = await setup(t, { translate });
  await run(6);
  assert.ok(started().length >= 2);
  assert.equal(cut().length, 0);
  assert.ok(requests.every((request) => request.text.startsWith('Çeviri ')));
  const translated = batches.flat();
  assert.equal(new Set(translated).size, translated.length, 'cümle iki kez çevrilmemeli');
  assert.ok(translated.length >= requests.length);
});

test('yavaş çeviride video bekler, İngilizce okunmaz', async (t) => {
  let release;
  const translate = (texts) =>
    new Promise((resolve) => (release = () => resolve(texts.map((text) => `Çeviri ${text}`))));
  const { run, requests, video, started } = await setup(t, { translate });
  await run(2);
  assert.equal(requests.length, 0);
  assert.equal(video.paused, true);
  release();
  await run(3);
  assert.ok(started().length >= 1);
});

test('çeviri hatası dublajı nedeniyle durdurur', async (t) => {
  const translate = async () => {
    throw new Error('Çeviri bozuldu');
  };
  t.mock.method(console, 'error', () => {});
  const { run, stops, requests } = await setup(t, { translate });
  await run(0.5);
  assert.equal(stops[0]?.message, 'Çeviri bozuldu');
  assert.equal(requests.length, 0);
});

test('ses motoru toparlanamazsa video beklemez, orijinal ses açılır', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { run, video, stops, ducker } = await setup(t);
  await run(2);
  let reject;
  UD.tts.predict = () => new Promise((_, no) => (reject = no));
  video.currentTime = 15;
  video.fire('seeking');
  video.fire('ratechange');
  video.playbackRate = 1.1;
  video.fire('ratechange');
  await run(4);
  assert.equal(video.paused, true, 'toparlanma sürerken video bekler');
  reject(new Error('Ses motoru yanıt vermiyor.'));
  await run(0.2);
  assert.equal(video.paused, false);
  assert.equal(ducker.restored, true);
  assert.match(stops[0].message, /yanıt vermiyor/);
});

test('ses örneği için beklerken dublaj durur, cümle kaldığı yerden sürer', async (t) => {
  const { video, clock, dub, run, started, cut } = await setup(t);
  await run(2);
  assert.equal(started().length, 1);
  const at = clock.time;
  dub.suspend({});
  assert.equal(video.paused, true);
  await run(5);
  assert.equal(clock.time, at, 'ses saati durmalı');
  assert.equal(cut().length, 0);
  dub.resume();
  assert.equal(video.paused, false);
  await run(1);
  assert.ok(clock.time > at);
  assert.equal(cut().length, 0);
});

test('duraklatılmış videoda örnek bitince video başlamaz', async (t) => {
  const { video, dub, run } = await setup(t);
  await run(2);
  video.pause();
  video.fire('pause');
  dub.suspend({});
  await run(1);
  dub.resume();
  await run(1);
  assert.equal(video.paused, true);
});

test('hazırlanırken örnek çalınırsa video örnek bitmeden başlamaz', async (t) => {
  const { video, dub, run, started } = await setup(t);
  dub.suspend({}); // Başlangıç bekletmesi sürüyor.
  await run(3);
  assert.equal(video.paused, true);
  assert.equal(started().length, 0);
  dub.resume();
  await run(2);
  assert.equal(video.paused, false);
  assert.ok(started().length >= 1);
});

test('örnek sırasında kullanıcı videoyu başlatırsa dublaj sürer ve haber verir', async (t) => {
  const { video, dub, run, started } = await setup(t);
  await run(2);
  let interrupted = 0;
  dub.suspend({ interrupted: () => interrupted++ });
  await video.play();
  await run(3);
  assert.equal(interrupted, 1);
  assert.equal(video.paused, false);
  assert.ok(started().length >= 2);
});

test('örnek sırasında dublaj kapanırsa videoyu başlatmayı bekleyene bırakır', async (t) => {
  const { video, dub, run } = await setup(t);
  await run(2);
  let owed = 0;
  dub.suspend({ owe: () => owed++ });
  dub.stop();
  assert.equal(video.paused, true);
  assert.equal(owed, 1);
});

for (const natural of [1.5, 3]) {
  test(`zamanlayıcı saniyede bire yavaşlasa da ses geç kalmaz (cümle ${natural} sn)`, async (t) => {
    const { run, lags, started, cut } = await setup(t, { natural });
    await run(30, { every: 1 });
    assert.ok(started().length >= 8);
    assert.equal(cut().length, 0);
    assert.ok(Math.max(...lags) <= 0.1, `en büyük gecikme ${Math.max(...lags).toFixed(2)} sn`);
  });
}

test('uzakta kalan cümlelerin sesi bırakılır, geri sarılınca yeniden üretilir', async (t) => {
  const { video, run, requests, started, cut } = await setup(t, { natural: 1.5, count: 100 });
  const seek = (time) => {
    video.currentTime = time;
    video.fire('seeking');
    video.fire('seeked');
  };
  const times = (text) => requests.filter((request) => request.text === text).length;
  await run(150);
  seek(120); // 60 saniyenin içinde: ses bellekte.
  await run(3);
  assert.equal(times('60'), 1);
  const before = started().length;
  seek(5); // Çok geride: yeniden üretilir.
  await run(6);
  assert.equal(times('2'), 2);
  assert.ok(started().length > before);
  seek(120); // Aradaki sarmada ufkun ilerisinde kaldığı için o da bırakılmıştı.
  await run(3);
  assert.equal(times('60'), 2);
  assert.equal(cut().length, 2);
});

test('zamanlayıcı dursa bile bekleyen video gecikmeden sürer', async (t) => {
  const { run, video, lags, started } = await setup(t, { natural: 3 });
  await run(30, { every: 30 }); // Sığmayan cümleler: video her seferinde bekler.
  assert.ok(video.currentTime >= 15, `video ${video.currentTime.toFixed(1)} sn'de kaldı`);
  assert.ok(started().length >= 7);
  assert.ok(Math.max(...lags) <= 0.1);
});

// Bekletmenin hiç bitmemesi: hiç yanıtlanmayan istek.
const NEVER = () => new Promise(() => {});
const warned = (text) => console.warn.mock.calls.map((call) => call.arguments[0]).filter((line) => line.includes(text));

test('bekletme 20 sn sürerse bekleyen iş bırakılır, bulunduğu yerden sürer', async (t) => {
  const { video, run, started, stops, players } = await setup(t);
  const { predict } = UD.tts;
  let abandon;
  UD.tts.predict = () => new Promise((_, no) => (abandon = no));
  await run(19);
  assert.equal(players(), 1);
  UD.tts.predict = predict;
  await run(3);
  assert.equal(warned('bekliyor').length, 1);
  assert.match(warned('bekliyor')[0], /"sesHazır":false/);
  assert.equal(players(), 2);
  abandon(new Error('geç gelen hata')); // Bırakılan işin sonucu dublajı etkilemez.
  await run(5);
  assert.equal(stops.length, 0);
  assert.equal(video.paused, false);
  assert.ok(started().length >= 1);
});

for (const [name, hang] of [
  ['ses', () => ({})],
  ['çeviri', () => ({ translate: NEVER })],
]) {
  test(`${name} hiç gelmezse 20 sn daha sonra dublaj kapanır, video orijinal sesle sürer`, async (t) => {
    const { video, run, stops, ducker, players } = await setup(t, hang());
    if (name === 'ses') UD.tts.predict = NEVER;
    await run(39);
    assert.equal(stops.length, 0);
    assert.equal(video.paused, true);
    await run(3);
    assert.equal(players(), 2);
    assert.match(stops[0]?.message, /Dublaj kapatıldı/);
    assert.equal(video.paused, false);
    assert.equal(ducker.restored, true);
  });
}

test('ses saati donarsa bekletme yeni oynatıcıyla çözülür', async (t) => {
  const { video, clock, run, stops, players } = await setup(t);
  await run(2);
  video.currentTime = 15;
  video.fire('seeking');
  video.fire('seeked');
  const { predict } = UD.tts;
  UD.tts.predict = NEVER;
  video.playbackRate = 1.1;
  video.fire('ratechange');
  await run(4);
  assert.equal(video.paused, true);
  clock.frozen = true;
  UD.tts.predict = predict;
  await run(25);
  assert.equal(players(), 2);
  assert.equal(stops.length, 0);
  assert.equal(video.paused, false);
});

test('motor toparlanırken süre işlemez, bitince sıfırdan sayılır', async (t) => {
  const { run, stops, players } = await setup(t);
  let state = null;
  UD.tts.predict = NEVER;
  UD.tts.state = () => state;
  await run(8);
  state = 'restarting';
  await run(60);
  assert.equal(players(), 1);
  state = null;
  await run(19);
  assert.equal(players(), 1);
  await run(2);
  assert.equal(players(), 2);
  assert.equal(stops.length, 0);
});

test('süresi dolmamış yavaş istek beklenir', async (t) => {
  const { run, players } = await setup(t);
  UD.tts.predict = NEVER;
  UD.tts.state = () => 'slow';
  await run(60);
  assert.equal(players(), 1);
});

test('kullanıcı duraklattıysa karışılmaz', async (t) => {
  const { video, run, stops, players } = await setup(t);
  UD.tts.predict = NEVER;
  await run(5);
  await video.play(); // Beklerken tıklama "duraklat" demektir.
  assert.equal(video.paused, true);
  await run(90);
  assert.equal(video.paused, true);
  assert.equal(players(), 1);
  assert.equal(stops.length, 0);
});

test('tarayıcı duraklattıysa video kendiliğinden başlatılmaz', async (t) => {
  const { video, run, stops, players } = await setup(t);
  await run(5);
  video.pause();
  video.fire('pause');
  await run(90);
  assert.equal(video.paused, true);
  assert.equal(players(), 1);
  assert.equal(stops.length, 0);
});

test('ses örneği sürerken süre işlemez', async (t) => {
  const { dub, run, players } = await setup(t);
  UD.tts.predict = NEVER;
  await run(5);
  dub.suspend({});
  await run(90);
  assert.equal(players(), 1);
});

// Node 20 ve 22, aynı hedefteki sinyalli dinleyicilerden yalnızca sonuncusunu kaldırabiliyor.
test('dinleyiciler kaldırılamasa da kapanan dublaj videoyu duraklatmaz', async (t) => {
  const { video, dub } = await setup(t, { keepListeners: true });
  assert.equal(video.paused, true, 'hazırlanırken video bekler');
  dub.stop();
  assert.equal(video.paused, false);
});
