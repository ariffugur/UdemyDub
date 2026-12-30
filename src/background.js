// Ses motorunun yaşadığı offscreen belgesini açar. Model burada çalışmaz: service worker kapanabilir.
let creating = null;

async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen
    .createDocument({
      url: 'src/tts/offscreen.html',
      reasons: ['WORKERS'],
      justification: 'Türkçe ses modelini cihazda yüklü tutmak ve çalıştırmak.',
    })
    .finally(() => (creating = null));
  await creating;
}

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message?.target !== 'ud-background') return;
  ensureOffscreen().then(
    () => respond({ ok: true }),
    (error) => respond({ error: error.message })
  );
  return true;
});
