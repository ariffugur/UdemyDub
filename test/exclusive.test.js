// İki sekme: son başlatılan dublaj çalar, öbürü haber alır.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/content/exclusive.js');

function fakeStorage() {
  const listeners = [];
  return {
    onChanged: { addListener: (listener) => listeners.push(listener) },
    local: {
      set: async (items) => {
        const changes = Object.fromEntries(Object.entries(items).map(([k, v]) => [k, { newValue: v }]));
        listeners.forEach((listener) => listener(changes));
      },
    },
  };
}

function setup() {
  const storage = fakeStorage();
  const lost = [0, 0];
  const tabs = [0, 1].map((i) => globalThis.UD.createExclusive({ storage, onTaken: () => lost[i]++ }));
  return { storage, lost, tabs };
}

test('son başlatılan kazanır, öbürü bir kez haber alır', () => {
  const { tabs, lost } = setup();
  tabs[0].claim();
  tabs[1].claim();
  assert.deepEqual(lost, [1, 0]);
  tabs[0].claim();
  assert.deepEqual(lost, [1, 1]);
});

test('dublajı kapalı sekme ve ilgisiz ayar değişikliği etkilenmez', () => {
  const { tabs, lost, storage } = setup();
  tabs[0].claim();
  tabs[0].release();
  storage.local.set({ level: 40 });
  tabs[1].claim();
  storage.local.set({ level: 50 });
  assert.deepEqual(lost, [0, 0]);
});
