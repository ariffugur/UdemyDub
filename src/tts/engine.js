// Supertonic 3 sarmalayıcısı. Yalnızca eklenti sayfalarında çalışır (ES modülü).
// Sayfa önce src/core/audio.js ve stretch.js dosyalarını yüklemiş olmalıdır.
import * as ort from '../../vendor/ort/ort.webgpu.min.mjs';
import { loadTextToSpeech, loadVoiceStyle } from '../../vendor/supertonic/helper.js';

const asset = (path) => new URL(`../../assets/${path}`, import.meta.url).href;

export const VOICES = {
  female: ['F1', 'F2', 'F3', 'F4', 'F5'],
  male: ['M1', 'M2', 'M3', 'M4', 'M5'],
};

const LANG = 'tr';
const BASE_SPEED = 1.05; // Modelin varsayılan konuşma hızı; tempo bunun çarpanıdır.

ort.env.wasm.wasmPaths = new URL('../../vendor/ort/', import.meta.url).href;

export async function createEngine(onProgress = () => {}) {
  const { tts, backend } = await load(onProgress);
  const styles = new Map();

  const getStyle = (voice) => {
    if (!styles.has(voice)) {
      styles.set(voice, loadVoiceStyle([asset(`voice_styles/${voice}.json`)]));
    }
    return styles.get(voice);
  };

  // Kilitlenme anında neyin beklendiğini söyleyebilmek için.
  let activity = null; // { job, step, since }
  let waiting = 0;
  let gpuLost = null;
  const mark = (step) => activity && Object.assign(activity, { step, since: Date.now() });
  if (backend === 'webgpu') {
    Promise.resolve(ort.env.webgpu?.device)
      .then((device) => device?.lost)
      .then((info) => {
        if (!info) return;
        gpuLost = info.message || info.reason || 'bilinmiyor';
        console.warn(`[UD] Ekran kartı aygıtı kayboldu: ${gpuLost}`);
      })
      .catch(() => {});
  }

  // Model tek seferde bir iş yapar; çağrılar sıraya girer.
  let queue = Promise.resolve();
  const enqueue = (name, job) => {
    waiting++;
    const result = queue.then(() => {
      waiting--;
      activity = { job: name, step: 'başladı', since: Date.now() };
      return job();
    });
    queue = result.catch(() => {}).then(() => (activity = null));
    return result;
  };

  // Modelin tempo 1 iken vereceği toplam süre; uçlardaki sessizlik dahildir.
  const totalDuration = async (text, style) => {
    const { textIds, textMask } = tts.textProcessor.call([text], [LANG]);
    const output = await tts.dpOrt.run({
      text_ids: new ort.Tensor('int64', BigInt64Array.from(textIds[0], BigInt), [
        1,
        textIds[0].length,
      ]),
      style_dp: style.dp,
      text_mask: new ort.Tensor('float32', Float32Array.from(textMask[0][0]), [
        1,
        1,
        textMask[0][0].length,
      ]),
    });
    return output.duration.data[0] / BASE_SPEED;
  };

  return {
    backend,
    sampleRate: tts.sampleRate,

    status: () => ({
      job: activity?.job ?? null,
      step: activity?.step ?? null,
      seconds: activity ? (Date.now() - activity.since) / 1000 : 0,
      waiting,
      gpuLost,
    }),

    /** Sesi üretmeden, tempo 1 iken konuşmanın kaç saniye süreceğini verir. */
    predictDuration: (text, voice) =>
      enqueue('süre', async () => UD.speechDuration(await totalDuration(text, await getStyle(voice)))),

    /**
     * Uçları kırpılmış, istenen tempoya getirilmiş tek kanallı ses üretir.
     * @returns {Promise<Float32Array>}
     */
    synthesize: (text, voice, { tempo = 1, steps = 8 } = {}) =>
      enqueue('üretim', async () => {
        const style = await getStyle(voice);
        mark('süre tahmini');
        const { speed, stretch } = UD.splitTempo(await totalDuration(text, style), tempo);
        mark('metin kodlama');
        // Son adımdan sonra ses çözücü de bu başlık altında görünür.
        const onStep = (step, total) => mark(`adım ${step}/${total}`);
        const { wav, duration } = await tts.call(text, LANG, style, steps, BASE_SPEED * speed, 0.3, onStep);
        const raw = Float32Array.from(wav.slice(0, Math.floor(tts.sampleRate * duration[0])));
        return UD.stretch(UD.trimSilence(raw, tts.sampleRate), tts.sampleRate, stretch);
      }),
  };
}

async function load(onProgress) {
  const backends = navigator.gpu ? ['webgpu', 'wasm'] : ['wasm'];
  let lastError;
  for (const backend of backends) {
    try {
      const { textToSpeech } = await loadTextToSpeech(
        asset('onnx'),
        { executionProviders: [backend], graphOptimizationLevel: 'all' },
        (name, current, total) => onProgress({ backend, current, total })
      );
      return { tts: textToSpeech, backend };
    } catch (error) {
      console.warn(`[UD] ${backend} ile yüklenemedi`, error);
      lastError = error;
    }
  }
  throw lastError;
}
