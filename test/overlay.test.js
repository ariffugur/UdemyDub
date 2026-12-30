// Düğme, tam ekranda görünebilmek için tam ekran öğesinin içine taşınır.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/content/overlay.js');

function element() {
  const node = {
    style: {},
    hidden: false,
    parentNode: null,
    children: [],
    setAttribute() {},
    addEventListener() {},
    append(...items) {
      for (const item of items) {
        item.parentNode = node;
        node.children.push(item);
      }
    },
    attachShadow: () => element(),
  };
  return node;
}

test('tam ekrana girip çıkınca düğme doğru yere taşınır', (t) => {
  const body = element();
  const hosts = [];
  globalThis.document = { body, fullscreenElement: null, createElement: () => (hosts.push(element()), hosts.at(-1)), createElementNS: () => element() };
  globalThis.innerHeight = 800;
  t.after(() => {
    delete globalThis.document;
    delete globalThis.innerHeight;
  });
  const video = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 450, bottom: 450 }) };
  const overlay = globalThis.UD.createOverlay(() => {});
  const host = hosts[0];
  overlay.place(video);
  assert.equal(host.parentNode, body);

  const player = { ...element(), contains: (item) => item === video };
  player.append = (item) => (item.parentNode = player);
  document.fullscreenElement = player;
  overlay.place(video);
  assert.equal(host.parentNode, player);
  assert.equal(host.hidden, false);

  document.fullscreenElement = null;
  overlay.place(video);
  assert.equal(host.parentNode, body);

  document.fullscreenElement = video; // Videonun içine öğe çizilemez.
  overlay.place(video);
  assert.equal(host.parentNode, body);
});
