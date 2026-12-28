import test from 'node:test';
import assert from 'node:assert/strict';
import { busColor, busMark, boardable, isLong } from '../src/transit/operators.js';
import { sideOf } from '../src/subway/net.js';
import { metres } from '../src/shared/frame.js';
import { seaProximity } from '../src/sound/ambience.js';
import * as barcelona from '../cities/barcelona/facts.js';
import * as roma from '../cities/roma/facts.js';
/* How the game reads what the cities' facts say. */
const buses = { operators: { own: { color: '#111111', mark: '#222222', lines: { X1: '#333333' }, long: ['7'] }, guest: { color: '#444444', closed: true }, '*': { color: '#555555' } } };

test('a bus has the color of its line, else of its operator, else of all others', () => {
  assert.equal(busColor('own', '7', buses), '#111111'); assert.equal(busColor('own', 'X1', buses), '#333333'); assert.equal(busColor('who', '7', buses), '#555555');
  assert.equal(busMark('own', buses), '#222222'); assert.equal(busMark('guest', buses), '#444444');
});
test('which buses are long, and which can be boarded', () => {
  assert.ok(isLong('own', '7', buses)); assert.ok(!isLong('own', '8', buses)); assert.ok(!isLong('guest', '7', buses));
  assert.ok(boardable('own', buses)); assert.ok(boardable('who', buses)); assert.ok(!boardable('guest', buses));
  assert.ok(!boardable('amb', barcelona.BUSES)); assert.ok(boardable('tpl', roma.BUSES));
});
test('exits are told apart by the way they lie', () => {
  const [sea, east] = [barcelona, roma].map(c => (x, z) => sideOf(x, z, c.METRO.sides));
  assert.equal(sea(3, 1), 'mar'); assert.equal(sea(-3, 1), 'muntanya');
  assert.equal(east(3, 1), 'lato est'); assert.equal(east(-3, 1), 'lato ovest'); assert.equal(east(1, 3), 'lato sud'); assert.equal(east(1, -3), 'lato nord');
});
test('degrees turn into metres from the point in frame.json', () => {
  const at = metres({ lat: 60, lon: 10 }); assert.deepEqual(at(10, 60), [0, 0]);
  const [x, z] = at(10.01, 59.99); assert.ok(Math.abs(x - 556.6) < .1); assert.ok(Math.abs(z - 1111.3) < .1);
});
test('one hears the sea by the coast and not in the hills', () => { assert.equal(seaProximity(4000, 0), 1); assert.equal(seaProximity(-3000, -3000), 0); });
