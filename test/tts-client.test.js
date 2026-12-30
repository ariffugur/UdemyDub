// Yanıt vermeyen offscreen belgesini taklit eder: istemci belgeyi yeniden kurup sürdürmeli.
const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['core/audio', 'core/timeout', 'content/tts-client']) require(`../src/${name}.js`);

const NEVER = new Promise(() => {});

function setup(t, answer) {
  const path = require.resolve('../src/content/tts-client.js');
  delete require.cache[path];
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const warnings = [];
  t.mock.method(console, 'warn', (...args) => warnings.push(args.join(' ')));
  const sent = [];
  let documents = 1; // Kaçıncı offscreen belgesi yanıt veriyor.
  globalThis.chrome = {
    runtime: {
      id: 'x',
      sendMessage: async (message) => {
        const type = message.target === 'ud-background' ? (message.type ?? 'ensure') : message.type;
        sent.push(type);
        if (type === 'reset') documents++;
        if (message.target === 'ud-background') return { ok: true };
        return answer(type, documents, message);
      },
    },
  };
  t.after(() => delete globalThis.chrome);
  require(path);
  const settle = async (promise, seconds = 120) => {
    let result;
    promise.then((value) => (result = { value }), (error) => (result = { error }));
    for (let i = 0; i < seconds && !result; i++) {
      for (let k = 0; k < 5; k++) await new Promise(setImmediate);
      if (!result) t.mock.timers.tick(1000);
    }
    return result;
  };
  const count = (type) => sent.filter((item) => item === type).length;
  return { tts: globalThis.UD.tts, settle, count, warnings };
}

const healthy = (type, documents) =>
  ({ load: { backend: 'webgpu', documentId: documents }, predict: { duration: 2 }, translate: { texts: ['Selam'] } })[type];

test('yanıt gelmezse belge yeniden kurulur ve istek yinelenir', async (t) => {
  const { tts, settle, count, warnings } = setup(t, (type, documents) => (documents === 1 ? NEVER : healthy(type, documents)));
  assert.deepEqual(await settle(tts.predict('a', 'F1')), { value: 2 });
  assert.equal(count('reset'), 1);
  assert.equal(count('load'), 1, 'model yeniden yüklenmeli');
  assert.ok(warnings.some((line) => line.startsWith('[UD]') && line.includes('predict')));
});

test('ses ve çeviri birlikte takılırsa belge bir kez kurulur', async (t) => {
  const { tts, settle, count } = setup(t, (type, documents) => (documents === 1 ? NEVER : healthy(type, documents)));
  const both = await settle(Promise.all([tts.predict('a', 'F1'), tts.translate(['Hi'])]));
  assert.deepEqual(both, { value: [2, ['Selam']] });
  assert.equal(count('reset'), 1);
});

test('belge açık ama motoru kilitliyse kapatılıp yeniden kurulur', async (t) => {
  const { tts, settle, count } = setup(t, (type, documents) => {
    if (type !== 'load' && documents === 1) {
      throw new Error('message channel closed before a response was received');
    }
    return healthy(type, documents);
  });
  await settle(tts.load());
  assert.deepEqual(await settle(tts.predict('a', 'F1')), { value: 2 });
  assert.equal(count('reset'), 1);
});

test('belge kendiliğinden kapandıysa kapatılmadan yeniden açılır', async (t) => {
  let closed = true;
  const { tts, settle, count } = setup(t, (type) => {
    if (closed) {
      closed = false;
      throw new Error('message channel closed before a response was received');
    }
    return healthy(type);
  });
  assert.deepEqual(await settle(tts.predict('a', 'F1')), { value: 2 });
  assert.equal(count('reset'), 0);
});

test('yeniden kurmak işe yaramazsa sınırlı sürede anlaşılır hata verir', async (t) => {
  const { tts, settle } = setup(t, () => NEVER);
  const result = await settle(tts.predict('a', 'F1'), 90);
  assert.match(result?.error?.message ?? '', /yanıt vermiyor/);
});

test('kurulumdan hemen sonra yine takılırsa sürekli yeniden kurmaz', async (t) => {
  const { tts, settle, count } = setup(t, (type, documents) => (type === 'load' ? healthy(type, documents) : NEVER));
  const result = await settle(tts.predict('a', 'F1'), 90);
  assert.match(result?.error?.message ?? '', /yanıt vermiyor/);
  const resets = count('reset');
  assert.ok(resets <= 2);
  await settle(tts.predict('b', 'F1'), 30);
  assert.ok(count('reset') <= resets + 1);
});

test('eklenti yenilendiyse yeniden kurmayı denemez', async (t) => {
  const { tts, settle, count } = setup(t, healthy);
  delete globalThis.chrome.runtime.id;
  assert.match((await settle(tts.predict('a', 'F1'))).error.message, /yenile/);
  assert.equal(count('reset'), 0);
});
