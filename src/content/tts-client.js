// Offscreen belgesindeki ses ve çeviri motoruna istek gönderir. Belge yanıt vermezse onu yeniden kurar.
(() => {
  const UD = (globalThis.UD ??= {});

  // Yanıt sınırları (ms). Ölçülen: üretim ~0,5 sn, 6 cümle çeviri ~0,9 sn, model yükleme ~12 sn.
  const LIMITS = {
    webgpu: { predict: 10_000, synthesize: 10_000 },
    wasm: { predict: 30_000, synthesize: 40_000 }, // İşlemcide üretim çok daha yavaş olabilir.
  };
  const LOAD_LIMIT = 120_000; // İlk yükleme yavaş diskte uzun sürebilir.
  const RELOAD_LIMIT = 30_000; // Toparlanırken video bekler; daha kısa tutulur.
  const RESET_LIMIT = 10_000;
  const STATUS_LIMIT = 2_000;
  const SLOW = 5_000; // Süresi dolmamış bir istek bundan uzun sürüyorsa motor yavaştır.
  const TRANSLATE_LIMIT = 15_000;
  const RESTART_GAP = 60_000; // Bundan sık yeniden kurmak gerekiyorsa sorun kalıcıdır.
  const GIVE_UP = 'Ses motoru yanıt vermiyor. Dublaj kapatıldı; yeniden denemek için düğmeye bas.';

  let backend = 'wasm'; // Motor bildirene kadar uzun sınır geçerli.
  let documentId = null; // Modelin yüklü olduğu bilinen belge.
  let generation = 0; // Belge her yeniden kurulduğunda artar.
  let restarting = null;
  let lastRestart = -Infinity;
  const pending = new Set(); // Yanıt bekleyen istekler: { since, limit }.

  const limitOf = (type) => {
    if (type === 'load') return LOAD_LIMIT;
    return type === 'translate' ? TRANSLATE_LIMIT : LIMITS[backend][type];
  };

  const send = async (message) => {
    // Eklenti yenilendiyse açık sayfadaki eski kod artık konuşamaz.
    if (!chrome.runtime?.id) {
      throw Object.assign(new Error('Eklenti yenilenmiş. Bu sayfayı da yenile.'), { final: true });
    }
    const reply = await chrome.runtime.sendMessage(message);
    if (!reply) throw new Error('Ses motoru yanıt vermedi.');
    if (reply.error) throw Object.assign(new Error(reply.error), { engine: true });
    return reply;
  };

  const attempt = (type, data, limit = limitOf(type)) => {
    const item = { since: Date.now(), limit };
    pending.add(item);
    return UD.withTimeout(
      send({ target: 'ud-background' }).then(() => send({ target: 'ud-tts', type, ...data })),
      limit,
      `${type} isteği ${limit / 1000} sn içinde yanıt vermedi`
    ).finally(() => pending.delete(item));
  };

  const reset = () =>
    UD.withTimeout(send({ target: 'ud-background', type: 'reset' }), RESET_LIMIT, 'Belge kapatılamadı');

  const reload = async () => {
    const reply = await attempt('load', {}, RELOAD_LIMIT);
    const fresh = reply.documentId !== documentId;
    ({ backend, documentId } = reply);
    return fresh;
  };

  // Belge kapatılınca kendi konsolu da gider; o yüzden durumu önce sayfaya yazılır.
  const report = async () => {
    const status = await UD.withTimeout(send({ target: 'ud-tts', type: 'status' }), STATUS_LIMIT, 'belge yanıt vermedi')
      .catch((error) => error.message);
    console.warn(`[UD] Motor durumu (${backend}): ${JSON.stringify(status)}`);
  };

  // "message channel closed" iki durumda gelir: belge kapanmıştır (başka bir sekme yeniden kurmuş
  // olabilir) ya da açıktır ama motoru kilitlidir. Aynı belge yanıt veriyorsa kilitli sayılır.
  const restart = async (type, error) => {
    const started = Date.now();
    console.warn(`[UD] Ses motoru toparlanıyor (${type}): ${error.message}`);
    await report();
    if (error.timedOut || error.engine || !(await reload())) {
      await reset();
      await reload();
    }
    console.warn(`[UD] Ses motoru yeniden kuruldu, ${((Date.now() - started) / 1000).toFixed(1)} sn`);
  };

  const giveUp = (error) => {
    console.warn(`[UD] Ses motoru toparlanamadı: ${error.message}`);
    // Bozuk belge kalmasın; sonraki deneme temiz başlar.
    reset().catch(() => {});
    return Object.assign(new Error(GIVE_UP), { final: true });
  };

  // Uyku veya arka plan yavaşlatması süre sınırını geç tetikler; bu, motorun takıldığını göstermez.
  const isStale = (error, started, type) => error.timedOut && Date.now() - started > limitOf(type) * 1.5 + 1000;

  // Ekran kartı uyku sonrası kaybolabilir: ses üretimi hata verirse belge bir kez yenilenir.
  const recoverable = (error, type) => !error.engine || type === 'predict' || type === 'synthesize';

  const request = async (type, data) => {
    let tries = 0;
    let excused = false;
    for (;;) {
      await restarting;
      const seen = generation;
      const started = Date.now();
      try {
        return await attempt(type, data);
      } catch (error) {
        if (error.final || !recoverable(error, type)) throw error;
        if (!excused && isStale(error, started, type)) {
          excused = true;
          continue;
        }
        // Bu sırada başka bir istek belgeyi yeniden kurduysa yalnızca yinelenir.
        const mine = seen === generation;
        if (tries++ > 0 || (mine && Date.now() - lastRestart < RESTART_GAP)) {
          throw error.engine ? error : giveUp(error);
        }
        if (!mine) continue;
        generation++;
        lastRestart = Date.now();
        restarting = restart(type, error)
          .catch((failure) => {
            throw failure.final ? failure : giveUp(failure);
          })
          .finally(() => (restarting = null));
        restarting.catch(() => {}); // Bekleyen istekler hatayı kendileri alır.
      }
    }
  };

  UD.tts = {
    /** Videoyu bekleten denetleyici için: motorun kendi süresi işlerken araya girilmesin. */
    state: () => {
      if (restarting) return 'restarting';
      const now = Date.now();
      const slow = [...pending].some(({ since, limit }) => now - since >= SLOW && now - since <= limit);
      return slow ? 'slow' : null;
    },
    load: async () => {
      const reply = await request('load');
      ({ backend, documentId } = reply);
      return reply;
    },
    predict: async (text, voice) => (await request('predict', { text, voice })).duration,
    translate: async (texts) => (await request('translate', { texts })).texts,
    synthesize: async (text, voice, tempo) => {
      const { pcm, sampleRate } = await request('synthesize', { text, voice, tempo });
      return { samples: UD.decodePcm16(pcm), sampleRate };
    },
  };
})();
