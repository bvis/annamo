import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { land, Drape } from '../src/shared/land.js';
import { TILE, N, CELL, OPEN, WOOD, SCRUB, forestStrips, decode, spots, ground, farGround, FAR_SINK } from '../src/nature/forestRules.js';

const forest = JSON.parse(readFileSync(new URL('../public/world/forest.json', import.meta.url)));

test('every tile of forest.json holds two bits for each of its cells', () => {
  assert.equal(forest.cell, CELL);
  assert.ok(Object.keys(forest.tiles).length > 100);
  for (const [k, text] of Object.entries(forest.tiles)) {
    assert.match(k, /^-?\d+_-?\d+$/);
    assert.equal(Buffer.from(text, 'base64').length, N * N / 4);
    assert.ok(!decode(text).includes(3), k);
  }
});

test('trees are the same every time and stay inside their tile', () => {
  const cells = new Uint8Array(N * N).fill(1), a = spots(cells, -12, -9);
  assert.deepEqual(a, spots(cells, -12, -9));
  assert.equal(a.length, N * N);
  assert.ok(a.every(([x, z]) => x > 0 && z > 0 && x < 400 && z < 400));
  assert.ok(a.some(t => t[2] === 0) && a.some(t => t[2] === 1));
  assert.ok(spots(cells.fill(2), 0, 0).length < N * N / 2);
});

test('in a built tile no trunk stands on a road, a house or the pavement beside them', () => {
  const W = { edges: [[0, 1, 0, 8, 1, [0, 100, 400, 100]]], units: [{ rings: [[200, 200, 220, 200, 220, 220, 200, 220]] }],
    green: [['forest', [[0, 0, 400, 0, 400, 130, 0, 130]]], ['court', [[300, 300, 340, 300, 340, 340, 300, 340]]]], trees: [[50, 300]] };
  const paved = (x, z) => Math.abs(z - 100) > 4, { tree, floor } = ground(W, paved);
  assert.ok(!tree(100, 101), 'roadway');
  assert.ok(!tree(100, 105), 'kerb');
  assert.ok(tree(100, 109), 'mapped wood beside the road');
  assert.ok(!tree(210, 210), 'house');
  assert.ok(!tree(198, 210), 'at the wall of a house');
  assert.ok(!tree(196, 210), 'pavement in front of a house');
  assert.ok(!tree(320, 320), 'court');
  assert.ok(!tree(51, 301), 'a surveyed tree');
  assert.ok(tree(100, 350) && floor(100, 350), 'the inside of a block gets trees and a floor');
  assert.ok(!floor(100, 60), 'no floor over a mapped green');
  assert.ok(!floor(100, 108), 'no floor beside a road');
  assert.ok(!ground(W, () => false).tree(100, 350), 'bare roadway never');
  const edge = ground({ ...W, floor: [[[0, 0, 400, 0, 400, 320, 0, 320]]] }, (x, z) => z < 320 && paved(x, z));
  assert.ok(edge.tree(100, 350) && edge.beyond(100, 350), 'open land past the city line');
  assert.ok(!edge.tree(100, 101), 'but not the roadway within it');
});

test('far trees stand on the ground that is drawn there', () => {
  const city = { tiles: [[0, 0]], beyond: { n: 3, m: 3, s: 100, x0: 1000, z0: 1000, d: [10, 0, 0, 10, 0, 0, 0, 0, 0] } };
  const h = farGround(city, (x, z) => x * .1 + z * .2);
  assert.ok(Math.abs(h(130, 250) - (13 + 50 - FAR_SINK)) < 1e-9);
  assert.equal(h(1000, 1000), 10);
  assert.equal(h(1000, 1100), 20);
});

test('woodland grass is visible from above on folded terrain', () => {
  land.load(JSON.parse(readFileSync(new URL('../public/world/heights.json', import.meta.url))));
  const cells = new Uint8Array(N * N).fill(WOOD);
  const surface = new Drape(0, 0);
  const rings = forestStrips(cells, () => true);
  assert.equal(rings.length, 1);
  for (const ring of rings) surface.convex(ring, .16);
  const { p, i } = surface;
  let area = 0;
  for (let k = 0; k < i.length; k += 3) {
    const a = i[k] * 3, b = i[k + 1] * 3, c = i[k + 2] * 3;
    const up = (p[b+2]-p[a+2]) * (p[c]-p[a]) - (p[b]-p[a]) * (p[c+2]-p[a+2]);
    assert.ok(up >= 0, 'forest floor was back-facing');
    area += up / 2;
  }
  assert.equal(area, TILE * TILE);
});

test('grass continues below surveyed trees and scrub while keeping paths and developed areas clear', () => {
  const box = x => [[x, 0, x+16, 0, x+16, 160, x, 160]];
  const W = { trees: [[12, 84]], green: [['court', box(40)], ['grass', box(80)]],
    pond: [[box(120)]], units: [{ rings: box(160) }], slabs: [box(200)] };
  const { floor, tree } = ground(W, x => x < 240.5 || x >= 243.5);
  const cells = new Uint8Array(N * N).fill(SCRUB);
  cells[10 * N + 1] = OPEN;
  cells.fill(OPEN, N * 25);
  const strips = forestStrips(cells, floor);
  const covered = (x,z) => strips.some(([x0,z0,,z1,x1]) => x >= x0 && x < x1 && z >= z0 && z < z1);
  assert.ok(!tree(12,84) && covered(12,84));
  assert.equal(cells[10 * N + 1], OPEN, 'the grass fill must not add trees');
  for (const x of [44, 84, 124, 164, 204, 242]) assert.ok(!covered(x,12), String(x));
  assert.ok(covered(238,12) && covered(246,12));
  assert.ok(!covered(12,300), 'unmapped open land');
});

test('a woodland clearing crossing tile edges stays green without covering isolated open ground', () => {
  const cells = new Uint8Array(N * N).fill(WOOD);
  for (let j = 0; j < N; j++) cells.fill(OPEN, j * N, j * N + 2);
  const west = new Uint8Array(N * N).fill(SCRUB);
  const boundary = strips => strips.some(([x, z, , end]) => x === 0 && z <= 200 && end > 200);
  assert.ok(!boundary(forestStrips(cells, () => true)));
  assert.ok(boundary(forestStrips(cells, () => true, (i,j) => i === -1 && j === 0 ? west : null)));
});

test('a broad clearing surrounded by trees gets grass while nearby mapped paving stays clear', () => {
  const cells = new Uint8Array(N * N).fill(WOOD);
  for (let j = 17; j < 33; j++) cells.fill(OPEN, j * N + 17, j * N + 33);
  const square = [[202, 196, 218, 196, 218, 216, 202, 216]];
  const { floor } = ground({ green: [['pavers', square]] }, () => true);
  const covered = (x, z) => forestStrips(cells, floor).some(([x0, z0, , z1, x1]) => x >= x0 && x < x1 && z >= z0 && z < z1);
  assert.ok(covered(196, 200), 'the woodland clearing gets a natural surface');
  assert.ok(!covered(208, 200), 'explicit paving keeps its surface');
});
