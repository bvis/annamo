import { test } from 'node:test';
import assert from 'node:assert/strict';
import { budget } from '../src/shared/detail.js';
import { careful, fell, heldTo30, lighten, pictureLost, wary, watchPace } from '../src/shared/lighter.js';
import { MobileClock, Pace } from '../src/render/pace.js';

const every = (ms, n = 11) => Array.from({ length: n }, (_, i) => i * ms);

test('a page held to 30 pictures a second is told from one that is busy', () => {
  assert.equal(heldTo30(every(1000 / 30)), true);
  assert.equal(heldTo30(every(1000 / 60)), false);
  assert.equal(heldTo30(every(1000 / 120)), false);
  // busy at first, then at the usual pace
  assert.equal(heldTo30([0, 90, 160, 210, 260, 310, 360, 377, 394, 411, 428]), false);
  assert.equal(heldTo30([0, 33, 67]), false, 'too few to tell');
});
test('a page out of sight does not wait for pictures', async () => {
  const page = { requestAnimationFrame() {}, setTimeout, clearTimeout };
  assert.equal(await watchPace(page, 5), false);
});
test('after a fault a phone draws less until enough minutes went well, longer each time', () => {
  const once = fell(null), twice = fell({ ...once, good: 40 });
  assert.equal(careful(null), false);
  assert.equal(careful(once), true);
  assert.equal(careful({ ...once, good: 30 }), false);
  assert.equal(careful({ ...twice, good: 30 }), true);
  assert.equal(careful({ ...twice, good: 60 }), false);
});
test('lighter is less of everything on every phone, and as sharp', () => {
  for (const b of [budget(390, 844, 4), budget(412, 915, 8, 8)]) {
    const l = lighten(b);
    for (const k of ['cars', 'people', 'shadow', 'near', 'reach']) assert.ok(l[k] < b[k], k);
    assert.equal(l.share, b.share);
  }
});

/** Rides with the browser offering a picture every `gap(seconds)` ms, a little early or late. Says how many were drawn. */
function ride(clock, from, to, gap) {
  let drawn = 0, k = 0;
  for (let now = from; now < to; now += gap) if (clock.due(now + (gap > 20 && k++ % 2 ? 2.5 : 0))) drawn++;
  return drawn;
}
test('in low power mode every picture the browser gives is drawn, and 60 comes back with it', () => {
  const clock = new MobileClock(true);
  assert.equal(ride(clock, 1, 10000, 1000 / 30), 300);
  assert.equal(clock.rate, 30);
  ride(clock, 10000, 13000, 1000 / 60);
  assert.equal(clock.held, false);
  assert.ok(ride(clock, 13000, 23000, 1000 / 60) > 590);
});
test('a fault is counted once, from the note of a cut-off ride or a lost picture', t => {
  const kept = new Map();
  globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  globalThis.document = { visibilityState: 'visible' };
  t.after(() => { delete globalThis.localStorage; delete globalThis.document; });
  assert.equal(wary(false), false);
  pictureLost();
  assert.equal(wary(true), true); // both tell of the same ride
  assert.equal(wary(false), true);
  assert.deepEqual([...kept].filter(([k]) => k.endsWith('lighter')).map(([, v]) => JSON.parse(v)), [{ falls: 1, good: 0 }]);
});
test('low power mode that is turned on during a ride is noticed', () => {
  const clock = new MobileClock();
  ride(clock, 1, 10000, 1000 / 60);
  assert.equal(clock.held, false);
  ride(clock, 10000, 22000, 1000 / 30);
  assert.equal(clock.held, true);
  clock.reset(); // the menu
  assert.equal(clock.rate, 30);
});
test('a phone that is slow by itself is not taken for one that saves power', () => {
  // each picture drawn takes 30 ms, those left out come at once
  const clock = new MobileClock();
  let busy = 0, held = false;
  for (let i = 1; i < 6000; i++) {
    const now = i * 1000 / 60;
    if (now < busy) continue;
    if (clock.due(now)) busy = now + 30;
    held ||= clock.held;
  }
  assert.equal(held, false);
});
test('the picture is sharp again once the pace is known to be the browser\'s', () => {
  const pace = new Pace();
  for (let i = 0; i < 120; i++) pace.step(1 / 30);
  assert.ok(pace.scale < 1);
  pace.sharpen();
  assert.equal(pace.scale, 1);
});
