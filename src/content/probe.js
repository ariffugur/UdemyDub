// Faz 0 tanılama: hiçbir şeyi değiştirmez, konsola rapor yazar.
(() => {
  const translatorStatus = async () => {
    if (!('Translator' in globalThis)) return 'API yok';
    try {
      return await Translator.availability({ sourceLanguage: 'en', targetLanguage: 'tr' });
    } catch (error) {
      return `hata: ${error.message}`;
    }
  };

  // Oynatıcının yüklediği altyazı dosyaları. Adresteki sorgu imza taşıyabilir, rapora yazılmaz.
  // Tarayıcının kaynak listesi 250 kayıtta dolar; gözlemci sonraki istekleri de yakalar.
  const captionFiles = new Set();
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const url = new URL(entry.name);
      if (/\.(vtt|srt)$/i.test(url.pathname)) captionFiles.add(url.origin + url.pathname);
    }
  }).observe({ type: 'resource', buffered: true });

  const report = async (video) => {
    const result = {
      tarayici: navigator.userAgentData?.brands.map((b) => `${b.brand} ${b.version}`) ?? null,
      sayfa: location.pathname,
      videoSuresi: Math.round(video.duration),
      altyaziIzleri: [...video.textTracks].map((track) => ({
        dil: track.language,
        tur: track.kind,
        mod: track.mode,
        satirSayisi: track.cues?.length ?? null,
        // Videonun sonuna yakınsa altyazının tamamı önceden biliniyor demektir.
        sonSatir: track.cues?.length ? Math.round(track.cues[track.cues.length - 1].endTime) : null,
      })),
      altyaziDosyalari: [...captionFiles],
      ceviriEnTr: await translatorStatus(),
      webgpu: 'gpu' in navigator,
    };
    console.log(`[UD] Tanılama raporu\n${JSON.stringify(result, null, 2)}`);
  };

  // Udemy ders değişiminde sayfayı yenilemez; adres değiştikçe yeniden ölç.
  let reportedPath = null;
  setInterval(() => {
    const video = document.querySelector('video');
    if (!video || video.currentTime < 5 || reportedPath === location.pathname) return;
    reportedPath = location.pathname;
    report(video).catch((error) => console.error('[UD] Tanılama hatası', error));
  }, 1000);
})();
