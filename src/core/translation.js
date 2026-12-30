// Çeviri akışı: terim koruma, denetim, işaretsiz yeniden çeviri ve önbellek. Motor dışarıdan verilir.
(() => {
  const UD = (globalThis.UD ??= {});

  /** Modelin başa eklediği konuşma çizgilerini siler; eksi sayıya dokunmaz. */
  UD.cleanTranslation = (text) => text.trim().replace(/^(?:[-–—]+(?!\d)\s*)+/, '');

  /**
   * @param {{name: string, translate: (texts: string[]) => Promise<string[]>}} engine
   */
  UD.createTranslation = (engine) => {
    const cache = new Map(); // Konu ve cümle > sonuç.

    const translateNew = async (texts, topic) => {
      const sources = texts.map(UD.plainGreeting);
      const guarded = sources.map((text) => UD.protectTerms(text, topic));
      const first = await engine.translate(guarded.map((item) => item.text));
      const results = guarded.map(({ items }, i) => ({
        text: UD.restoreTerms(UD.cleanTranslation(first[i]), items),
        terms: items.length,
        fallback: false,
      }));

      // İşareti bozulan cümle eksik kelimeyle okunmasın: korumasız yeniden çevrilir.
      const broken = results.flatMap((result, i) => (result.terms && !result.text ? [i] : []));
      if (broken.length) {
        const second = await engine.translate(broken.map((i) => sources[i]));
        broken.forEach((i, k) => {
          results[i].text = UD.cleanTranslation(second[k]);
          results[i].fallback = true;
        });
      }
      const empty = results.findIndex((result) => !result.text);
      if (empty >= 0) throw new Error(`Bir cümle çevrilemedi (${engine.name}).`);
      if (topic === 'guitar') {
        results.forEach((result, i) => (result.text = UD.fixPlaying(texts[i], result.text)));
      }
      return results;
    };

    return {
      name: engine.name,

      /** Sözlüksüz çeviri; karşılaştırma için. */
      plain: async (texts) => (await engine.translate(texts)).map(UD.cleanTranslation),

      /** @returns {Promise<{text: string, terms: number, fallback: boolean}[]>} aynı sırada */
      run: async (texts, topic) => {
        const key = (text) => `${topic}\n${text}`;
        const missing = [...new Set(texts)].filter((text) => !cache.has(key(text)));
        if (missing.length) {
          const results = await translateNew(missing, topic);
          missing.forEach((text, i) => cache.set(key(text), results[i]));
        }
        return texts.map((text) => cache.get(key(text)));
      },
    };
  };
})();
