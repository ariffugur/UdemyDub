// Oynatıcının yüklediği altyazı dosyasını yakalar ve ister.
(() => {
  const UD = (globalThis.UD ??= {});

  // Ders değişimi yoklamayla görüldüğü için dosya biraz daha erken istenmiş olabilir.
  const CHANGE_MARGIN = 1000;
  const files = [];
  let since = 0;

  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const file = UD.captionFromUrl(entry.name);
      if (file) files.push({ ...file, time: entry.startTime });
    }
  }).observe({ type: 'resource', buffered: true });

  UD.captions = {
    /** Ders değişince çağrılır; önceki dersin dosyaları artık seçilmez. */
    lectureChanged: () => (since = performance.now() - CHANGE_MARGIN),

    current: (langs) => UD.pickCaption(files, { since, langs }),

    /** Adres imza taşıyabilir; hata iletisine ve konsola yazılmaz. */
    load: async (file) => {
      let response;
      try {
        response = await fetch(file.url);
      } catch {
        throw new Error('Altyazı dosyası alınamadı (CORS veya ağ engeli).');
      }
      if (!response.ok) {
        throw new Error(`Altyazı dosyası alınamadı (HTTP ${response.status}). Sayfayı yenile.`);
      }
      return UD.parseVtt(await response.text());
    },
  };
})();
