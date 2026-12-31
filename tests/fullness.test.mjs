import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Fullness, TOP, fillStreet, street } from '../src/render/fullness.js';
import { budget } from '../src/shared/detail.js';

/** Rides for some seconds on a device whose frame time follows from the level. `spent`: fewer dots were tried and did not do. */
function ride(full, seconds, time, spent = true) {
  let changes = 0;
  for (let t = 0; t < seconds;) {
    const dt = time(full.level);
    t += dt;
    if (full.step(dt, true, spent)) changes++;
  }
  return changes;
}
const even = () => 1 / 60;

test('a phone starts with its budget and gets more, a computer ends with all there was', () => {
  const small = budget(390, 844, 4), computer = { cars: 180, people: 380, reach: 1 };
  assert.deepEqual(street(0, small, true), { cars: small.cars, people: small.people, reach: small.reach });
  assert.deepEqual(street(TOP, computer, false), computer);
  for (const [most, phone] of [[small, true], [computer, false]]) for (let l = 1; l <= TOP; l++)
    for (const k of ['cars', 'people', 'reach']) assert.ok(street(l, most, phone)[k] > street(l - 1, most, phone)[k], k);
});
test('an even ride fills the street, one step at a time', () => {
  const full = new Fullness(0, 20);
  assert.equal(ride(full, 30, even), 1);
  ride(full, 60, even);
  assert.equal(full.level, TOP);
});
test('a step too many is taken back, and not tried again soon', () => {
  const full = new Fullness(0, 20), time = level => level > 1 ? 1 / 45 : 1 / 60;
  ride(full, 600, time);
  assert.equal(full.level, 1);
  assert.ok(ride(full, 1200, time) <= 4);
});
test('the picture softens first, the street empties only after that', () => {
  const full = new Fullness(2, 20), slow = level => 1 / (60 - 12 * level);
  ride(full, 30, slow, false);
  assert.equal(full.level, 2);
  ride(full, 30, slow, true);
  assert.ok(full.level < 2);
});
test('where fewer people do not help they come back', () => {
  const full = new Fullness(2, 20);
  ride(full, 40, () => 1 / 30); // the browser saves power
  assert.equal(full.level, 2);
});
test('nothing changes while the picture is still soft, or for a hitch', () => {
  const full = new Fullness(1, 20);
  for (let t = 0; t < 100; t += 1 / 60) full.step(1 / 60, false, true);
  for (let i = 0; i < 50; i++) full.step(.3, true, true);
  assert.equal(full.level, 1);
});
test('the level is kept for the next ride and reaches the traffic and the people', () => {
  const kept = new Map(), store = { get: (k, usual) => kept.get(k) ?? usual, set: (k, v) => kept.set(k, v) };
  let cars = 0, reach = 0;
  const people = {}, game = () => fillStreet({ traffic: { allow: n => { cars = n; } }, people, see(k) { reach = k; }, store, budget: budget(390, 844, 4) });
  const first = game();
  assert.deepEqual([cars, people.count], [16, 35]);
  for (let t = 0; t < 30; t += 1 / 60) first.step(1 / 60, true, false);
  assert.equal(first.level, 1);
  assert.ok(cars > 16 && people.count > 35 && reach > .54);
  assert.equal(game().level, 1);
});
