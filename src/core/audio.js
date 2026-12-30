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

  // Model, hız ne olursa olsun cümlenin başına ve sonuna toplam bu kadar sessizlik koyar.
  const EDGE_SILENCE = 0.9;
  // Bundan kısa konuşma sıkıştırılınca heceler yutulur.
  const MIN_SPEECH = 0.6;

  /** Modelin verdiği toplam sürenin konuşmaya düşen bölümü (sn). */
  UD.speechDuration = (total) => total - Math.min(EDGE_SILENCE, total * 0.6);

  /**
   * Konuşmayı `tempo` kat hızlandırmak için modele verilecek hız çarpanı.
   * Tempo doğrudan verilirse sessizlik kısalmaz, bütün sıkışma konuşmaya biner ve kelimeler yutulur.
   */
  UD.modelSpeed = (total, tempo) => {
    const speech = UD.speechDuration(total);
    const target = Math.max(speech / tempo, Math.min(speech, MIN_SPEECH));
    return total / (total - speech + target);
  };

  // chrome.runtime mesajları ArrayBuffer taşımaz; ses 16 bit base64 olarak gider.
  UD.encodePcm16 = (samples) => {
    const bytes = new Uint8Array(samples.length * 2);
    const view = new DataView(bytes.buffer);
    samples.forEach((value, i) =>
      view.setInt16(i * 2, Math.round(Math.max(-1, Math.min(1, value)) * 32767), true)
    );
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  };

  UD.decodePcm16 = (base64) => {
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    return Float32Array.from({ length: bytes.length / 2 }, (_, i) => view.getInt16(i * 2, true) / 32767);
  };
})();
