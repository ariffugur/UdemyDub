// Yanıtsız kalan işi sonsuza dek beklememek için süre sınırı. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  /** Süre dolunca `timedOut: true` taşıyan bir hatayla reddeder; iş arkada sürebilir. */
  UD.withTimeout = (promise, ms, message) => {
    let timer;
    const limit = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error(message), { timedOut: true })), ms);
    });
    return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
  };
})();
