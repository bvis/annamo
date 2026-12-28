import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { describe, edges, importsOf, layer, read, wrongWay } from '../tools/imports.mjs';

test('Dependencies go from main.js to features, to render, to shared', () => {
  assert.deepEqual(['shared/ring.js', 'render/post.js', 'sky/sky.js', 'landmarks/deep/a.js', 'main.js'].map(layer), [0, 1, 2, 2, 3]);
  const pairs = [['main.js', 'sky/a.js'], ['sky/a.js', 'traffic/b.js'], ['sky/a.js', 'render/c.js'], ['render/c.js', 'shared/d.js'], ['render/c.js', 'sky/a.js'], ['shared/d.js', 'render/c.js'], ['sky/a.js', 'main.js']];
  assert.deepEqual(wrongWay(pairs.map(([from, to]) => ({ from, to }))).map(e => `${e.from} ${e.to}`),
    ['render/c.js sky/a.js', 'shared/d.js render/c.js', 'sky/a.js main.js']);
});

test('Every kind of relative import is found, on its line, and comments are not', () => {
  const source = `import { a } from './a.js';
import './b.js';
/* import './no.js';
*/ export * from "../c.js";
// import './no.js';
import * as THREE from 'three';
import {
  d } from './d.js';
const later = () => import('./e.js');`;
  assert.deepEqual(importsOf(source).map(i => [i.path, i.line]), [['./a.js', 1], ['./b.js', 2], ['../c.js', 4], ['./d.js', 8], ['./e.js', 9]]);
});

test('No import in src/ goes the wrong way', () => {
  const now = { 'render/a.js': `import '../sky/b.js';`, 'sky/b.js': `import '../shared/c.js';`, 'shared/c.js': '' };
  assert.deepEqual(describe(wrongWay(edges(now))), ['src/render/a.js:1 uses sky/b.js']);
  const all = edges(read(fileURLToPath(new URL('..', import.meta.url)))); assert.ok(all.length > 500);
  assert.deepEqual(describe(wrongWay(all)), [], 'see docs/adr/0001-folders-and-typescript.md');
});
