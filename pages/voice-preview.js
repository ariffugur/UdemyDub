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
    const samples = await engine.synthesize(UD.speakable(text), voice, { tempo: Number(tempo.value) });
    const seconds = (performance.now() - started) / 1000;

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

// Çeviri denemesi: derste kullanılan motor ve sözlükle aynı yolu izler.
const cell = (...content) => {
  const element = document.createElement('td');
  element.append(...content);
  return element;
};

const listenButton = (text) => {
  const button = document.createElement('button');
  button.textContent = 'Dinle';
  button.addEventListener('click', () => {
    $('text').value = text;
    playButton.click();
  });
  return button;
};

$('translate').addEventListener('click', async () => {
  const button = $('translate');
  const report = $('translateStatus');
  const lines = $('english').value.split('\n').map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return (report.textContent = 'Önce İngilizce bir cümle yaz.');

  button.disabled = true;
  report.textContent = 'Çeviri modeli yükleniyor…';
  try {
    const translation = await UD.openTranslation((text) => (report.textContent = text));
    const before = await translation.plain(lines);
    const started = performance.now();
    const after = await translation.run(lines, $('topic').value);
    const ms = performance.now() - started;

    $('translations').tBodies[0].replaceChildren(
      ...lines.map((line, i) => {
        const row = document.createElement('tr');
        const last = cell(after[i].text, ' ', listenButton(after[i].text));
        if (after[i].fallback) {
          const note = document.createElement('div');
          note.className = 'note';
          note.textContent = 'İşaret bozuldu, sözlüksüz çevrildi';
          last.append(note);
        }
        row.append(cell(line), cell(before[i]), last);
        return row;
      })
    );
    $('translations').hidden = false;
    const count = (test) => after.filter(test).length;
    report.textContent = [
      `Motor: ${translation.name}`,
      `${lines.length} cümle, ${count((item) => item.terms)} tanesinde korunan terim var.`,
      `İşaretsiz çeviriye dönülen: ${count((item) => item.fallback)}`,
      `Süre: ${Math.round(ms)} ms (önbellekte olanlar sıfır sürer).`,
    ].join('\n');
  } catch (error) {
    console.error('[UD]', error);
    report.textContent = `Çevrilemedi. "npm install" ve "npm run setup" çalıştırıldı mı?\n${error.message}`;
  } finally {
    button.disabled = false;
  }
});
