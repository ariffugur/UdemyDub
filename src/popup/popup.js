// Ayarları gösterir ve değişince kaydeder; açık ders sayfası değişikliği kendisi duyar.
const form = document.getElementById('form');
const listen = document.getElementById('listen');
const listenStatus = document.getElementById('listenStatus');
const levelText = document.getElementById('levelText');

const KEYS = ['gender', 'number', 'level'];
const SAMPLE = 'Merhaba, derslerini bu sesle dinleyeceksin.';
const HOLD_WAIT = 500; // Ders sekmesinin yanıtı için en uzun bekleme (ms).

const readForm = () =>
  UD.normalizeSettings({
    gender: form.elements.gender.value,
    number: Number(form.elements.number.value),
    level: Number(form.elements.level.value),
  });

const showLevel = () => (levelText.textContent = `%${form.elements.level.value}`);

chrome.storage.local.get(KEYS).then((stored) => {
  const settings = UD.normalizeSettings(stored);
  form.elements.gender.value = settings.gender;
  form.elements.number.value = String(settings.number);
  form.elements.level.value = String(settings.level);
  showLevel();
});

const save = () => {
  showLevel();
  chrome.storage.local.set(readForm());
};
form.addEventListener('change', save);
form.elements.level.addEventListener('input', save); // Sürüklerken de hemen etkili olsun.

// Dublaj durumu, açık sekmedeki ders sayfasına sorulur.
const LABELS = {
  none: 'Udemy dersi açık değil',
  off: 'Dublaj kapalı',
  busy: 'Dublaj hazırlanıyor',
  on: 'Dublaj açık',
};
const stateText = document.getElementById('state');
const problem = document.getElementById('problem');

const showState = async () => {
  let reply;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    reply = await chrome.tabs.sendMessage(tab.id, { type: 'ud-status' });
  } catch {
    // Sekmede ders sayfası yoktur.
  }
  const { state, message } = reply ?? { state: 'none', message: '' };
  // Yalnızca değişince yazılır; ekran okuyucu yinelemesin.
  if (stateText.dataset.state !== state) {
    stateText.dataset.state = state;
    stateText.textContent = LABELS[state];
  }
  if (problem.textContent !== message) problem.textContent = message;
};
showState();
setInterval(showState, 500);

// Ses örneği. Sırayla: üret, dersi beklet, çal, dersi bırak.
let context = null;
let source = null;
let lesson = null; // Açık ders sekmesiyle bağlantı; popup kapanınca kendiliğinden kopar.
let turn = 0; // Yeni basış öncekini geçersiz kılar.

const silence = () => {
  if (!source) return;
  source.onended = null;
  source.stop();
  source = null;
};

const releaseLesson = () => {
  lesson?.disconnect();
  lesson = null;
};

// Açık sekmede ders yoksa (eklenti kodu yoksa) beklemeden devam edilir.
const holdLesson = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  lesson ??= (() => {
    const port = chrome.tabs.connect(tab.id, { name: 'ud-preview' });
    port.onDisconnect.addListener(() => {
      void chrome.runtime.lastError; // Ders sekmesi değilse alıcı yoktur.
      if (lesson === port) lesson = null;
    });
    port.onMessage.addListener((message) => {
      if (message !== 'interrupted') return;
      turn++;
      silence();
      releaseLesson();
      listen.textContent = 'Dinle';
    });
    return port;
  })();
  const port = lesson;
  await new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      port.onMessage.removeListener(done);
      port.onDisconnect.removeListener(done);
      resolve();
    };
    const timer = setTimeout(done, HOLD_WAIT);
    port.onMessage.addListener(done);
    port.onDisconnect.addListener(done);
    port.postMessage('hold');
  });
};

listen.addEventListener('click', async () => {
  const mine = ++turn;
  silence();
  context ??= new AudioContext(); // Tıklama anında açılmalı.
  listen.textContent = 'Hazırlanıyor';
  listenStatus.textContent = '';
  try {
    await UD.tts.load();
    const { samples, sampleRate } = await UD.tts.synthesize(SAMPLE, UD.voiceId(readForm()), 1);
    if (mine !== turn) return;
    await holdLesson();
    if (mine !== turn) return;
    const buffer = context.createBuffer(1, samples.length, sampleRate);
    buffer.copyToChannel(samples, 0);
    source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.onended = () => {
      source = null;
      releaseLesson();
    };
    await context.resume();
    source.start();
  } catch (error) {
    if (mine !== turn) return;
    console.error('[UD]', error);
    releaseLesson();
    listenStatus.textContent = error.message;
  }
  if (mine === turn) listen.textContent = 'Dinle';
});
