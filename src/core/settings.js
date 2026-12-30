// Kullanıcı ayarları: varsayılanlar ve doğrulama. Saf mantık.
(() => {
  const UD = (globalThis.UD ??= {});

  // "auto": konu kurs başlığından tahmin edilir.
  UD.TOPIC_CHOICES = ['auto', 'general', 'guitar', 'software'];

  UD.normalizeSettings = ({ gender, number, topic } = {}) => ({
    gender: gender === 'male' ? 'male' : 'female',
    number: [1, 2, 3, 4, 5].includes(number) ? number : 1,
    topic: UD.TOPIC_CHOICES.includes(topic) ? topic : 'auto',
  });

  UD.voiceId = ({ gender, number }) => `${gender === 'male' ? 'M' : 'F'}${number}`;
})();
