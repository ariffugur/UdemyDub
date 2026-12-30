// Üretilen sesin başındaki ve sonundaki sessizliği kırpar. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  /**
   * Baştaki sessizlik kırpılmazsa ses, zamanında başlasa bile geç duyulur.
   * @param {Float32Array} samples
   */
  UD.trimSilence = (samples, sampleRate, { threshold = 0.01, padding = 0.02 } = {}) => {
    let first = 0;
    let last = samples.length - 1;
    while (first <= last && Math.abs(samples[first]) < threshold) first++;
    while (last > first && Math.abs(samples[last]) < threshold) last--;
    if (first > last) return samples.slice(0, 0);

    // Yumuşak başlayan ünsüzler kesilmesin diye küçük bir pay bırakılır.
    const pad = Math.round(padding * sampleRate);
    return samples.slice(Math.max(0, first - pad), Math.min(samples.length, last + 1 + pad));
  };
})();
