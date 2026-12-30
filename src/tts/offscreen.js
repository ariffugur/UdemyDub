// Modeli yüklü tutar, sayfadan gelen ses isteklerini işler.
let enginePromise = null;

const getEngine = () =>
  (enginePromise ??= import('./engine.js')
    .then(({ createEngine }) => createEngine())
    .catch((error) => {
      enginePromise = null; // Kurulumdan sonra yeniden denenebilsin.
      throw error;
    }));

const handlers = {
  load: async () => ({ backend: (await getEngine()).backend }),

  predict: async ({ text, voice }) => ({
    duration: await (await getEngine()).predictDuration(text, voice),
  }),

  synthesize: async ({ text, voice, tempo }) => {
    const engine = await getEngine();
    const samples = await engine.synthesize(text, voice, { tempo });
    return {
      sampleRate: engine.sampleRate,
      pcm: UD.encodePcm16(UD.trimSilence(samples, engine.sampleRate)),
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
