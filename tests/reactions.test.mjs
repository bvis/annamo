import test from 'node:test';
import assert from 'node:assert/strict';
import { dry, hurry, marvel, photo, shelter, shelters, skyStop, wipe } from '../src/people/reactions.js';
import { fits, placeTopic, remarks, weatherTopic } from '../src/sound/remarks.js';

const crowd = Array.from({ length: 300 }, (_, i) => ({ tone: .82 + i / 1000, x: 0, z: 0, yaw: 0 }));
const run = (from, to, n = 200) => crowd.map(q => {
  for (let i = 0; i < n; i++) {
    const at = k => from + (to - from) * k / n, stop = skyStop(q, { rain: at(i), flash: 0 }, { rain: at(i + 1), flash: 0 });
    if (stop) return stop;
  }
  return null;
}).filter(Boolean);

test('some look up when it starts and when it ends, nobody in steady weather', () => {
  for (const [from, to, kind] of [[0, 1, 'glance'], [1, 0, 'check']]) {
    const stops = run(from, to);
    assert.ok(stops.length > crowd.length * .2 && stops.length < crowd.length * .9, `${kind}: ${stops.length}`);
    assert.ok(stops.every(s => s.kind === kind && s.left < 4));
  }
  assert.equal(run(0, 0).length + run(1, 1).length, 0);
});
test('lightning makes some stop and look', () => {
  const stops = crowd.map(q => skyStop(q, { rain: 1, flash: 0 }, { rain: 1, flash: .8 })).filter(Boolean);
  assert.ok(stops.length > 180 && stops.every(s => s.kind === 'startle'));
});
test('only those without an umbrella hurry, and heat slows everybody', () => {
  for (const q of crowd) {
    assert.equal(hurry(q, 1, false), dry(q) ? 1 : 1.4);
    assert.ok(hurry(q, 0, true) < 1);
    assert.equal(hurry(q, 0, false), 1);
  }
  assert.equal(wipe(crowd[0]).kind, 'wipe');
});
test('a picture is taken only near a sight, facing it', () => {
  const sights = [['Tower', 0, -30, 10, 10]];
  assert.ok(Math.abs(photo({ x: 0, z: 0 }, sights).yaw) < 1e-9);
  assert.equal(photo({ x: 200, z: 0 }, sights), null);
});
test('remarks follow the weather and the place', () => {
  const sky = o => ({ kind: 'clear', rain: 0, ground: 0, gust: 0, ...o });
  assert.equal(weatherTopic(sky(), 9, .5), null);
  assert.equal(weatherTopic(sky({ kind: 'rain', rain: .3 }), 9, .5), 'drizzle');
  assert.equal(weatherTopic(sky({ kind: 'storm', rain: 1, gust: 1.4 }), 9, .1), 'gust');
  assert.equal(weatherTopic(sky({ ground: .8 }), 9, .5), 'after');
  assert.equal(weatherTopic(sky({ kind: 'snow' }), 9, .5), 'snow');
  for (const k of ['drizzle', 'downpour', 'shelter', 'thunder', 'gust', 'after', 'heat', 'calima', 'snow', 'sagrada', 'batllo', 'window', 'lizard']) assert.ok(remarks[k].length >= 3, k);
  assert.ok(!fits('chat-07', sky({ rain: 1 }), 14));
  assert.equal(placeTopic({ x: 1122, z: -2396 }, {}, .1), 'sagrada');
  assert.equal(placeTopic({ x: 0, z: 0, stop: { kind: 'window' } }, {}, .1), 'window');
  assert.equal(placeTopic({ x: 0, z: 0 }, { travel: 'lizard' }, .1), 'lizard');
});
test('shelter is against the nearest front one can walk to, facing out', () => {
  const panes = [{ x: 6, z: 0, nx: -1, nz: 0 }, { x: -3, z: 0, nx: 1, nz: 0 }];
  const at = shelter({ x: 0, z: 0 }, panes, () => true);
  assert.equal(at.x, -2.5);
  assert.ok(Math.abs(at.yaw + Math.PI / 2) < 1e-9, 'looks away from the wall, towards +x');
  assert.equal(shelter({ x: 0, z: 0 }, panes, x => x > -1).x, 5.5, 'not through what is in the way');
  assert.equal(shelter({ x: 0, z: 0 }, panes, () => false), null);
  assert.ok(crowd.filter(shelters).length > crowd.length * .35);
});
test('snow and dust make people look, slow down and stop for it', () => {
  for (const kind of ['snow', 'calima']) {
    const stops = crowd.map(q => skyStop(q, { kind: 'clear', rain: 0, flash: 0 }, { kind, rain: 0, flash: 0 })).filter(Boolean);
    assert.ok(stops.length > crowd.length * .7);
    assert.ok(hurry(crowd[0], 0, false, kind) < 1);
    assert.equal(marvel(crowd[0], kind, () => .1).kind, kind === 'snow' ? 'flakes' : 'cough');
    assert.equal(marvel(crowd[0], kind, () => .5).kind, 'photo');
    assert.equal(marvel(crowd[0], kind, () => .9), null);
  }
  assert.equal(marvel(crowd[0], 'clear', () => .1), null);
});
