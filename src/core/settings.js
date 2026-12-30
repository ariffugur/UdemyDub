// Kullanıcı ayarları: varsayılanlar ve doğrulama. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  UD.SPEED = { min: 1, max: 1.35 };

  UD.normalizeSettings = ({ gender, number, speed } = {}) => ({
    gender: gender === 'male' ? 'male' : 'female',
    number: [1, 2, 3, 4, 5].includes(number) ? number : 1,
    speed: Number.isFinite(speed) ? Math.min(UD.SPEED.max, Math.max(UD.SPEED.min, speed)) : 1,
  });

  UD.voiceId = ({ gender, number }) => `${gender === 'male' ? 'M' : 'F'}${number}`;
})();
