// Popup'ta ses örneği çalarken ders durur; popup kapanınca kaldığı yerden sürer.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/content/preview.js');
const { createPreviewGate } = globalThis.UD;

class FakeVideo extends EventTarget {
  paused = false;
  isConnected = true;
  pause() {
    this.paused = true;
  }
  async play() {
    this.paused = false;
    this.dispatchEvent(new Event('play'));
  }
}

// chrome.runtime.Port taklidi. Popup kapanınca tarayıcı onDisconnect olayını kendisi verir.
const fakePort = () => {
  const listeners = { message: [], disconnect: [] };
  const sent = [];
  return {
    name: 'ud-preview',
    sent,
    onMessage: { addListener: (f) => listeners.message.push(f) },
    onDisconnect: { addListener: (f) => listeners.disconnect.push(f) },
    postMessage: (message) => sent.push(message),
    say: (message) => listeners.message.forEach((f) => f(message)),
    close: () => listeners.disconnect.forEach((f) => f()),
  };
};

const setup = ({ paused = false, dub = null } = {}) => {
  const video = new FakeVideo();
  video.paused = paused;
  const gate = createPreviewGate({ findVideo: () => video, getDub: () => dub });
  const port = fakePort();
  gate.connect(port);
  return { video, gate, port };
};

const fakeDub = () => {
  const calls = [];
  return { calls, suspend: (hooks) => calls.push(['suspend', hooks]), resume: () => calls.push(['resume']) };
};

test('popup örnek çalarken kapanırsa bizim durdurduğumuz video sürer', () => {
  const { video, port } = setup();
  port.say('hold');
  assert.equal(video.paused, true);
  assert.deepEqual(port.sent, ['held']);
  port.close();
  assert.equal(video.paused, false);
});

test('popup kapanınca dublaj da kaldığı yerden sürer', () => {
  const dub = fakeDub();
  const { port } = setup({ dub });
  port.say('hold');
  port.close();
  assert.deepEqual(dub.calls.map(([name]) => name), ['suspend', 'resume']);
});

test('duraklatılmış video örnekten sonra kendiliğinden başlamaz', () => {
  const { video, port } = setup({ paused: true });
  port.say('hold');
  port.close();
  assert.equal(video.paused, true);
});

test('arka arkaya örnekte durum bir kez alınır', () => {
  const { video, port } = setup();
  port.say('hold');
  port.say('hold');
  assert.deepEqual(port.sent, ['held', 'held']);
  port.close();
  assert.equal(video.paused, false);
});

test('örnek sırasında kullanıcı videoyu başlatırsa örnek susturulur', async () => {
  const { video, port } = setup();
  port.say('hold');
  await video.play();
  assert.equal(port.sent.at(-1), 'interrupted');
  video.pause();
  port.close();
  assert.equal(video.paused, true, 'kullanıcının duraklatması geri alınmaz');
});

test('örnek sırasında başlayan dublaj da beklemede kurulur', () => {
  const video = new FakeVideo();
  let dub = null;
  const gate = createPreviewGate({ findVideo: () => video, getDub: () => dub });
  const port = fakePort();
  gate.connect(port);
  video.pause(); // Başlatma sırasında eklenti durdurmuş olur.
  port.say('hold');
  dub = fakeDub();
  gate.attach(dub);
  assert.equal(dub.calls[0][0], 'suspend');
  port.close();
  assert.equal(dub.calls.at(-1)[0], 'resume');
});

test('dublaj örnek sırasında kapanırsa video örnekten sonra başlar', () => {
  const { video, gate, port } = setup({ paused: true });
  port.say('hold');
  gate.play(video);
  assert.equal(video.paused, true);
  port.close();
  assert.equal(video.paused, false);
});
