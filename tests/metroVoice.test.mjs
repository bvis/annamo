import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { announcer, clip, spoken } from '../src/subway/voice.js';
const lines = JSON.parse(readFileSync('public/world/subway.json')), names = [...new Set(lines.flatMap(l => l.ways.flatMap(w => w.stops.map(s => s[0]))))];
test('every station has a recording of its own, and none is left over', () => {
  const files = names.map(n => clip(n) + '.mp3'); assert.equal(new Set(files).size, names.length);
  for (const f of files) { assert.match(f, /^[a-z0-9-]+\.mp3$/); assert.ok(existsSync('public/metro/' + f), f); }
  assert.deepEqual(readdirSync('public/metro').sort(), files.sort());
});
test('the voice reads short forms and numbers in full', () => {
  for (const n of names) assert.doesNotMatch(spoken(n).slice(0, -1), /[|0-9.]| - |\b[IVX]+\b/, n);
  assert.equal(spoken('Sant Pau | Dos de Maig'), 'Pròxima estació… Sant Pau, Dos de Maig.');
});
function mixer() {
  const played = [], node = () => ({ frequency: {}, gain: {}, Q: {}, delayTime: {}, connect: n => n });
  return { played, currentTime: 0, createBiquadFilter: node, createGain: node, createWaveShaper: node, createDelay: node, decodeAudioData: async b => b, createBufferSource() { const s = { connect: n => n, start() { played.push(s); }, stop() { s.stopped = true; } }; return s; } };
}
const found = async url => ({ ok: true, arrayBuffer: async () => url });
test('a stop is announced, and a new one cuts the old one short', async () => {
  const c = mixer(), v = announcer(c, {}, found); assert.equal(await v.say('Jaume I'), true); assert.equal(c.played[0].buffer, './metro/jaume-i.mp3');
  await v.say('Liceu'); assert.ok(c.played[0].stopped); assert.equal(c.played.length, 2); v.hush(); assert.ok(c.played[1].stopped);
});
test('nothing sounds after one has left, when it loads too late, or when it is missing', async () => {
  const c = mixer(), v = announcer(c, {}, found); let p = v.say('Liceu'); v.hush(); assert.equal(await p, false);
  p = v.say('Urgell'); c.currentTime = 9; assert.equal(await p, false);
  assert.equal(await announcer(c, {}, async () => ({ ok: false })).say('Clot'), false); assert.equal(c.played.length, 0);
});
