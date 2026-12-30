// Modelleri yüklü tutar, sayfadan gelen ses ve çeviri isteklerini işler.
const documentId = crypto.randomUUID(); // İstemci, belgenin yenilenip yenilenmediğini bundan anlar.
let enginePromise = null;
let translatorPromise = null;

const getEngine = () =>
  (enginePromise ??= import('./engine.js')
    .then(({ createEngine }) => createEngine())
    .catch((error) => {
      enginePromise = null; // Kurulumdan sonra yeniden denenebilsin.
      throw error;
    }));

const getTranslator = () =>
  (translatorPromise ??= import('./bergamot.js')
    .then(({ createTranslator }) => createTranslator())
    .catch((error) => {
      translatorPromise = null;
      throw error;
    }));

const handlers = {
  translate: async ({ texts }) => ({ texts: await (await getTranslator()).translate(texts) }),

  load: async () => ({ backend: (await getEngine()).backend, documentId }),

  predict: async ({ text, voice }) => ({
    duration: await (await getEngine()).predictDuration(text, voice),
  }),

  synthesize: async ({ text, voice, tempo }) => {
    const engine = await getEngine();
    const samples = await engine.synthesize(text, voice, { tempo });
    return {
      sampleRate: engine.sampleRate,
      pcm: UD.encodePcm16(samples),
    };
  },
};

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message?.target !== 'ud-tts') return;
  handlers[message.type](message).then(respond, (error) => {
    console.error('[UD]', error);
    respond({ error: error.message });
  });
  return true;
});
