// Tempo, video bekletme ve tampon kararları. Saf mantık; süreler saniyedir.
(() => {
  const UD = (globalThis.UD ??= {});

  /** Toplam tempo sınırı; bunun üstünde video cümleyi bekler. */
  UD.MAX_TEMPO = 1.9;

  // Tek kelimelik cümle bundan kısa olunca anlaşılmıyor (sn, ölçüldü).
  const MIN_DURATION = 0.35;

  /**
   * Cümlenin temposunu ve gerekirse videonun ne kadar bekleyeceğini hesaplar.
   * @param {object} input
   * @param {number} input.start cümlenin videodaki başlangıcı
   * @param {number} input.nextStart sonraki cümlenin başlangıcı (yoksa Infinity)
   * @param {number} input.naturalDuration tempo 1 iken konuşmanın süresi
   * @param {number} [input.playbackRate] video hızı; temel tempo budur
   * @param {number} [input.maxBoost] cümle sığmazsa tempoya en fazla bu kat eklenir
   * @param {number} [input.maxTempo] toplam sınır
   * @param {number} [input.gap] cümleler arasındaki en kısa sessizlik
   */
  UD.planSegment = ({
    start,
    nextStart,
    naturalDuration,
    playbackRate = 1,
    maxBoost = 1.25,
    maxTempo = UD.MAX_TEMPO,
    gap = 0.1,
  }) => {
    const available = Math.max(0, (nextStart - start) / playbackRate - gap);
    const base = Math.max(1, playbackRate); // Yavaş videoda ses yavaşlamaz.
    const limit = Math.min(maxTempo, base * maxBoost, Math.max(1, naturalDuration / MIN_DURATION));
    const tempo = Math.min(limit, Math.max(base, naturalDuration / available));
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

  /** Sesi bellekte tutulmaya değmeyecek kadar geride veya ileride mi? `ahead` üretim ufkudur. */
  UD.isDistant = (segment, position, ahead, behind = 60) =>
    segment.end < position - behind || segment.start > position + ahead;

  /** Konumdaki, yoksa sonraki cümlenin sırası; hepsi geçtiyse dizinin uzunluğu. */
  UD.segmentAt = (segments, position) => {
    const index = segments.findIndex((segment) => segment.end > position);
    return index < 0 ? segments.length : index;
  };
})();
