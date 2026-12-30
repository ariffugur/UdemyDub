// Udemy altyazı dosyasını seçer ve ayrıştırır. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  /** @returns {{url: string, lang: string | null} | null} altyazı değilse null */
  UD.captionFromUrl = (address) => {
    const { hostname, pathname } = new URL(address);
    if (!hostname.endsWith('.udemycdn.com') || !/\.vtt$/i.test(pathname)) return null;
    if (/thumb-sprites/i.test(pathname)) return null; // Zaman çubuğundaki küçük resimler.
    const code = pathname.match(/\/([a-z]{2,3})[_-][A-Za-z]{2,4}\//);
    return { url: address, lang: code ? code[1] : null };
  };

  /**
   * Bu derste yüklenen en yeni dosyayı verir; `langs` öncelik sırasıdır.
   * @param {{url: string, lang: string | null, time: number}[]} files
   */
  UD.pickCaption = (files, { since, langs }) => {
    const recent = files.filter((file) => file.time >= since).sort((a, b) => b.time - a.time);
    for (const lang of langs) {
      const match = recent.find((file) => file.lang === lang);
      if (match) return match;
    }
    return recent[0] ?? null;
  };

  const ENTITIES = { amp: '&', lt: '<', gt: '>', nbsp: ' ', quot: '"', '#39': "'", lrm: '', rlm: '' };
  const decode = (text) =>
    text.replace(/&(#39|[a-z]+);/g, (whole, name) => ENTITIES[name] ?? whole);

  const seconds = (stamp) => stamp.split(':').reduce((total, part) => total * 60 + Number(part), 0);
  const TIMING = /^\s*((?:\d+:)?\d+:\d+\.\d+)\s+-->\s+((?:\d+:)?\d+:\d+\.\d+)/;

  /** @returns {{start: number, end: number, text: string}[]} başlangıca göre sıralı */
  UD.parseVtt = (source) => {
    const cues = [];
    for (const block of source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n{2,}/)) {
      const lines = block.split('\n');
      const index = lines.findIndex((line) => TIMING.test(line));
      if (index < 0) continue;
      const [, start, end] = lines[index].match(TIMING);
      const text = decode(lines.slice(index + 1).join('\n')).trim();
      if (text) cues.push({ start: seconds(start), end: seconds(end), text });
    }
    return cues.sort((a, b) => a.start - b.start);
  };
})();
