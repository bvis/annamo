import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeRadio, radioLevel } from '../src/ui/radio.js';
import { STATIONS as HERE } from '../cities/barcelona/radio.js';
import { STATIONS as ROMA } from '../cities/roma/radio.js';

const tick = () => new Promise(r => setTimeout(r, 0));
const two = [{ id: 'a', name: 'A', streams: ['https://a/1.m3u8', 'https://a/2'] }, { id: 'b', name: 'B', streams: ['https://b/1'] }];
/** A radio with a stand-in for the <audio> element; `bad` addresses refuse to play. */
function rig({ bad = [], native = true, ...more } = {}) {
  const log = [], tried = [], el = {
    src: '', volume: 1, canPlayType: () => native ? 'maybe' : '', pause() {}, load() {}, removeAttribute() { this.src = ''; },
    async play() { tried.push(this.src); if (bad.includes(this.src)) throw Error('NotSupportedError'); this.onplaying(); },
  };
  let made = 0;
  const radio = makeRadio({ stations: two, audio: () => { made++; return el; }, changed: s => log.push(s), patience: 20, ...more });
  return { radio, el, log, tried, made: () => made };
}

test('Stations are complete, and every address is encrypted', () => {
  for (const stations of [HERE, ROMA]) {
    assert.equal(new Set(stations.map(s => s.id)).size, stations.length);
    for (const s of stations) {
      assert.ok(s.name && s.about && s.streams.length, s.id);
      for (const u of [s.site, ...s.streams]) assert.equal(new URL(u).protocol, 'https:', u);
    }
  }
});

test('Nothing is contacted before the player switches the radio on', async () => {
  const r = rig(); r.radio.mute(true); r.radio.mute(false); r.radio.setFocus(true, true); r.radio.setFocus(false, false); await tick();
  assert.equal(r.made(), 0); assert.deepEqual(r.tried, []);
});

test('It tunes in, turns the dial both ways and hangs up', async () => {
  const r = rig(); r.radio.play(); await tick();
  assert.deepEqual(r.log, ['tuning', 'on']); assert.equal(r.el.src, 'https://a/1.m3u8');
  r.radio.turn(1); await tick(); assert.equal(r.radio.station.id, 'b');
  r.radio.turn(1); await tick(); assert.equal(r.radio.station.id, 'a');
  r.radio.turn(-1); await tick(); assert.equal(r.radio.station.id, 'b');
  r.radio.off(); assert.equal(r.radio.state, 'off'); assert.equal(r.el.src, '');
});

test('A dead address gives way to the next, and a dead station says so once', async () => {
  const r = rig({ bad: ['https://a/1.m3u8', 'https://b/1'] }); r.radio.play('a'); await tick();
  assert.deepEqual(r.tried, ['https://a/1.m3u8', 'https://a/2']); assert.equal(r.radio.state, 'on');
  r.radio.play('b'); await tick();
  assert.equal(r.radio.state, 'failed'); assert.equal(r.radio.on, false);
});

test('A stream that never starts is given up after a while', async () => {
  const r = rig({ stations: [two[1]] }); r.el.play = () => new Promise(() => {}); r.radio.play();
  await new Promise(f => setTimeout(f, 60)); assert.equal(r.radio.state, 'failed');
});

test('A stream that keeps breaking off at once does not loop', async () => {
  const r = rig({ stations: [two[1]] }); r.radio.play(); await tick(); r.el.onerror(); await tick();
  assert.equal(r.tried.length, 1); assert.equal(r.radio.state, 'failed');
});

test('A hidden tab or a muted game hangs up, and the station returns', async () => {
  const r = rig(); r.radio.play(); await tick();
  r.radio.setFocus(true, true); assert.equal(r.el.src, ''); assert.ok(r.radio.on);
  r.radio.setFocus(false, false); await tick(); assert.equal(r.radio.state, 'on');
  r.radio.mute(true); assert.equal(r.el.src, ''); r.radio.mute(false); await tick(); assert.equal(r.radio.state, 'on');
});

test('A slow answer from the old station does not cut off the new one', async () => {
  const r = rig(), real = r.el.play; let fail; r.el.play = () => new Promise((_, no) => { fail = no; });
  r.radio.play('a'); r.el.play = real; r.radio.play('b'); fail(Error('AbortError')); await tick();
  assert.equal(r.radio.state, 'on'); assert.equal(r.el.src, 'https://b/1');
});

test('Without HLS of its own the browser gets the library, only then', async () => {
  let loads = 0; class Hls { static isSupported() { return true; } static Events = { ERROR: 'e' }; on() {} loadSource() {} attachMedia(el) { el.src = 'blob:'; } destroy() {} }
  const loadHls = async () => { loads++; return Hls; };
  const r = rig({ native: false, loadHls }); r.radio.play('b'); await tick(); assert.equal(loads, 0);
  r.radio.play('a'); await tick(); assert.equal(loads, 1); assert.equal(r.radio.state, 'on');
});

test('It steps back behind another window', () => {
  assert.equal(radioLevel({ volume: 2 }), 1); assert.ok(radioLevel({ volume: .8, blurred: true }) < .3);
});

test('The page has the parts the radio needs', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['radio', 'radioVolume', 'radioNow']) assert.ok(page.includes(`id="${id}"`), id);
});
