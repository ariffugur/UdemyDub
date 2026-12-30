const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core/phrases.js');
const { plainGreeting, fixPlaying } = globalThis.UD;

test('"Hey everyone" modelin doğru çevirdiği selama dönüşür', () => {
  assert.equal(plainGreeting('Hey everyone, and welcome back.'), 'Hello everyone, and welcome back.');
  assert.equal(plainGreeting('Hi, everybody!'), 'Hello everyone!');
  assert.equal(plainGreeting('Say hey everyone.'), 'Say hey everyone.');
});

test('çalmak anlamındaki "oynamak" bütün çekimlerde düzelir', () => {
  const cases = [
    ['Akor oynarken', 'Akor çalarken'], ['akor oynayın', 'akor çalın'], ['Oynayın.', 'Çalın.'],
    ['akor oynamak', 'akor çalmak'], ['oynuyoruz', 'çalıyoruz'], ['oynayacağız', 'çalacağız'],
    ['oynayabilirsiniz', 'çalabilirsiniz'], ['oynadık', 'çaldık'], ['oynanır', 'çalınır'],
    ['oyna', 'çal'], ['oynamayın', 'çalmayın'], ['oynayalım', 'çalalım'],
  ];
  for (const [text, expected] of cases) assert.equal(fixPlaying('Play a chord.', text), expected);
});

test('oynatmak, oyun ve kurcalamak anlamı bozulmaz', () => {
  assert.equal(fixPlaying('Play the chord.', 'Akoru oynatın.'), 'Akoru oynatın.');
  assert.equal(fixPlaying('Play the game.', 'Oyunu oynayın.'), 'Oyunu oynayın.');
  assert.equal(fixPlaying('Play around with the settings.', 'Ayarlarla oynayın.'), 'Ayarlarla oynayın.');
  assert.equal(fixPlaying('Move your finger.', 'Parmağınızı oynayın.'), 'Parmağınızı oynayın.');
});
