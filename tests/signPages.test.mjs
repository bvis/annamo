import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { planSignPages } from '../src/buildings/signPages.js';
import { warm } from '../src/render/warm.js';

const makeRows = n => Array.from({ length: n }, (_, i) => [
  (i * 37) % 390, 3.2, (i * 73) % 390, 0, 3.5, 'SHOP ' + i, i % 10, i
]);

test('Sparse tiles keep one lettering page and dense tiles split into <= 1.05 MB quadrant pages', () => {
  assert.deepEqual(planSignPages([]), []);

  const small = planSignPages(makeRows(40), false);
  assert.equal(small.length, 1);
  assert.ok(small[0].width * small[0].pixelHeight <= 1.05e6);

  for (const phone of [false, true]) {
    const rows = makeRows(460);
    const pages = planSignPages(rows, phone);
    assert.ok(pages.length > 1, 'dense tile splits into multiple pages');
    assert.equal(pages.reduce((n, p) => n + p.rows.length, 0), rows.length);
    for (const p of pages) {
      const bytes = p.width * p.pixelHeight;
      assert.ok(bytes <= 1.05e6, `page ${p.width}x${p.pixelHeight} = ${bytes} bytes exceeded budget`);
      // Every page stays inside a single 200 m quadrant for frustum culling.
      const q0 = (p.rows[0][0] > 200 ? 1 : 0) + (p.rows[0][2] > 200 ? 2 : 0);
      assert.ok(p.rows.every(r => ((r[0] > 200 ? 1 : 0) + (r[2] > 200 ? 2 : 0)) === q0));
    }
  }
});

test('warm() uploads each split lettering page in its own frame', () => {
  const pages = planSignPages(makeRows(320), false);
  const root = new THREE.Group();
  for (const p of pages) {
    const tex = new THREE.DataTexture(new Uint8Array(p.width * p.pixelHeight), p.width, p.pixelHeight, THREE.RedFormat);
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    root.add(new THREE.Mesh(new THREE.PlaneGeometry(), mat));
  }
  const uploaded = [];
  const gpu = {
    initTexture: t => uploaded.push(t.image.width * t.image.height),
    getRenderTarget: () => null,
    setRenderTarget: () => {},
    render: () => {}
  };
  const yields = [...warm(gpu, root, new WeakSet())];
  assert.equal(uploaded.length, pages.length);
  assert.ok(uploaded.every(b => b <= 1.05e6));
  assert.ok(yields.length >= pages.length);
});
