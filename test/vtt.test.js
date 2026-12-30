const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core/vtt.js');

const { captionFromUrl, pickCaption, parseVtt } = globalThis.UD;

test('altyazı adresinden dili bulur, sorguyu korur', () => {
  const url = 'https://vtt-cdn77.udemycdn.com/33220674/tr_TR/2022-07-25-abc.vtt?token=x';
  assert.deepEqual(captionFromUrl(url), { url, lang: 'tr' });
});

test('küçük resim dosyasını ve diğer kaynakları eler', () => {
  assert.equal(captionFromUrl('https://mp4-cdn77.udemycdn.com/a/2/thumb-sprites.vtt?x=1'), null);
  assert.equal(captionFromUrl('https://a.udemycdn.com/tr_TR/video.mp4'), null);
  assert.equal(captionFromUrl('https://baska.example.com/tr_TR/a.vtt'), null);
  assert.equal(captionFromUrl('https://udemycdn.com.example.com/tr_TR/a.vtt'), null);
});

test('dil kodu yoksa dil boş kalır', () => {
  assert.equal(captionFromUrl('https://a.udemycdn.com/1/x.vtt').lang, null);
});

test('yalnızca bu dersin dosyasını, dil sırasına göre seçer', () => {
  const files = [
    { url: 'eski', lang: 'tr', time: 10 },
    { url: 'tr', lang: 'tr', time: 110 },
    { url: 'en', lang: 'en', time: 120 },
  ];
  const langs = ['tr', 'en'];
  const german = { url: 'de', lang: 'de', time: 130 };
  assert.equal(pickCaption([...files, german], { since: 100, langs }).url, 'tr');
  assert.equal(pickCaption([files[2], german], { since: 100, langs }).url, 'en');
  assert.equal(pickCaption([german], { since: 100, langs }).url, 'de');
  assert.equal(pickCaption(files.slice(0, 1), { since: 100, langs }), null);
});

test('vtt dosyasını ayrıştırır', () => {
  const text =
    '\uFEFFWEBVTT\r\n\r\nNOTE açıklama\r\n\r\n1\r\n00:01.500 --> 00:03.000 align:start\r\nMerhaba\r\ndünya &amp; herkes\r\n\r\n01:00:02.000 --> 01:00:04.250\r\nSon.\r\n';
  assert.deepEqual(parseVtt(text), [
    { start: 1.5, end: 3, text: 'Merhaba\ndünya & herkes' },
    { start: 3602, end: 3604.25, text: 'Son.' },
  ]);
});

test('satırları başlangıca göre sıralar, boş dosyada boş döner', () => {
  const text = 'WEBVTT\n\n00:05.000 --> 00:06.000\nB\n\n00:01.000 --> 00:02.000\nA';
  assert.deepEqual(parseVtt(text).map((c) => c.text), ['A', 'B']);
  assert.deepEqual(parseVtt('WEBVTT\n'), []);
});
