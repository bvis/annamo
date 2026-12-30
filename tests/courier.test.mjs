import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Courier, NEAR, PACE, clock, fee, highway, limit, pay } from '../src/player/courier.js';
import { COURIER } from '../cities/barcelona/facts.js';
import { COURIER as ROMA } from '../cities/roma/facts.js';
const from = dir => f => JSON.parse(readFileSync(new URL(dir + f, import.meta.url))), read = from('../public/world/'), roma = from('../cities/roma/public/world/');
const here = read('courier.json'), plan = here, tiles = read => new Set(read('city.json').tiles.map(t => t.join()));

test('highways are told from streets that are only called Ronda', () => {
  for (const n of ['Ronda de Dalt', 'Ronda Litoral', 'Ronda del Litoral', 'Ronda del Mig', 'Túnel de la Rovira', 'Nus de la Trinitat', 'B-20']) assert.ok(highway(n), n);
  for (const n of ['Ronda de Sant Antoni', 'Ronda de Sant Pere', 'Carrer del Túria', '', undefined]) assert.ok(!highway(n), String(n));
  assert.ok(highway('Carrer de la Marina', [1, 2]), 'a road with heights of its own');
});

test('no door and no route is on a highway', () => {
  assert.deepEqual(plan.doors.map(d => d.name), COURIER.map(d => d[0]), 'run tools/world/courier.mjs --write');
  const fast = new Map(), T = 400;
  for (let I = -12; I < 8; I++) for (let J = -12; J < 8; J++) { let f; try { f = read(`${I}_${J}.json`); } catch { continue; }
    for (const [id, t] of Object.entries(f)) { const [i, j] = id.split('_').map(Number); for (const e of t.edges ?? []) { if (!highway(e[4], e[8])) continue; let x = i * T, z = j * T, px, pz; for (let k = 0; k < e[5].length; k += 2) { x += e[5][k] * .1; z += e[5][k + 1] * .1; const n = k ? Math.max(1, Math.ceil(Math.hypot(x - px, z - pz) / 10)) : 1; for (let q = 1; q <= n; q++) { const X = k ? px + (x - px) * q / n : x, Z = k ? pz + (z - pz) * q / n : z, key = Math.floor(X / 100) + ',' + Math.floor(Z / 100); (fast.get(key) ?? fast.set(key, []).get(key)).push([X, Z, e[4]]); } px = x; pz = z; } } } }
  assert.ok(fast.size > 200);
  for (const d of plan.doors) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const [x, z, n] of fast.get((Math.floor(d.x / 100) + a) + ',' + (Math.floor(d.z / 100) + b)) ?? []) assert.ok(Math.hypot(x - d.x, z - d.z) > 75, `${d.name} is by ${n}`);
});

for (const [city, plan, open, doors] of [['Barcelona', here, tiles(read), COURIER], ['Rome', roma('courier.json'), tiles(roma), ROMA]]) test(`${city}: every route leads from door to door through the city, as long as it says`, () => {
  assert.deepEqual(plan.doors.map(d => [d.name, d.parcel]), doors, 'run tools/world/courier.mjs --write');
  const n = plan.doors.length; assert.equal(Object.keys(plan.routes).length, n * (n - 1));
  for (const r of new Courier(plan).routes) {
    const l = r.line, name = `${r.from.name} to ${r.to.name}`; let m = 0; for (let i = 2; i < l.length; i += 2) m += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]);
    assert.ok(Math.hypot(l[0] - r.from.x, l[1] - r.from.z) < 2 && Math.hypot(l.at(-2) - r.to.x, l.at(-1) - r.to.z) < 2, name); assert.ok(Math.abs(m - r.m) < 60 + r.m * .02, `${name}: ${m} for ${r.m}`);
    for (let i = 0; i < l.length; i += 2) assert.ok(open.has(Math.floor(l[i] / 400) + ',' + Math.floor(l[i + 1] / 400)), name);
  }
});

