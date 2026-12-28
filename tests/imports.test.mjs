import test from 'node:test';
import assert from 'node:assert/strict';
import { edges, importsOf, layer, report, wrongWay } from '../tools/imports.mjs';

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

test('The report tells new wrong imports from known ones', () => {
  const before = { 'render/a.js': `import '../sky/b.js';`, 'sky/b.js': '', 'shared/c.js': '' };
  const now = { ...before, 'render/a.js': `\nimport '../sky/b.js';`, 'shared/c.js': `import '../sky/b.js';` };
  const { fresh, text } = report(edges(now), edges(before));
  assert.deepEqual(fresh, [{ from: 'shared/c.js', to: 'sky/b.js', line: 1 }]);
  assert.match(text, /2 of 2 imports in `src\/` go the wrong way, 1 of them new\./);
  assert.match(report([]).text, /0 of 0/);
});
