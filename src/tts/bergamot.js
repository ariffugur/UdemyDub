// Yerel İngilizce > Türkçe çeviri (Bergamot). Yalnızca eklenti sayfalarında çalışır (ES modülü).
// Paketin translator.js dosyası modeli uzak sunucudan aradığı için worker'la doğrudan konuşulur.
const PAIR = { from: 'en', to: 'tr' };

// Ölçüldü: hızlı ayar (kısa sözcük listesi, tek yollu arama) ekleri bozuyor ve sonucu
// birlikte çevrilen cümlelere göre değiştiriyor. Bu ayar cümle başına ~85 ms sürer.
const CONFIG = { 'beam-size': '2', 'skip-cost': 'false' };

const url = (path) => new URL(`../../${path}`, import.meta.url).href;

async function loadFile(name) {
  const response = await fetch(url(`assets/bergamot/${name}`));
  if (!response.ok) throw new Error(`Çeviri modeli eksik: ${name}`);
  return response.arrayBuffer();
}

export async function createTranslator() {
  const worker = new Worker(url('vendor/bergamot/translator-worker.js'));
  const waiting = new Map();
  let lastId = 0;

  const rejectAll = (error) => {
    for (const { reject } of waiting.values()) reject(error);
    waiting.clear();
  };
  worker.onmessage = ({ data }) => {
    const { resolve, reject } = waiting.get(data.id) ?? {};
    waiting.delete(data.id);
    if (data.error) reject?.(new Error(data.error.message));
    else resolve?.(data.result);
  };
  worker.onerror = (event) => rejectAll(new Error(event.message || 'Çeviri motoru yüklenemedi.'));

  const call = (name, ...args) =>
    new Promise((resolve, reject) => {
      const id = ++lastId;
      waiting.set(id, { resolve, reject });
      worker.postMessage({ id, name, args });
    });

  try {
    const [model, vocab] = await Promise.all(['model.bin', 'vocab.spm'].map(loadFile));
    await call('initialize', {});
    await call('loadTranslationModel', PAIR, {
      model,
      vocabs: [vocab],
      shortlist: new ArrayBuffer(0),
      config: CONFIG,
    });
  } catch (error) {
    worker.terminate();
    throw error;
  }

  return {
    /** @param {string[]} texts @returns {Promise<string[]>} aynı sırada çeviriler */
    translate: async (texts) => {
      const results = await call('translate', {
        models: [PAIR],
        texts: texts.map((text) => ({ text, html: false })),
      });
      return results.map((result) => result.target.text.trim());
    },
  };
}
