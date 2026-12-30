// Bölünmüş altyazı satırlarını tam cümleler hâlinde birleştirir. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  const DEFAULTS = { maxGap: 1.5, maxChars: 220 };
  const SENTENCE_END = /[.?!…]["'”’)\]]*$/;

  // Biçim etiketi, ses betimlemesi ([Music], ♪) ve konuşmacı işareti (-, >>) okunmaz.
  const clean = (text) =>
    text
      .replace(/<[^>]*>/g, '')
      .replace(/♪|(?<!\S)\[[^\]]*\](?!\S)/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^(?:>>|[-–—](?=\s))\s*/, '');

  /**
   * @param {{start: number, end: number, text: string}[]} cues
   * @returns {{start: number, end: number, text: string}[]}
   */
  UD.mergeCues = (cues, options = {}) => {
    const { maxGap, maxChars } = { ...DEFAULTS, ...options };
    const segments = [];
    let current = null;

    const flush = () => {
      if (current) segments.push(current);
      current = null;
    };

    for (const cue of cues) {
      const text = clean(cue.text);
      if (!text) continue;

      if (
        current &&
        (cue.start - current.end > maxGap ||
          current.text.length + 1 + text.length > maxChars)
      ) {
        flush();
      }

      if (current) {
        current.text += ` ${text}`;
        current.end = cue.end;
      } else {
        current = { start: cue.start, end: cue.end, text };
      }

      if (SENTENCE_END.test(current.text)) flush();
    }

    flush();
    return segments;
  };
})();
