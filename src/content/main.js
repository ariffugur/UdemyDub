// Parçaları bağlar: ders takibi, Dublaj düğmesi, ayarlar.
(() => {
  const UD = globalThis.UD;
  const CAPTION_WAIT = 3000; // ms
  const LANGS = ['tr', 'en']; // Türkçe varsa çeviri yapılmaz.

  let settings = UD.normalizeSettings();
  let dub = null;
  let attempt = 0; // Kapatma veya ders değişimi, süren başlatmayı geçersiz kılar.
  let starting = false;
  let pausedVideo = null; // Başlatırken bizim durdurduğumuz video.
  let lecture = UD.lectureId();
  let message = ''; // Düğmenin yanındaki yazı; popup da bunu gösterir.

  const setStatus = (text) => {
    message = text;
    overlay.setStatus(text);
  };

  const findVideo = () => document.querySelector(UD.selectors.video);
  const preview = UD.createPreviewGate({ findVideo, getDub: () => dub });
  const exclusive = UD.createExclusive({
    storage: chrome.storage,
    onTaken: () => {
      const video = findVideo();
      pausedVideo = null;
      turnOff('Dublaj başka bir sekmede başlatıldı.');
      video?.pause(); // Orijinal ses de öbür sekmedeki dublajın üstüne binmesin.
    },
  });
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const waitForCaption = async () => {
    const deadline = performance.now() + CAPTION_WAIT;
    let file;
    while (!(file = UD.captions.current(LANGS)) && performance.now() < deadline) await sleep(200);
    if (!file) throw new Error('Altyazı bulunamadı. Oynatıcıdan altyazıyı aç, yeniden dene.');
    if (!LANGS.includes(file.lang)) {
      throw new Error('Bu altyazının dili desteklenmiyor. Oynatıcıdan Türkçe veya İngilizce altyazı seç.');
    }
    return file;
  };

  // Konu yalnızca kurs başlığından seçilir; emin olunamazsa genel sözlük.
  const currentTopic = () => UD.guessTopic(UD.courseTitle());

  // Türkçe altyazıda null döner.
  const openTranslate = async (lang) => {
    if (lang === 'tr') return null;
    setStatus('Çeviri hazırlanıyor…');
    const translation = await UD.openTranslation(setStatus);
    console.log(`[UD] Çeviri: ${translation.name}, konu: ${currentTopic()}`);
    return async (texts) => {
      const results = await translation.run(texts, currentTopic());
      return results.map((result) => result.text);
    };
  };

  const turnOff = (message = '') => {
    attempt++;
    starting = false;
    exclusive.release();
    const active = dub;
    dub = null;
    active?.stop();
    preview.play(pausedVideo);
    pausedVideo = null;
    overlay.setActive(false);
    setStatus(message);
  };

  const turnOn = async () => {
    const id = ++attempt;
    const cancelled = () => id !== attempt;
    const video = findVideo();
    starting = true;
    exclusive.claim();
    overlay.setActive(true);
    setStatus('Hazırlanıyor…');
    pausedVideo = video.paused ? null : video;
    video.pause();
    try {
      const file = await waitForCaption();
      const segments = UD.mergeCues(await UD.captions.load(file));
      if (!segments.length) throw new Error('Altyazı dosyası boş.');
      if (cancelled()) return;
      const translate = await openTranslate(file.lang);
      if (cancelled()) return;
      setStatus('Ses modeli yükleniyor…');
      const { backend } = await UD.tts.load();
      if (cancelled()) return;
      console.log(`[UD] ${segments.length} cümle, motor: ${backend}`);
      starting = false;
      pausedVideo = null; // Bundan sonra videoyu dublaj yönetir.
      dub = UD.createDub({
        video,
        segments,
        settings,
        translate,
        onStatus: setStatus,
        onStop: (error) => {
          if (dub) turnOff(error?.message);
        },
      });
      preview.attach(dub);
    } catch (error) {
      if (cancelled()) return;
      console.error('[UD]', error);
      turnOff(error.message);
    }
  };

  const overlay = UD.createOverlay(() => {
    if (dub || starting) turnOff();
    else turnOn();
  });

  const loadSettings = async () => {
    settings = UD.normalizeSettings(await chrome.storage.local.get(['gender', 'number', 'level']));
    dub?.setSettings(settings);
  };
  chrome.storage.onChanged.addListener(loadSettings);
  loadSettings();

  chrome.runtime.onMessage.addListener((request, _sender, respond) => {
    if (request?.type !== 'ud-status') return;
    respond(UD.dubState({ lecture: Boolean(UD.lectureId()), starting, active: Boolean(dub), message }));
  });

  chrome.runtime.onConnect.addListener((port) => {
    if (port.name === 'ud-preview') preview.connect(port);
  });

  document.addEventListener('fullscreenchange', () => overlay.place(lecture ? findVideo() : null));

  // Udemy ders değişiminde sayfayı yenilemez.
  setInterval(() => {
    const id = UD.lectureId();
    if (id !== lecture) {
      lecture = id;
      UD.captions.lectureChanged();
      turnOff();
    }
    overlay.place(lecture ? findVideo() : null);
  }, 250);
})();
