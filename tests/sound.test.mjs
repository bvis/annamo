import test from 'node:test';
import assert from 'node:assert/strict';
import { Synth, bearing } from '../src/sound/synth.js';
import { Traffic } from '../src/sound/soundEngines.js';
import { bell, horn, thunder } from '../src/sound/soundCalls.js';

// Just enough of a sound card: it counts what is made of each kind.
function card() {
  const made = {}, param = () => new Proxy({ value: 0 }, { get: (o, k) => k in o ? o[k] : () => {} });
  const node = kind => { made[kind] = (made[kind] ?? 0) + 1; const o = { connect: to => to, start() {}, stop() {} }; for (const p of ['gain', 'frequency', 'Q', 'pan']) o[p] = param(); return o; };
  const c = { currentTime: 0, sampleRate: 100, destination: {}, createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) }) };
  for (const k of ['Gain', 'Oscillator', 'BiquadFilter', 'BufferSource', 'StereoPanner', 'DynamicsCompressor']) c['create' + k] = () => node(k);
  return { c, made };
}

test('Something to the right of the rider is heard on the right, whichever way the rider looks', () => {
  assert.ok(bearing({ x: 5, z: 0 }, { x: 0, z: 0, yaw: 0 }).side > .99);
  assert.ok(bearing({ x: 5, z: 0 }, { x: 0, z: 0, yaw: Math.PI }).side < -.99);
  assert.equal(bearing({ x: 3, z: 4 }, { x: 0, z: 0, yaw: 0 }).d, 5);
});

test('No new note begins while it is silent', () => {
  const { c, made } = card(); let silent = true; const s = new Synth(c, 1, () => silent), before = { ...made };
  bell(s); thunder(s, 2); assert.deepEqual(made, before);
  silent = false; bell(s); assert.equal(made.Oscillator, 3);
});

test('A car keeps its own horn', () => {
  const s = new Synth(card().c, 1, () => false), me = { x: 0, z: 0, yaw: 0 }, car = { x: 9, z: 0, k: 'car' };
  horn(s, car, me); const { voice } = car; assert.ok(voice >= 390 && voice <= 470); horn(s, car, me, 'angry'); assert.equal(car.voice, voice);
});

test('The six nearest engines are heard, and a voice is free again when its car has gone', () => {
  const { c } = card(), traffic = new Traffic(new Synth(c, 1, () => false)), me = { x: 0, z: 0, yaw: 0, v: 0 };
  const cars = Array.from({ length: 9 }, (_, i) => ({ x: 70 - i * 5, z: 0, yaw: 0, v: 5, k: i ? 'car' : 'tram' })), near = Traffic.near([...cars, { x: 80, z: 0 }], me);
  assert.deepEqual(near.map(o => o.x), [30, 35, 40, 45, 50, 55]);
  traffic.update(0, near, me, true); assert.deepEqual(traffic.voices.map(v => v.car), near);
  traffic.update(1, near.slice(1), me, true); assert.equal(traffic.voices.filter(v => !v.car).length, 1);
});
