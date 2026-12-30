// Çeviri motorunu seçer. Motor değiştirmek için ENGINES listesini düzenlemek yeterlidir.
(() => {
  const UD = (globalThis.UD ??= {});

  const PAIR = { sourceLanguage: 'en', targetLanguage: 'tr' };

  // Tarayıcının yerleşik çevirisi. Model indirecekse kullanıcı tıklaması ister.
  const browserEngine = {
    name: 'Translator API (tarayıcı)',
    available: async () =>
      'Translator' in globalThis && (await Translator.availability(PAIR)) !== 'unavailable',
    create: async (onProgress) => {
      const translator = await Translator.create({
        ...PAIR,
        monitor: (monitor) =>
          monitor.addEventListener('downloadprogress', (event) =>
            onProgress(`Çeviri modeli indiriliyor… %${Math.round(event.loaded * 100)}`)
          ),
      });
      return async (texts) => {
        const results = [];
        for (const text of texts) results.push(await translator.translate(text));
        return results;
      };
    },
  };

  // Offscreen belgesinde çalışan yerel motor; modeli kurulumda iner.
  const localEngine = {
    name: 'Bergamot (yerel)',
    available: async () => true,
    create: async () => {
      await UD.tts.translate(['Ready.']);
      return (texts) => UD.tts.translate(texts);
    },
  };

  const ENGINES = [browserEngine, localEngine];

  let current = null;

  /** İlk çalışan motoru açar; motor ve önbellek sayfa açık kaldıkça korunur. */
  UD.openTranslation = async (onProgress = () => {}) => {
    if (current) return current;
    let lastError;
    for (const engine of ENGINES) {
      try {
        if (!(await engine.available())) continue;
        const translate = await engine.create(onProgress);
        current = UD.createTranslation({ name: engine.name, translate });
        return current;
      } catch (error) {
        console.warn(`[UD] ${engine.name} açılamadı`, error);
        lastError = error;
      }
    }
    throw new Error(`Çeviri başlatılamadı: ${lastError?.message ?? 'uygun motor yok'}`);
  };
})();
