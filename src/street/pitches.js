/* Soccer pitches: mown stripes, painted lines, goals with nets and a fence round them. Flat or nearly so, and few triangles, since they are
   mostly seen from above. A pitch is laid by the square its middle is in. */
import pitches from '#city/pitches';
import { THREE, canvas, merge, rod } from '../shared/util.js';
import { photo } from '../buildings/textures.js';
import { H, TILE, Drape } from '../shared/land.js';
import { onPitch, toMap, sizes, strokes, fenceStretches } from './pitchPlan.js';

/** The pitches that reach into a tile, and those it lays itself. */
export function pitchesOf(i, j) {
  const own = [], near = [];
  for (const p of pitches) {
    const [x, z, , L] = p, r = L / 2 + 5;
    if (x + r > i * TILE && x - r < (i + 1) * TILE && z + r > j * TILE && z - r < (j + 1) * TILE) near.push(p);
    if (Math.floor(x / TILE) === i && Math.floor(z / TILE) === j) own.push(p);
  }
  return { own, near };
}

let kit = null;
/** Wire netting: see-through, and fading into a light haze far off. */
function netting(color, opacity, cell) {
  const c = canvas(64), g = c.getContext('2d');
  g.strokeStyle = color; g.lineWidth = 5;
  for (const [a, b, d, e] of [[0, 0, 64, 64], [0, 64, 64, 0]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); }
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.repeat.set(1 / cell, 1 / cell); map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, opacity, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .8, userData: { retro: 'none' } });
}
function wares() {
  const flat = (o, k) => new THREE.MeshStandardMaterial({ roughness: .95, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k, ...o });
  const grass = color => {
    const m = flat({ map: photo('grass'), color }, 4);
    m.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv=(position.xz+modelMatrix[3].xz)/1.3;\n#endif'); };
    m.customProgramCacheKey = () => 'pitch grass'; return m;
  };
  return { light: grass('#d3efb8'), dark: grass('#b4d49c'), line: flat({ color: '#e4e6dc' }, 6), frame: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), net: netting('#f2f2ee', .75, .25), fence: netting('#8d9596', .7, .3) };
}

/** Upright pieces of netting, or sloping ones: each a quad with its own measure along and up. */
function sheets() {
  const P = [], U = [], I = [];
  return {
    quad(a, b, c, d, w, h) { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); U.push(0, 0, w, 0, w, h, 0, h); I.push(k, k + 1, k + 2, k, k + 2, k + 3); },
    geo() { if (!I.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
  };
}

/** Lays the pitches of one tile. */
export function* layPitches(t, list) {
  if (!list.length) return;
  kit ??= wares();
  const light = new Drape(t.ox, t.oz), dark = new Drape(t.ox, t.oz), lines = new Drape(t.ox, t.oz), frames = [], nets = sheets(), fences = sheets();
  for (const p of list) {
    const [, , , L, W] = p, at = toMap(p), local = (u, v) => { const [x, z] = at(u, v); return [x - t.ox, z - t.oz]; };
    const over = (d, lift, ...corners) => d.poly([corners.flatMap(([u, v]) => local(u, v))], lift);
    /** A place in the air: y metres over the ground under it. */
    const up = (u, v, y) => { const [x, z] = at(u, v); return [x - t.ox, H(x, z) + y, z - t.oz]; };
    const m = sizes(L, W), x = m.length / 2, bands = Math.max(6, Math.round((L + 2) / 6) & ~1), band = (L + 2) / bands;
    for (let i = 0; i < bands; i++) { const a = -L / 2 - 1 + i * band; over(i % 2 ? dark : light, .19, [a, -W / 2 - 1], [a + band, -W / 2 - 1], [a + band, W / 2 + 1], [a, W / 2 + 1]); }
    yield;
    for (const [a, b, c, d] of strokes(L, W)) {
      const l = Math.hypot(c - a, d - b); if (l < .01) continue;
      // a little longer than it is, so that corners close
      const du = (c - a) / l * .07, dv = (d - b) / l * .07;
      over(lines, .2, [a - du + dv, b - dv - du], [c + du + dv, d + dv - du], [c + du - dv, d + dv + du], [a - du - dv, b - dv + du]);
    }
    yield;
    const [wide, high] = m.goal, g = wide / 2, back = high * .7;
    for (const e of [-1, 1]) {
      const bar = (a, b, r = .06) => frames.push(rod(a, b, r, '#f1f1ee', r, 5));
      for (const f of [-g, g]) { bar(up(e * x, f, 0), up(e * x, f, high)); bar(up(e * x, f, high), up(e * (x + back * .6), f, high * .9), .03); bar(up(e * (x + back * .6), f, high * .9), up(e * (x + back), f, 0), .03); }
      bar(up(e * x, -g, high), up(e * x, g, high));
      const roof = [up(e * (x + back * .6), -g, high * .9), up(e * (x + back * .6), g, high * .9)], foot = [up(e * (x + back), -g, 0), up(e * (x + back), g, 0)];
      nets.quad(up(e * x, -g, high), up(e * x, g, high), roof[1], roof[0], wide, back * .6);
      nets.quad(roof[0], roof[1], foot[1], foot[0], wide, high);
      for (const f of [0, 1]) { const v = f ? g : -g; nets.quad(up(e * x, v, 0), foot[f], roof[f], up(e * x, v, high), back, high); }
    }
    const posts = new Map(); // one post where two stretches meet, as high as the higher one
    const post = (u, v, h) => { const k = u.toFixed(1) + ' ' + v.toFixed(1); if (!(posts.get(k)?.[2] >= h)) posts.set(k, [u, v, h]); };
    for (const [a, b, c, d, h] of fenceStretches(p)) {
      const l = Math.hypot(c - a, d - b), A = up(a, b, 0), B = up(c, d, 0), Ah = up(a, b, h), Bh = up(c, d, h);
      fences.quad(A, B, Bh, Ah, l, h);
      post(a, b, h); post(c, d, h);
      frames.push(rod(Ah, Bh, .035, '#5d6668', .035, 4));
      const [ax, az] = at(a, b), [cx, cz] = at(c, d); t.solid.push([ax, az, cx, cz]);
    }
    for (const [u, v, h] of posts.values()) frames.push(rod(up(u, v, -.3), up(u, v, h), .05, '#5d6668', .05, 4));
    yield;
  }
  const add = (g, mat, shade = true) => { if (!g) return; const o = new THREE.Mesh(g, mat); o.receiveShadow = shade; o.name = 'pitch'; t.own(o); };
  for (const [d, k] of [[light, 'light'], [dark, 'dark'], [lines, 'line']]) add(d.geo(), kit[k]);
  add(merge(frames), kit.frame);
  add(nets.geo(), kit.net, false); add(fences.geo(), kit.fence, false);
}
