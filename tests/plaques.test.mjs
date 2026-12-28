import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as roma from '../cities/roma/facts.js';
// The corners are worked out without any drawing, so what draws is left out here.
registerHooks({ resolve: (s, c, next) => /\/(util|signs)\.js$/.test(s) && c.parentURL?.endsWith('plaques.js') ? { url: 'data:text/javascript,export const THREE={},canvas=0,hang=0,plates=0,forget=0', shortCircuit: true } : next(s, c) });
const { lines, placePlaques, streetOf, written } = await import('../src/buildings/plaques.js');

// A house of 20 by 12 metres. Fronts run from x, z along -dx, -dz and look along dz, -dx, as in raise().
const front = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len; return { x: x1, z: z1, dx, dz, nx: dz, nz: -dx, len, y: 4.6, top: 18, hood: 'Prati' }; };
const house = [front(0, 0, 20, 0), front(20, 0, 20, 12)], names = [['Via Orazio', [[-50, -8, 26, -8]]], ['Via Ovidio', [[27, -40, 27, 60]]]];

test('a corner has a plate for each of its two streets, on the wall that runs along it', () => {
  const l = placePlaques(house, names, { Prati: 'R. XXII' });
  assert.deepEqual(l.map(p => p.name).sort(), ['Via Orazio', 'Via Ovidio']);
  for (const p of l) { assert.ok(Math.hypot(p.x - 20, p.z) < 1, 'by the corner'); assert.ok(p.x > 20 || p.z < 0, 'before the wall'); assert.equal(p.hood, 'R. XXII'); }
});
test('no plates in a corner that goes in, in a straight row, or where the city has none', () => {
  const inner = [front(0, 0, 20, 0), front(20, 0, 20, -12)];
  assert.equal(placePlaques(inner, [...names, ['Via Tacito', [[12, -40, 12, 60]]]], { Prati: 'R. XXII' }).length, 0);
  assert.equal(placePlaques([front(0, 0, 20, 0), front(20, 0, 40, 0)], names, { Prati: 'R. XXII' }).length, 0);
  assert.equal(placePlaques(house, names, { Borgo: 'R. XIV' }).length, 0);
});
test('a street behind the house or across the front does not count', () => {
  const f = house[0];
  assert.equal(streetOf([['Behind', [[-50, 20, 50, 20]]]], 10, 0, f), null); assert.equal(streetOf([['Across', [[10, -30, 10, -2]]]], 10, 0, f), null);
});
test('names are cut into lines of about one length, with the numbers of popes and kings', () => {
  assert.deepEqual(lines('VIA COLA DI RIENZO'), ['VIA COLA', 'DI RIENZO']); assert.deepEqual(lines('VIA'), ['VIA']);
  assert.equal(written('Via Gregorio Settimo', roma.PLAQUES.numerals), 'VIA GREGORIO VII'); assert.equal(written('Lungotevere in Sassia', roma.PLAQUES.numerals), 'LUNGOTEVERE IN SASSIA');
});
