// Motordan bağımsız kalıp düzeltmeleri. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  /** Model "Hey everyone" için "Hey herkes" diyor, "Hello everyone" için "Herkese merhaba". */
  UD.plainGreeting = (text) => text.replace(/^(?:hey|hi|hello),? (?:everyone|everybody)\b/i, 'Hello everyone');

  // "play around/with" ve oyun, video, rol gibi nesnelerde "oynamak" doğru olabilir.
  const PLAYING = /\bplay(?:s|ed|ing)?\b(?! (?:around|with)\b)/i;
  const NOT_MUSIC = /\b(?:games?|videos?|roles?|cards|play(?:s|ed|ing)? (?:around|with))\b/i;

  /** Gitar konusunda çalmak anlamındaki "oynamak" fiilini düzeltir; "oynatmak" değişmez. */
  UD.fixPlaying = (source, turkish) => {
    if (!PLAYING.test(source) || NOT_MUSIC.test(source)) return turkish;
    return turkish.replace(/(?<!\p{L})(o)yn(?:uyor|a(?!t)([nyr](?=\p{L})|r)?)/giu, (whole, first, link) => {
      const stem = first === 'O' ? 'Çal' : 'çal';
      if (/uyor$/i.test(whole)) return `${stem}ıyor`;
      // oynan- > çalın-, oynar > çalar, oynayın > çalın
      return stem + ({ n: 'ın', r: 'ar' }[link?.toLowerCase()] ?? '');
    });
  };
})();
