// Offscreen belgesindeki ses motoruna istek gönderir.
(() => {
  const UD = (globalThis.UD ??= {});

  const send = async (message) => {
    // Eklenti yenilendiyse açık sayfadaki eski kod artık konuşamaz.
    if (!chrome.runtime?.id) throw new Error('Eklenti yenilenmiş. Bu sayfayı da yenile.');
    const reply = await chrome.runtime.sendMessage(message);
    if (!reply) throw new Error('Ses motoru yanıt vermedi.');
    if (reply.error) throw new Error(reply.error);
    return reply;
  };

  const request = async (type, data) => {
    await send({ target: 'ud-background' });
    return send({ target: 'ud-tts', type, ...data });
  };

  UD.tts = {
    load: () => request('load'),
    predict: async (text, voice) => (await request('predict', { text, voice })).duration,
    translate: async (texts) => (await request('translate', { texts })).texts,
    synthesize: async (text, voice, tempo) => {
      const { pcm, sampleRate } = await request('synthesize', { text, voice, tempo });
      return { samples: UD.decodePcm16(pcm), sampleRate };
    },
  };
})();
