// Parçaları bağlar: ders takibi, Dublaj düğmesi, ayarlar.
(() => {
  const UD = globalThis.UD;
  const CAPTION_WAIT = 3000; // ms

  let settings = UD.normalizeSettings();
  let dub = null;
  let attempt = 0; // Kapatma veya ders değişimi, süren başlatmayı geçersiz kılar.
  let starting = false;
  let pausedVideo = null; // Başlatırken bizim durdurduğumuz video.
  let lecture = UD.lectureId();

  const findVideo = () => document.querySelector(UD.selectors.video);
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const waitForCaption = async () => {
    const deadline = performance.now() + CAPTION_WAIT;
    let file;
    while (!(file = UD.captions.current('tr')) && performance.now() < deadline) await sleep(200);
    if (!file) throw new Error('Altyazı bulunamadı. Oynatıcıdan Türkçe altyazıyı aç, yeniden dene.');
    if (file.lang !== 'tr') {
      throw new Error('Yüklenen altyazı Türkçe değil. Oynatıcıdan Türkçe altyazıyı seç.');
    }
    return file;
  };

  const turnOff = (message = '') => {
    attempt++;
    starting = false;
    const active = dub;
    dub = null;
    active?.stop();
    if (pausedVideo?.isConnected) pausedVideo.play().catch(() => {});
    pausedVideo = null;
    overlay.setActive(false);
    overlay.setStatus(message);
  };

  const turnOn = async () => {
    const id = ++attempt;
    const cancelled = () => id !== attempt;
    const video = findVideo();
    starting = true;
    overlay.setActive(true);
    overlay.setStatus('Hazırlanıyor…');
    pausedVideo = video.paused ? null : video;
    video.pause();
    try {
      const file = await waitForCaption();
      const segments = UD.mergeCues(await UD.captions.load(file));
      if (!segments.length) throw new Error('Altyazı dosyası boş.');
      if (cancelled()) return;
      overlay.setStatus('Ses modeli yükleniyor…');
      const { backend } = await UD.tts.load();
      if (cancelled()) return;
      console.log(`[UD] ${segments.length} cümle, motor: ${backend}`);
      starting = false;
      pausedVideo = null; // Bundan sonra videoyu dublaj yönetir.
      dub = UD.createDub({
        video,
        segments,
        settings,
        onStatus: overlay.setStatus,
        onStop: (error) => {
          if (dub) turnOff(error?.message);
        },
      });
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
    settings = UD.normalizeSettings(await chrome.storage.local.get(['gender', 'number', 'speed']));
    dub?.setSettings(settings);
  };
  chrome.storage.onChanged.addListener(loadSettings);
  loadSettings();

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
