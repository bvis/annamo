/* Writes hand-built vehicles in the same form as convert.mjs. */
import fs from 'node:fs';
import * as T from 'three';

// Corners that agree in place, direction and make become one.
function pack(parts, FINE) {
  const key = new Map(), p = [], v = [], c = [], m = [], ix = [];
  for (const [g, make] of parts) {
    const at = g.attributes.position, to = g.attributes.normal;
    const color = new T.Color(make.color).toArray().map(x => Math.round(Math.sqrt(x) * 255));
    const stuff = [Math.round((make.paint ?? 0) * 255), Math.round(make.rough * 255), Math.round((make.metal ?? 0) * 255), make.lamp ?? 0];
    for (let i = 0; i < at.count; i++) {
      const place = [at.getX(i), at.getY(i), at.getZ(i)].map(x => Math.round(x * FINE));
      const way = [to.getX(i), to.getY(i), to.getZ(i)].map(x => Math.round(x * 127));
      const id = [...place, ...way, ...color, ...stuff].join();
      let j = key.get(id);
      if (j === undefined) {
        key.set(id, j = p.length / 3);
        p.push(...place); v.push(...way, 0); c.push(...color, 255); m.push(...stuff);
      }
      ix.push(j);
    }
  }
  const b64 = a => Buffer.from(a.buffer).toString('base64');
  return { n: p.length / 3, t: ix.length / 3, p: b64(new Int16Array(p)), v: b64(new Int8Array(v)), c: b64(new Uint8Array(c)), m: b64(new Uint8Array(m)), i: b64(new Uint16Array(ix)) };
}

export function write(name, draw, fine) {
  const lods = [0, 1, 2].map(l => [pack(draw(l), fine)]);
  const size = [0, 0, 0];
  for (const [g] of draw(0)) {
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      size[0] = Math.max(size[0], Math.abs(a.getZ(i)) * 2);
      size[1] = Math.max(size[1], Math.abs(a.getX(i)) * 2);
      size[2] = Math.max(size[2], a.getY(i));
    }
  }
  const [l, w, h] = size.map(x => +x.toFixed(3));
  fs.writeFileSync(new URL(`../../../public/models/${name}.json`, import.meta.url), JSON.stringify({ l, w, h, lods, fine }));
  console.log(name, l, w, h, lods.map(q => q[0].t));
}
