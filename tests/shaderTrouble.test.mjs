import test from 'node:test';
import assert from 'node:assert/strict';
import { mark, paint, PAINTS, refused, watchShaders } from '../src/render/shaderTrouble.js';

const gl = { getProgramInfoLog: () => 'too many', getShaderInfoLog: () => '', getShaderSource: s => s };
function city() {
  const wall = { material: { fronts: {} } }, tree = { material: {} }, renderer = { debug: {} };
  watchShaders(renderer, { traverse: f => [wall, tree, {}].forEach(f) });
  return { wall, tree, refuse: source => renderer.debug.onShaderError(gl, {}, '', source) };
}
const quiet = t => t.mock.method(console, 'error', () => {});

test('houses get a simpler paint each time the graphics card refuses theirs, and never run out', t => {
  quiet(t); paint.level = 0; const { wall, tree, refuse } = city();
  refuse('a\n' + mark(0) + 'b');
  assert.equal(paint.level, 1); assert.ok(wall.material.needsUpdate); assert.ok(!tree.material.needsUpdate);
  refuse(mark(0)); assert.equal(paint.level, 1, 'a street still in the old paint');
  refuse(mark(1)); refuse(mark(2)); assert.equal(paint.level, PAINTS - 1);
});
test('another refused shader is noted and leaves the houses alone', t => {
  quiet(t); paint.level = 0; refused.length = 0; const { wall, refuse } = city();
  refuse('void main(){}');
  assert.equal(paint.level, 0); assert.ok(!wall.material.needsUpdate); assert.deepEqual(refused, ['too many']);
});
