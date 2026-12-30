// Ses motorunu ve modeli eklenti klasörüne yerleştirir. Tekrar çalıştırmak güvenlidir.
import { copyFile, mkdir, rename, rm, stat } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const ORT_FILES = [
  'ort.webgpu.min.mjs',
  'ort-wasm-simd-threaded.asyncify.mjs',
  'ort-wasm-simd-threaded.asyncify.wasm',
];

// Sürüm sabittir; model sunucuda değişse bile aynı dosyalar iner.
const MODEL_URL =
  'https://huggingface.co/supertone-oss-archive/supertonic-3/resolve/aafc6e32416a594460b32413efc49d7fe4ce6d46';

const MODEL_FILES = [
  'LICENSE',
  'onnx/tts.json',
  'onnx/unicode_indexer.json',
  'onnx/duration_predictor.onnx',
  'onnx/text_encoder.onnx',
  'onnx/vector_estimator.onnx',
  'onnx/vocoder.onnx',
  ...['F', 'M'].flatMap((g) => [1, 2, 3, 4, 5].map((n) => `voice_styles/${g}${n}.json`)),
];

const exists = (path) => stat(path).then(() => true, () => false);

async function copyRuntime() {
  const source = join(ROOT, 'node_modules/onnxruntime-web/dist');
  if (!(await exists(source))) throw new Error('Önce "npm install" çalıştır.');
  const target = join(ROOT, 'vendor/ort');
  await mkdir(target, { recursive: true });
  for (const file of ORT_FILES) await copyFile(join(source, file), join(target, file));
  console.log('Ses motoru hazır.');
}

async function download(file) {
  const target = join(ROOT, 'assets', file);
  if (await exists(target)) return console.log(`Var: ${file}`);

  await mkdir(dirname(target), { recursive: true });
  const response = await fetch(`${MODEL_URL}/${file}`);
  if (!response.ok) throw new Error(`${file} indirilemedi (HTTP ${response.status})`);

  // Yarım kalan indirme tam dosya sanılmasın diye önce geçici ada yazılır.
  const partial = `${target}.part`;
  try {
    await pipeline(Readable.fromWeb(response.body), createWriteStream(partial));
    await rename(partial, target);
  } catch (error) {
    await rm(partial, { force: true });
    throw error;
  }
  const { size } = await stat(target);
  console.log(`İndi: ${file} (${(size / 1e6).toFixed(1)} MB)`);
}

try {
  await copyRuntime();
  for (const file of MODEL_FILES) await download(file);
  console.log('\nKurulum tamam. Eklentiyi tarayıcıda yenile.');
} catch (error) {
  console.error(`\nKurulum durdu: ${error.message}`);
  process.exitCode = 1;
}