test('the time is realistic and pays', () => {
  assert.equal(limit(3000, 'bike'), 575); assert.ok(limit(3000, 'foot') > limit(3000, 'bike')); assert.ok(PACE.bike * 3.6 > 15 && PACE.bike * 3.6 < 25);
  assert.equal(clock(575), '9:35'); const quick = pay(3000, 300, 575), just = pay(3000, 570, 575), late = pay(3000, 600, 575);
  assert.equal(quick.base, fee(3000)); assert.ok(quick.tip > just.tip && just.tip >= 0); assert.ok(late.base < just.base && late.base > 0 && !late.tip);
});

for (const [city, routes] of [['Barcelona', plan], ['Rome', roma('courier.json')]]) test(`${city}: random offers stay nearby and refresh without immediate repeats`, () => {
  const c = new Courier(routes, null, () => 0);
  const initial = c.offers(0, 0);
  const otherDraw = new Courier(routes, null, () => .999).offers(0, 0);
  assert.notDeepEqual(otherDraw, initial);
  assert.deepEqual(initial.map(r => r.m < 2600 ? 'short' : r.m < 5000 ? 'medium' : 'long'), ['short', 'medium', 'long']);
  assert.equal(new Set(initial.map(r => r.from)).size, 3);
  assert.strictEqual(c.offers(10, -5), initial);
  c.more();
  const refreshed = c.offers(10, -5);
  assert.ok(refreshed.every(r => !initial.includes(r)));

  const { x, z } = routes.doors.at(-1);
  assert.ok(Math.hypot(x - 10, z + 5) > 400);
  const nearby = c.offers(x, z);
  assert.ok(nearby.every(r => !refreshed.includes(r)));
  const band = r => r.m < 2600 ? 0 : r.m < 5000 ? 1 : 2;
  for (const offer of nearby) {
    const pickups = [...new Set(c.routes.filter(r => band(r) === band(offer)).map(r => r.from))];
    pickups.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    assert.ok(pickups.slice(0, 4).includes(offer.from));
  }
});

test('a range with a single route keeps offering it when refreshed', () => {
  const c = new Courier({
    doors: [{ x: 0, z: 0 }, { x: 100, z: 0 }],
    routes: { '0>1': [100, [0, 0, 100, 0]] }
  });
  const [route] = c.offers(0, 0);
  assert.ok(route);
  c.more();
  assert.deepEqual(c.offers(0, 0), [route]);
});

test('a delivery: pick up, no other vehicle, deliver, best time kept', () => {
  const c = new Courier(plan, null, () => 0), jobs = c.offers(0, 0);
  const go = seconds => { c.take({ ...jobs[0], parcel: 'x' }); const { from, to } = c.job;
    assert.ok(!c.carrying); c.tick(50); assert.equal(c.step(from.x + NEAR + 1, from.z, 0, 'bike'), null); assert.ok(c.step(from.x, from.z, 9, 'bike').stop); assert.equal(c.step(from.x, from.z, 0, 'aranya'), null);
    assert.ok(c.step(from.x, from.z, 0, 'bike').got); assert.equal(c.job.t, 0); assert.ok(c.carrying && c.leg); assert.ok(c.may('foot') && c.may('bike') && !c.may('car') && !c.may('aranya'));
    c.tick(seconds); assert.equal(c.step(from.x, from.z, 0, 'bike'), null); return c.step(to.x, to.z, 1, 'foot'); };
  const first = go(200); assert.ok(first.paid && !first.late && !first.record); assert.equal(c.best(jobs[0], 'bike'), 200); assert.ok(!c.on && c.may('car'));
  assert.ok(c.offers(0, 0).every(r => !jobs.includes(r)));
  assert.ok(go(150).record); assert.equal(c.best(jobs[0], 'bike'), 150); assert.ok(go(9999).late); assert.equal(c.best(jobs[0], 'bike'), 150); assert.equal(c.record.done, 3);
  assert.equal(new Courier(plan, JSON.parse(JSON.stringify(c.record))).best(jobs[0], 'bike'), 150);
});
