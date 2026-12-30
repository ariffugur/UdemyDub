// Tempo, video bekletme ve tampon kararları. Saf mantık; süreler saniyedir.
(() => {
  const UD = (globalThis.UD ??= {});

  /**
   * Cümlenin temposunu ve gerekirse videonun ne kadar bekleyeceğini hesaplar.
   * @param {object} input
   * @param {number} input.start cümlenin videodaki başlangıcı
   * @param {number} input.nextStart sonraki cümlenin başlangıcı (yoksa Infinity)
   * @param {number} input.naturalDuration tempo 1 iken sesin süresi
   * @param {number} [input.playbackRate] video hızı
   * @param {number} [input.maxTempo] doğallık sınırı
   * @param {number} [input.gap] cümleler arasındaki en kısa sessizlik
   */
  UD.planSegment = ({
    start,
    nextStart,
    naturalDuration,
    playbackRate = 1,
    maxTempo = 1.25,
    gap = 0.1,
  }) => {
    const available = Math.max(0, (nextStart - start) / playbackRate - gap);
    const tempo = Math.min(maxTempo, Math.max(1, naturalDuration / available));
    const duration = naturalDuration / tempo;
    return { tempo, duration, hold: Math.max(0, duration - available) };
  };

  /**
   * Oynatma konumundan itibaren kesintisiz hazır olan sesin nereye kadar uzandığını verir.
   * Dönen değer, sesi hazır olmayan ilk cümlenin başlangıcıdır; hepsi hazırsa Infinity.
   * @param {{start: number, end: number, ready: boolean}[]} segments başlangıca göre sıralı
   */
  UD.readyUntil = (segments, position) =>
    segments.find((segment) => segment.end > position && !segment.ready)?.start ?? Infinity;
})();
