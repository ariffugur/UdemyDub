// Kullanıcı ayarları: varsayılanlar ve doğrulama. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  UD.normalizeSettings = ({ gender, number, level } = {}) => ({
    gender: gender === 'male' ? 'male' : 'female',
    number: [1, 2, 3, 4, 5].includes(number) ? number : 1,
    // Cümle okunurken orijinal sesin, kullanıcının düzeyine oranı (%).
    level: Number.isFinite(level) ? Math.min(100, Math.max(0, Math.round(level))) : 15,
  });

  UD.voiceId = ({ gender, number }) => `${gender === 'male' ? 'M' : 'F'}${number}`;
})();
