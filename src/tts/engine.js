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

  // Model tek seferde bir iş yapar; çağrılar sıraya girer.
  let queue = Promise.resolve();
  const enqueue = (job) => {
    const result = queue.then(job);
    queue = result.catch(() => {});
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

    /** Sesi üretmeden, tempo 1 iken konuşmanın kaç saniye süreceğini verir. */
    predictDuration: (text, voice) =>
      enqueue(async () => UD.speechDuration(await totalDuration(text, await getStyle(voice)))),

    /**
     * Uçları kırpılmış, istenen tempoya getirilmiş tek kanallı ses üretir.
     * @returns {Promise<Float32Array>}
     */
    synthesize: (text, voice, { tempo = 1, steps = 8 } = {}) =>
      enqueue(async () => {
        const style = await getStyle(voice);
        const { speed, stretch } = UD.splitTempo(await totalDuration(text, style), tempo);
        const { wav, duration } = await tts.call(text, LANG, style, steps, BASE_SPEED * speed);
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
