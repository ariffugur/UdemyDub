const test = require('node:test');
const assert = require('node:assert/strict');
for (const name of ['suffix', 'glossary', 'terms']) require(`../src/core/${name}.js`);
const { protectTerms, restoreTerms } = globalThis.UD;
const originals = (text, topic) => protectTerms(text, topic).items.map((item) => item.source);

test('terimler işarete, sonra ekiyle Türkçesine çevrilir', () => {
  const { text, items } = protectTerms('Press the second fret of the third string.', 'guitar');
  assert.equal(text, 'Press the second X2 of the third X6.');
  assert.equal(restoreTerms("Üçüncü X6'nın ikinci X2'sine basın.", items), 'Üçüncü telin ikinci perdesine basın.');
});

test('komut, dosya ve kod adları her konuda korunur', () => {
  assert.deepEqual(originals('Type npm install, then open index.js and call useState.', 'general'), [
    'npm install', 'index.js', 'useState',
  ]);
  assert.deepEqual(originals('Run git commit -m and visit localhost:3000.', 'general'), [
    'git commit -m', 'localhost:3000',
  ]);
  assert.deepEqual(originals('Use my_variable or fetchData() here.', 'general'), ['my_variable', 'fetchData()']);
});

test('yazılan komut "the … command" kalıbıyla çevrilir', () => {
  const { text, items } = protectTerms('Open the terminal and type npm install.', 'general');
  assert.equal(text, 'Open the terminal and type the X2 command.');
  assert.equal(restoreTerms('Terminali açın ve X2 komutunu yazın.', items), 'Terminali açın ve npm install komutunu yazın.');
  assert.equal(protectTerms('Run the npm install command.', 'general').text, 'Run the X2 command.');
  assert.equal(protectTerms('Type useState here.', 'general').text, 'Type X2 here.');
});

test('isim ve eylem olan terim yalnızca güvenli isim kullanımında korunur', () => {
  for (const text of ['Now pick a song you like.', "Let's pick up the tempo.", 'The students pick their own songs.', 'You can pick any chord you want.']) {
    assert.ok(!originals(text, 'guitar').includes('pick'), text);
  }
  assert.deepEqual(originals('Hold the pick between your fingers.', 'guitar'), ['pick']);
  for (const text of ["Let's deploy the app.", 'We commit the changes.', "Let's loop over it.", 'Please state your name.']) {
    assert.deepEqual(originals(text, 'software'), [], text);
  }
  assert.deepEqual(originals('Look at the last commit on this branch.', 'software'), ['commit', 'branch']);
});

test('uzun terim önceliklidir, konu dışı terime dokunulmaz', () => {
  assert.deepEqual(originals('Play a barre chord, then an open string.', 'guitar'), ['barre chord', 'open string']);
  assert.deepEqual(originals('The function takes a string.', 'guitar'), ['string']);
  assert.deepEqual(originals('Press the fret.', 'general'), []);
  const { items } = protectTerms('It returns a string.', 'software');
  assert.equal(restoreTerms('X2 döndürür.', items), 'Metin döndürür.');
});

test('sayıdan sonra çoğul eki gelmez, çoğul terim çoğul kalır', () => {
  const two = protectTerms('Mute two strings.', 'guitar').items;
  assert.equal(restoreTerms("İki X2'yi susturun.", two), 'İki teli susturun.');
  const many = protectTerms('Mute the strings.', 'guitar').items;
  assert.equal(restoreTerms("X2'yi susturun.", many), 'Telleri susturun.');
});

test('eksik, fazla, yabancı veya bozuk işaret kabul edilmez', () => {
  const { items } = protectTerms('The function returns an array.', 'software');
  assert.equal(items.length, 2);
  for (const output of ['X2 bir şey döndürür.', 'X2 bir X6 ve X6 döndürür.', 'X2 bir X6 ve X7 döndürür.', "X2'zorp bir X6 döndürür.", 'X2 bir X6 X döndürür.', 'X2 bir X66 döndürür.']) {
    assert.equal(restoreTerms(output, items), null, output);
  }
});

test('metinde zaten işarete benzeyen bir şey varsa koruma yapılmaz', () => {
  assert.deepEqual(protectTerms('Set X2 in the function.', 'software').items, []);
});
