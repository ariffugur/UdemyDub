// Üretilmiş sesi perdesini değiştirmeden hızlandırır (WSOLA). Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  const FRAME = 0.03; // sn
  const SEARCH = 0.0125; // sn; 40 Hz'e kadar bir perde periyodunu kapsar.
  const STRIDE = 8; // Kaba aramada örnek atlama.

  // Dalga biçimi en iyi örtüşen kaydırmayı normalize ilintiyle bulur.
  const bestShift = (input, template, target, from, to, step, length) => {
    let best = from;
    let bestScore = -Infinity;
    for (let shift = from; shift <= to; shift += step) {
      let dot = 0;
      let energy = 1e-9;
      for (let i = 0; i < length; i += STRIDE / 2) {
        const value = input[target + shift + i];
        dot += value * input[template + i];
        energy += value * value;
      }
      const score = dot / Math.sqrt(energy);
      if (score > bestScore) {
        bestScore = score;
        best = shift;
      }
    }
    return best;
  };

  /**
   * @param {Float32Array} samples
   * @param {number} factor 1'den büyükse ses bu oranda kısalır
   */
  UD.stretch = (samples, sampleRate, factor) => {
    const hop = Math.round((FRAME * sampleRate) / 2);
    const frame = hop * 2;
    if (factor <= 1.001 || samples.length <= frame * 2) return samples;

    const search = Math.round(SEARCH * sampleRate);
    const pad = frame + search;
    const input = new Float32Array(samples.length + pad * 2);
    input.set(samples, pad);

    // Yarı örtüşen Hann pencerelerinin toplamı her noktada 1'dir.
    const window = Float32Array.from({ length: frame }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / frame));
    const length = Math.round(samples.length / factor);
    const output = new Float32Array(length + frame * 2);
    const last = input.length - frame - hop;

    // İlk pencere yarım çerçeve erken başlar; böylece cümlenin ilk sesi zayıflamaz.
    let position = pad - hop;
    for (let out = 0; out < length + hop; out += hop) {
      if (out > 0) {
        const target = Math.min(last - search, Math.round(pad - hop + out * factor));
        const template = Math.min(last, position + hop); // Önceki pencerenin doğal devamı.
        const coarse = bestShift(input, template, target, -search, search, STRIDE, hop);
        const from = Math.max(-search, coarse - STRIDE);
        const to = Math.min(search, coarse + STRIDE);
        position = target + bestShift(input, template, target, from, to, 1, hop);
      }
      for (let i = 0; i < frame; i++) output[out + i] += input[position + i] * window[i];
    }
    return output.slice(hop, hop + length);
  };
})();
