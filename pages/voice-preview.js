const $ = (id) => document.getElementById(id);
const playButton = $('play');
const status = $('status');
const tempo = $('tempo');

const NUMBERS = [1, 2, 3, 4, 5];
$('voices').innerHTML = NUMBERS.map(
  (n) => `<label><input type="radio" name="number" value="${n}" ${n === 1 ? 'checked' : ''} /> ${n}</label>`
).join('');

const checked = (name) => document.querySelector(`input[name="${name}"]:checked`).value;
tempo.addEventListener('input', () => ($('tempoValue').value = Number(tempo.value).toFixed(2)));

let enginePromise = null;
let context = null;
let source = null;

function getEngine() {
  enginePromise ??= import('../src/tts/engine.js')
    .then(({ createEngine }) =>
      createEngine(({ backend, current, total }) => {
        status.textContent = `Model yükleniyor (${backend}): ${current}/${total}`;
      })
    )
    .catch((error) => {
      enginePromise = null; // Kurulumdan sonra yeniden denenebilsin.
      throw error;
    });
  return enginePromise;
}

playButton.addEventListener('click', async () => {
  const text = $('text').value.trim();
  if (!text) return (status.textContent = 'Önce bir metin yaz.');

  playButton.disabled = true;
  try {
    source?.stop();
    context ??= new AudioContext();
    await context.resume();

    const engine = await getEngine();
    const { VOICES } = await import('../src/tts/engine.js');
    const voice = VOICES[checked('gender')][Number(checked('number')) - 1];

    status.textContent = `${voice} hazırlanıyor…`;
    const started = performance.now();
    const raw = await engine.synthesize(text, voice, { tempo: Number(tempo.value) });
    const seconds = (performance.now() - started) / 1000;
    const samples = UD.trimSilence(raw, engine.sampleRate);

    const buffer = context.createBuffer(1, samples.length, engine.sampleRate);
    buffer.copyToChannel(samples, 0);
    source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start();

    const speed = buffer.duration / seconds;
    status.textContent = [
      `Ses: ${voice} · Motor: ${engine.backend}`,
      `${buffer.duration.toFixed(1)} sn ses, ${seconds.toFixed(1)} sn'de üretildi (${speed.toFixed(1)}x gerçek zaman).`,
      speed >= 2
        ? 'Hız gecikmesiz dublaj için yeterli.'
        : 'Hız düşük. İlk deneme yavaş olabilir; aynı metni bir kez daha dinle.',
    ].join('\n');
  } catch (error) {
    console.error('[UD]', error);
    status.textContent = `Ses üretilemedi. "npm install" ve "npm run setup" çalıştırıldı mı?\n${error.message}`;
  } finally {
    playButton.disabled = false;
  }
});
