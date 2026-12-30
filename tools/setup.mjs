// Ses ve çeviri motorlarını, modelleriyle birlikte eklenti klasörüne yerleştirir. Tekrar çalıştırmak güvenlidir.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, rename, rm, stat } from 'node:fs/promises';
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

const BERGAMOT_FILES = [
  'translator-worker.js',
  'bergamot-translator-worker.js',
  'bergamot-translator-worker.wasm',
];

// Firefox'un kullandığı İngilizce > Türkçe model, sürüm 1.0.
const TRANSLATION_URL =
  'https://firefox-settings-attachments.cdn.mozilla.net/main-workspace/translations-models';

const TRANSLATION_FILES = [
  {
    file: 'bergamot/model.bin',
    url: `${TRANSLATION_URL}/f48948a5-06b1-465b-a0dc-ea1a1a52323d.bin`,
    sha256: 'ea3cd4ee09de190df265c78d84260e277a9a8a3ddff05eb55d72afe7fc0fdbf4',
  },
  {
    file: 'bergamot/vocab.spm',
    url: `${TRANSLATION_URL}/462a6fc1-0f2d-4b61-ae3f-147bd9f9d588.spm`,
    sha256: 'a220363d60391f7ce3df8ec9785424dbc00c24d5786d1a4308cf8ca3ed3385c2',
  },
];

const exists = (path) => stat(path).then(() => true, () => false);

async function copyRuntime(from, to, files) {
  const source = join(ROOT, 'node_modules', from);
  if (!(await exists(source))) throw new Error('Önce "npm install" çalıştır.');
  const target = join(ROOT, 'vendor', to);
  await mkdir(target, { recursive: true });
  for (const file of files) await copyFile(join(source, file), join(target, file));
  console.log(`Hazır: vendor/${to}`);
}

async function download({ file, url, sha256 }) {
  const target = join(ROOT, 'assets', file);
  if (await exists(target)) return console.log(`Var: ${file}`);

  await mkdir(dirname(target), { recursive: true });
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${file} indirilemedi (HTTP ${response.status})`);

  // Yarım kalan indirme tam dosya sanılmasın diye önce geçici ada yazılır.
  const partial = `${target}.part`;
  try {
    await pipeline(Readable.fromWeb(response.body), createWriteStream(partial));
    if (sha256) {
      const actual = createHash('sha256').update(await readFile(partial)).digest('hex');
      if (actual !== sha256) throw new Error(`${file} bozuk indi, yeniden dene.`);
    }
    await rename(partial, target);
  } catch (error) {
    await rm(partial, { force: true });
    throw error;
  }
  const { size } = await stat(target);
  console.log(`İndi: ${file} (${(size / 1e6).toFixed(1)} MB)`);
}

try {
  await copyRuntime('onnxruntime-web/dist', 'ort', ORT_FILES);
  await copyRuntime('@browsermt/bergamot-translator/worker', 'bergamot', BERGAMOT_FILES);
  for (const file of MODEL_FILES) await download({ file, url: `${MODEL_URL}/${file}` });
  for (const item of TRANSLATION_FILES) await download(item);
  console.log('\nKurulum tamam. Eklentiyi tarayıcıda yenile.');
} catch (error) {
  console.error(`\nKurulum durdu: ${error.message}`);
  process.exitCode = 1;
}
