const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core/scheduler.js');

const { planSegment, readyUntil, segmentAt, MAX_TEMPO } = globalThis.UD;
const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('süre yetiyorsa ses hızlanmaz', () => {
  assert.deepEqual(planSegment({ start: 0, nextStart: 5, naturalDuration: 3 }), {
    tempo: 1,
    duration: 3,
    hold: 0,
  });
});

test('az taşan cümle yalnızca gerektiği kadar hızlanır', () => {
  const plan = planSegment({ start: 0, nextStart: 5, naturalDuration: 5.39 });
  near(plan.tempo, 1.1);
  near(plan.hold, 0);
});

test('sınır aşılırsa tempo durur, video bekler', () => {
  const plan = planSegment({ start: 0, nextStart: 4.1, naturalDuration: 10 });
  assert.equal(plan.tempo, 1.25);
  near(plan.hold, 4);
});

test('tempo, cümle süreye sığsa bile konuşma hızı × video hızıdır', () => {
  const roomy = { start: 0, nextStart: 60, naturalDuration: 3 };
  near(planSegment({ ...roomy, playbackRate: 1.25 }).tempo, 1.25);
  near(planSegment({ ...roomy, playbackRate: 1.25, speed: 1.1, maxTempo: 1.9 }).tempo, 1.375);
  assert.equal(planSegment({ ...roomy, playbackRate: 0.5 }).tempo, 1);
});

test('son cümle hızlanmaz', () => {
  assert.equal(planSegment({ start: 9, nextStart: Infinity, naturalDuration: 20 }).tempo, 1);
});

test('aynı anda başlayan cümlelerde sonuç sonlu kalır', () => {
  const plan = planSegment({ start: 1, nextStart: 1, naturalDuration: 2 });
  assert.equal(plan.tempo, 1.25);
  near(plan.hold, 1.6);
});

test('readyUntil ilk hazır olmayan cümlenin başını verir', () => {
  const segments = [
    { start: 0, end: 2, ready: false },
    { start: 2, end: 4, ready: true },
    { start: 5, end: 7, ready: false },
  ];
  assert.equal(readyUntil(segments, 3), 5);
  assert.equal(readyUntil(segments, 0), 0);
  assert.equal(readyUntil(segments, 8), Infinity);
});

test('seçilen konuşma hızı alt sınırdır', () => {
  const plan = planSegment({ start: 0, nextStart: 60, naturalDuration: 3, speed: 1.2 });
  assert.equal(plan.tempo, 1.2);
  near(plan.duration, 2.5);
});

test('sığmayan cümle en fazla 1,25 kat hızlanır, kalanında video bekler', () => {
  const tight = { start: 0, nextStart: 1, naturalDuration: 20, maxTempo: 1.9 };
  near(planSegment({ ...tight, speed: 1.2 }).tempo, 1.5);
  near(planSegment({ ...tight, playbackRate: 1.5 }).tempo, 1.875);
  near(planSegment({ ...tight, playbackRate: 0.75 }).tempo, 1.25);
  assert.ok(planSegment(tight).hold > 0);
});

test('toplam tempo sınırı hiçbir hızda aşılmaz', () => {
  for (const playbackRate of [1, 1.5, 2, 3]) {
    for (const nextStart of [1, 60]) {
      const plan = planSegment({ start: 0, nextStart, naturalDuration: 9, playbackRate, speed: 1.4 });
      assert.ok(plan.tempo <= MAX_TEMPO);
    }
  }
});

test('segmentAt konumdaki veya sonraki cümleyi verir', () => {
  const segments = [{ start: 0, end: 2 }, { start: 5, end: 7 }];
  assert.equal(segmentAt(segments, 1), 0);
  assert.equal(segmentAt(segments, 3), 1);
  assert.equal(segmentAt(segments, 9), 2);
});
