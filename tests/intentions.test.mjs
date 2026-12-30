import test from 'node:test';
import assert from 'node:assert/strict';
import { hash } from '../src/shared/hash.js';
import { intention, queue, schoolPair, speaking } from '../src/people/intentions.js';

test('rush-hour commuters walk faster and browse less than midday shoppers', () => {
  const rhythm = { day: 'weekday', hour: 8.5 };
  const morning = intention(rhythm, .25, false, false);
  const errands = intention({ ...rhythm, hour: 11.5 }, .25, false, false);
  const dog = intention(rhythm, .25, true, false);
  assert.ok(morning.pace > errands.pace && morning.browse < errands.browse);
  assert.ok(dog.pace < errands.pace && dog.browse === 0);
  assert.equal(intention(undefined, .25, false, false), undefined);
  assert.equal(intention({ ...rhythm, day: 'saturday' }, .25, false, false).pace, intention(rhythm, .25, false, true).pace);
});

test('queues stop before blocked pavement and keep their spacing', () => {
  const line = queue(10, 4, 0, 1.1, 0, 4, 0, x => x < 12.2);
  assert.deepEqual(line.map(p => [p.x, p.z]), [[10, 4], [11.1, 4]]);
  assert.equal(queue(10, 4, 0, 1.1, 0, 4, 0, x => Math.abs(x - 10.55) > .01).length, 1);
});

test('a school pair stays on its side of the frontage and needs two clear paths', () => {
  const front = [10, 10, 0, 20], start = 18 - hash(0, 36) * 55 % 18;
  const pair = schoolPair(front, 0, start, () => true);
  assert.equal(pair.length, 2);
  assert.equal(pair[0].size, 1);
  assert.ok(pair[1].size < 1);
  assert.ok(pair.every(p => Math.abs(p.x - 3.6) < 1e-8));
  assert.ok(pair.every(p => p.z > 10));
  assert.deepEqual(schoolPair(front, 0, 0, (_, z) => z < 13), []);
  assert.deepEqual(schoolPair(front, 0, start + 16, () => true), []);
});

test('only one member speaks and all take a turn', () => {
  const member = time => [0, 1, 2].filter(i => speaking(time, 0, i, 3));
  assert.deepEqual([0, 4, 8, 11.7].map(member), [[0], [1], [2], []]);
});
