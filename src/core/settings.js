// Kullanıcı ayarları: varsayılanlar ve doğrulama. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  UD.normalizeSettings = ({ gender, number } = {}) => ({
    gender: gender === 'male' ? 'male' : 'female',
    number: [1, 2, 3, 4, 5].includes(number) ? number : 1,
  });

  UD.voiceId = ({ gender, number }) => `${gender === 'male' ? 'M' : 'F'}${number}`;
})();
