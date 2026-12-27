import * as THREE from 'three';
import { hash, pick } from './hash.js';
import { H, TILE } from './land.js';
import * as FACTS from '#city/facts';
/* Factories and warehouses: the houses of industrial land (world/industry.json, tools/industry.py). Instead of fronts with windows and
   shops they get walls of sheet metal or brick, roller doors with their docks, roofs as saws or in shallow bays, and here and there a
   chimney, silos or pipes. All of a tile is one mesh for each of its quarters, in one material. */
let data = null; const cells = new Map();
export function loadIndustry() {
  if (!FACTS.INDUSTRY) return Promise.resolve();
  return fetch(FACTS.INDUSTRY).then(r => r.ok ? r.json() : Promise.reject(Error('missing industry'))).then(d => { data = d; cells.clear(); }).catch(e => console.warn(e.message));
}
export function industrial(x, z) {
  if (!data) return false;
  const i = Math.floor(x / TILE), j = Math.floor(z / TILE), k = i + '_' + j; let c = cells.get(k);
  if (c === undefined) cells.set(k, c = data.tiles[k] ? Uint8Array.from(atob(data.tiles[k]), s => s.charCodeAt(0)) : null);
  if (!c) return false;
  const n = TILE / data.cell, a = Math.floor((x - i * TILE) / data.cell), b = Math.floor((z - j * TILE) / data.cell), q = b * n + a;
  return (c[q >> 3] >> (q & 7) & 1) === 1;
}
const linear = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const CLADDING = ['#c9ccc8', '#b4bec6', '#d8d2c2', '#98a8ae', '#e3e1da', '#8fa398', '#cfcdc6', '#d6d8d6', '#7f93a8', '#c2b8a2'].map(linear);
const BRICK = ['#a9664d', '#9a5c48', '#b77b5c'].map(linear), ROOF = ['#9ea2a0', '#b9bab5', '#8a8f92', '#9c6a58', '#c6c5be', '#adb3b6'].map(linear);
const DOORS = ['#4d6d8f', '#8a9094', '#a04436', '#c7c9c6', '#4f6b58', '#d2a634'].map(linear), PALE = linear('#d9d8d2'), DARK = linear('#3b3e40'), GLASS = linear('#48606e'), STEEL = linear('#aeb2b0'), RED = linear('#b4463a'), WHITE = linear('#e6e4dc');
/* what a surface is: */
const SHEET = 0, ROLLER = 1, DECK = 2, BRICKS = 3, PANES = 4, PLAIN = 5;
let shared = null;
function material() {
  if (shared) return shared;
  const m = shared = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .12 });
  m.onBeforeCompile = q => {
    q.vertexShader = 'attribute vec3 face; varying vec3 vFace;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace=face;');
    q.fragmentShader = 'varying vec3 vFace;\n' + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float k=floor(vFace.z+.5); vec2 p=vFace.xy, fw=fwidth(p)+1e-4; float dirt=fract(sin(dot(floor(p/vec2(2.4,7.)),vec2(12.9,78.2)))*437.5);
        if(k==0.||k==2.){ float r=abs(fract(p.x/.34)-.5)*2.; diffuseColor.rgb*=mix(1.,.8+.36*r,smoothstep(.3,.08,fw.x)); diffuseColor.rgb*=.93+.11*dirt; if(k==0.) diffuseColor.rgb*=mix(.72,1.,smoothstep(.1,1.3,p.y)); }
        else if(k==1.){ float r=fract(p.y/.2); diffuseColor.rgb*=mix(.92,.66+.45*r,smoothstep(.16,.05,fw.y)); }
        else if(k==3.){ vec2 g=p/vec2(.5,.16); g.x+=mod(floor(g.y),2.)*.5; vec2 f=fract(g); float joint=max(step(f.x,.06),step(f.y,.16)); diffuseColor.rgb*=mix(.96,(.88+.24*fract(sin(dot(floor(g),vec2(41.3,9.7)))*437.5))*(1.+joint*.35),smoothstep(.25,.07,fw.x)); }
        else if(k==4.){ vec2 f=fract(p/vec2(1.1,.8)); float bar=max(step(f.x,.07),step(f.y,.09)); diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*fract(sin(dot(floor(p/vec2(1.1,.8)),vec2(7.1,3.3)))*91.3)),vec3(.3,.32,.32),bar*smoothstep(.4,.1,fw.x)); }
      }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=abs(vFace.z-4.)<.5?.25:roughness;');
  };
  m.customProgramCacheKey = () => 'factories';
  return m;
}
class Mesh {
  p = []; n = []; c = []; f = []; i = [];
  vert(x, y, z, nx, ny, nz, col, u, v, k) { this.p.push(x, y, z); this.n.push(nx * 127, ny * 127, nz * 127, 0); this.c.push(col[0] * 65535, col[1] * 65535, col[2] * 65535, 0); this.f.push(u, v, k); return this.p.length / 3 - 1; }
  /** Corners anticlockwise as seen from the front: [x, y, z, u, v]. */
  face(pts, nor, col, k) { const a = pts.map(q => this.vert(q[0], q[1], q[2], ...nor, col, q[3], q[4], k)); for (let i = 2; i < a.length; i++) this.i.push(a[0], a[i - 1], a[i]); }
  /** An upright round thing: from y0 to y1, closed on top. */
  drum(x, z, r, y0, y1, col, k, sides = 10, top = col) {
    for (let s = 0; s < sides; s++) {
      const a = s / sides * Math.PI * 2, b = (s + 1) / sides * Math.PI * 2, m = (a + b) / 2;
      this.face([[x + Math.cos(b) * r, y0, z + Math.sin(b) * r, (s + 1) * r * .6, y0], [x + Math.cos(a) * r, y0, z + Math.sin(a) * r, s * r * .6, y0], [x + Math.cos(a) * r, y1, z + Math.sin(a) * r, s * r * .6, y1], [x + Math.cos(b) * r, y1, z + Math.sin(b) * r, (s + 1) * r * .6, y1]], [Math.cos(m), 0, Math.sin(m)], col, k);
      this.face([[x, y1, z, 0, 0], [x + Math.cos(b) * r, y1, z + Math.sin(b) * r, 1, 0], [x + Math.cos(a) * r, y1, z + Math.sin(a) * r, 0, 1]], [0, 1, 0], top, PLAIN);
    }
  }
  /** A box standing on y, turned so that its length runs along (dx, dz). */
  block(x, z, y, dx, dz, len, high, deep, col, k = PLAIN) {
    const nx = dz, nz = -dx, c = (a, b) => [x + dx * a * len / 2 + nx * b * deep / 2, z + dz * a * len / 2 + nz * b * deep / 2], side = (a, b, nor, w) => { const [p, q] = [c(...a), c(...b)]; this.face([[p[0], y, p[1], 0, 0], [q[0], y, q[1], w, 0], [q[0], y + high, q[1], w, high], [p[0], y + high, p[1], 0, high]], nor, col, k); };
    side([1, 1], [-1, 1], [nx, 0, nz], len); side([-1, -1], [1, -1], [-nx, 0, -nz], len); side([1, -1], [1, 1], [dx, 0, dz], deep); side([-1, 1], [-1, -1], [-dx, 0, -dz], deep);
    this.face([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => { const p = c(a, b); return [p[0], y + high, p[1], a, b]; }), [0, 1, 0], col, PLAIN);
  }
  geo() { const g = new THREE.BufferGeometry(), A = (n, a, s, q) => g.setAttribute(n, new THREE.BufferAttribute(a, s, q)); A('position', new Float32Array(this.p), 3); A('normal', new Int8Array(this.n), 4, true); A('color', new Uint16Array(this.c), 4, true); A('face', new Float32Array(this.f), 3); g.setIndex(this.i); return g; }
}
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
const area = r => { let a = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; a += r[i] * r[j + 1] - r[j] * r[i + 1]; } return a / 2; };
/** What of a list of points lies on the side s·(d·p - v) >= 0. */
function clip(P, dx, dz, v, s) {
  const o = [];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], p = (a[0] * dx + a[1] * dz - v) * s, q = (b[0] * dx + b[1] * dz - v) * s; if (p >= 0) o.push(a); if (p * q < 0) { const t = p / (p - q); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  return o;
}
/** The factories of one tile. `take` says whether a house is one, and then draws it. */
export function works(t) {
  const meshes = new Map(), done = new Set(), tanks = data?.tanks[t.i + '_' + t.j] ?? [];
  const at = (x, z) => { const k = (x > 200 ? 1 : 0) + (z > 200 ? 2 : 0); return meshes.get(k) ?? meshes.set(k, new Mesh()).get(k); };
  function build(u, cx, cz, ar) {
    const { b, rings, base } = u, m = at(cx, cz), r = k => hash(b, 71, k), seed = Math.round(cx * 7 + cz * 13);
    const big = ar > 320, h = Math.max(u.h, big ? 6 + r(1) * 3.5 : ar > 90 ? 4.2 + r(1) * 1.5 : u.h);
    const brick = r(2) < .2 && ar < 5000, col = brick ? pick(BRICK, r(3)) : pick(CLADDING, r(3)), kind = brick ? BRICKS : SHEET, roof = pick(ROOF, r(4)), door = pick(DOORS, r(5));
    // outlines run so that the way out of a wall from p to q is (dz, -dx)
    const outline = rings.map((ring, k) => { const p = []; for (let i = 0; i < ring.length; i += 2) p.push([ring[i], ring[i + 1]]); if (area(ring) > 0 !== (k === 0)) p.reverse(); return p; });
    let ex = 1, ez = 0, long = 0;
    for (let i = 0, p = outline[0]; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > long) { long = l; ex = (c[0] - a[0]) / l; ez = (c[1] - a[1]) / l; } }
    // the roof rises and falls along d, across the longest wall
    const dx = -ez, dz = ex; let s0 = 1e9, s1 = -1e9; for (const [x, z] of outline[0]) { const s = x * dx + z * dz; s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
    const style = rings.length > 1 || ar < 170 || s1 - s0 < 7 ? 'flat' : ar > 450 && r(6) < .4 ? 'saw' : r(6) < .84 ? 'gable' : 'flat';
    const span = s1 - s0, bays = style === 'saw' ? Math.min(16, Math.max(1, Math.round(span / 8.5))) : style === 'gable' ? Math.min(8, Math.max(1, Math.round(span / 17))) : 1, wide = span / bays, rise = style === 'saw' ? 2.5 : style === 'gable' ? Math.min(2.4, wide * .13) : 0;
    const strips = []; for (let k = 0; k < bays; k++) { const a = s0 + k * wide; if (style === 'gable') strips.push([a, a + wide / 2, 0, rise], [a + wide / 2, a + wide, rise, 0]); else strips.push([a, a + wide, 0, rise]); }
    const wall = (ax, az, bx, bz, lo, hi0, hi1, c, k, off = 0, s = 0, e) => {
      const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, nx = uz, nz = -ux; e ??= len;
      // seen from outside, left is the wall's end
      const P = (q, y) => [bx - ux * q + nx * off, base + y, bz - uz * q + nz * off, q, y];
      m.face([P(s, lo), P(e, lo), P(e, hi1), P(s, hi0)], [nx, 0, nz], c, k);
    };
    for (const [a, c, ya, yb] of strips) {
      // the roof over this strip
      const flat = outline.map(p => clip(clip(p, dx, dz, a, 1), dx, dz, c, -1)).filter(p => p.length > 2);
      const y = (x, z) => h + ya + (yb - ya) * Math.min(1, Math.max(0, (x * dx + z * dz - a) / (c - a))), slope = (yb - ya) / (c - a), nl = Math.hypot(slope, 1);
      if (flat.length && flat[0].length) {
        const V = p => p.map(q => new THREE.Vector2(...q)), tri = THREE.ShapeUtils.triangulateShape(V(flat[0]), flat.slice(1).map(V)), all = flat.flat();
        const first = all.map(([x, z]) => m.vert(x, base + y(x, z), z, -dx * slope / nl, 1 / nl, -dz * slope / nl, roof, x * ex + z * ez, x * dx + z * dz, DECK));
        for (const [i, j, k] of tri) { const A = all[i], B = all[j], E = all[k], up = (B[0] - A[0]) * (E[1] - A[1]) - (B[1] - A[1]) * (E[0] - A[0]) < 0; m.i.push(first[i], first[up ? j : k], first[up ? k : j]); }
      }
      // the gables: what stands above the eaves along the outline
      if (rise) for (const p of outline) for (let i = 0; i < p.length; i++) {
        const A = p[i], B = p[(i + 1) % p.length], sa = A[0] * dx + A[1] * dz, sb = B[0] * dx + B[1] * dz;
        let f = 0, g = 1; if (Math.abs(sb - sa) < 1e-6) { if (sa < a - 1e-6 || sa > c - 1e-6) continue; } else { const p0 = (a - sa) / (sb - sa), p1 = (c - sa) / (sb - sa); f = Math.max(0, Math.min(p0, p1)); g = Math.min(1, Math.max(p0, p1)); }
        if (g - f < 1e-3) continue;
        const x0 = A[0] + (B[0] - A[0]) * f, z0 = A[1] + (B[1] - A[1]) * f, x1 = A[0] + (B[0] - A[0]) * g, z1 = A[1] + (B[1] - A[1]) * g;
        // face() wants the height at the wall's start first
        if (Math.hypot(x1 - x0, z1 - z0) > .05) wall(x0, z0, x1, z1, h, y(x0, z0), y(x1, z1), col, kind);
      }
      // a saw's upright side is all window
      if (style === 'saw') {
        const cuts = [], line = c - .02;
        for (const p of outline) for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length], sa = A[0] * dx + A[1] * dz - line, sb = B[0] * dx + B[1] * dz - line; if (sa * sb < 0) { const f = sa / (sa - sb); cuts.push((A[0] + (B[0] - A[0]) * f) * ex + (A[1] + (B[1] - A[1]) * f) * ez); } }
        cuts.sort((p, q) => p - q);
        for (let i = 0; i + 1 < cuts.length; i += 2) {
          const P = v => [ex * v + dx * c, ez * v + dz * c], [px, pz] = P(cuts[i]), [qx, qz] = P(cuts[i + 1]);
          // the way out of it is d
          wall(px, pz, qx, qz, h, h + .35, h + .35, col, kind); wall(px, pz, qx, qz, h + .35, h + rise - .2, h + rise - .2, GLASS, PANES); wall(px, pz, qx, qz, h + rise - .2, h + rise, h + rise, col, PLAIN);
        }
      }
    }
    let longest = null;
    for (const [x0, z0, x1, z1, lo, side] of u.walls) {
      const len = Math.hypot(x1 - x0, z1 - z0); if (len < .04) continue;
      const wx = (x1 - x0) / len, wz = (z1 - z0) / len, nx = wz, nz = -wx;
      if (lo < 2) t.solid.push([x0 + t.ox, z0 + t.oz, x1 + t.ox, z1 + t.oz]);
      const ground = s => t.street(x1 - wx * s + nx * .3, z1 - wz * s + nz * .3) - base;
      let foot = lo; if (lo < .1) { foot = Math.min(0, ground(0), ground(len), ground(len / 2)) - .3; }
      const top = h + (rise ? 0 : .45);
      if (top - foot < .1) continue;
      wall(x0, z0, x1, z1, foot, top, top, col, side === 3 ? SHEET : kind);
      if (!rise) wall(x0, z0, x1, z1, top - .16, top, top, PALE, PLAIN, .06);
      if (lo > .1 || len < 2.4) continue;
      if (side === 0 && (!longest || len > longest.len)) longest = { x0, z0, x1, z1, wx, wz, nx, nz, len };
      // backs and sides: a strip of windows high up on some
      if (side === 1 || side === 2) { if (len > 12 && h > 6 && hash(b, Math.round(x0 * 3 + z0), 12) < .5) wall(x0, z0, x1, z1, h - 1.9, h - .9, h - .9, GLASS, PANES, .08, 1.5, len - 1.5); continue; }
      if (side !== 0 || len < 4.5 || h < 3.4) continue;
      // along the street: roller doors at their docks, a way in, windows high up
      const n = Math.max(1, Math.floor(len / 5.8)), w = len / n, office = n > 2 && h > 6 && hash(b, seed, 5) < .45;
      for (let j = 0; j < n; j++) {
        const s = j * w, mid = s + w / 2, y0 = ground(mid), q = hash(b, seed + j, 9);
        if (office && j === 0) { for (let fl = 0; fl < Math.floor((h - 1) / 3); fl++) wall(x0, z0, x1, z1, y0 + 1 + fl * 3, y0 + 2.7 + fl * 3, y0 + 2.7 + fl * 3, GLASS, PANES, .08, s + .5, s + w - .3); continue; }
        if (q < .55 || n === 1) {
          const dw = Math.min(3.8, w - 1), dh = Math.min(h - .9, 4.3), a = mid - dw / 2, e = mid + dw / 2;
          wall(x0, z0, x1, z1, y0 - .05, y0 + dh + .18, y0 + dh + .18, DARK, PLAIN, .05, a - .16, e + .16);
          wall(x0, z0, x1, z1, y0 + (q < .12 ? 2.2 : 0), y0 + dh, y0 + dh, door, ROLLER, .09, a, e);
          const X = x1 - wx * mid, Z = z1 - wz * mid;
          // the dock: its lip and two buffers
          m.block(X + nx * .16, Z + nz * .16, base + y0 - .05, wx, wz, dw, .2, .3, DARK);
          for (const k of [-1, 1]) m.block(X + wx * k * (dw / 2 + .32) + nx * .22, Z + wz * k * (dw / 2 + .32) + nz * .22, base + y0 - .05, wx, wz, .22, 1.05, .22, k < 0 ? linear('#d9ab27') : DARK);
          if (hash(b, seed + j, 10) < .4 && h > dh + 1) m.block(X + nx * .62, Z + nz * .62, base + y0 + dh + .34, wx, wz, dw + .9, .12, 1.24, STEEL);
        } else {
          if (q > .8) wall(x0, z0, x1, z1, y0 - .05, y0 + 2.15, y0 + 2.15, door, PLAIN, .08, mid - .55, mid + .55);
          if (h > 5) wall(x0, z0, x1, z1, h - 1.9, h - .8, h - .8, GLASS, PANES, .08, s + .45, s + w - .45);
        }
      }
    }
    // what stands on and beside it, once for each house
    const fits = (x, z, rad) => [[0, 0], [rad, 0], [-rad, 0], [0, rad], [0, -rad]].every(([a, c]) => inside(rings[0], x + a, z + c) && !rings.slice(1).some(q => inside(q, x + a, z + c)));
    const spot = (k, rad) => { for (let i = 0; i < 6; i++) { const v = outline[0][Math.floor(hash(b, k, i) * outline[0].length)], f = .25 + .5 * hash(b, k + 1, i), x = v[0] + (cx - v[0]) * f, z = v[1] + (cz - v[1]) * f; if (fits(x, z, rad)) return [x, z]; } return null; };
    const roofAt = (x, z) => { const s = x * dx + z * dz; for (const [a, c, ya, yb] of strips) if (s >= a && s <= c) return h + ya + (yb - ya) * (s - a) / (c - a); return h; };
    if (ar > 120) for (let k = 0, n = Math.min(5, Math.floor(ar / 260) + (hash(b, seed, 11) < .5 ? 1 : 0)); k < n; k++) {
      const x = cx + (hash(b, seed, 20 + k) - .5) * Math.sqrt(ar) * .7, z = cz + (hash(b, seed, 30 + k) - .5) * Math.sqrt(ar) * .7; if (!fits(x, z, 1.5)) continue;
      const q = hash(b, seed, 40 + k), y = base + roofAt(x, z) - .25;
      if (q < .5) m.block(x, z, y, ex, ez, 2.2, 1.1, 1.5, STEEL); else if (q < .8) m.drum(x, z, .35, y, y + 1.5, STEEL, PLAIN, 6); else m.block(x, z, y, ex, ez, 6.5, .65, 1.1, STEEL, SHEET);
    }
    if (done.has(b)) return h;
    done.add(b);
    if (ar > 380 && r(8) < .2) {
      const p = spot(81, 1.6);
      if (p) {
        const high = h + 9 + r(9) * 16, rad = .75 + r(10) * .7, bricks = r(11) < .5;
        if (bricks) { m.drum(p[0], p[1], rad, base, base + high, BRICK[1], BRICKS, 9, DARK); m.drum(p[0], p[1], rad * 1.14, base + high - .5, base + high, BRICK[0], BRICKS, 9, DARK); }
        else { m.drum(p[0], p[1], rad * .8, base, base + high - 6, STEEL, PLAIN, 8); for (let k = 0; k < 4; k++) m.drum(p[0], p[1], rad * .8, base + high - 6 + k * 1.5, base + high - 4.5 + k * 1.5, k % 2 ? WHITE : RED, PLAIN, 8, DARK); }
      }
    }
    if (ar > 600 && r(12) < .16) {
      const rad = 1.7 + r(13), p = spot(91, rad + .2);
      if (p) for (let k = -1; k < 2 + (r(14) < .5 ? 1 : 0); k++) {
        const x = p[0] + ex * k * rad * 2.15, z = p[1] + ez * k * rad * 2.15; if (!fits(x, z, rad)) continue;
        const high = h + 4 + r(15) * 6; m.drum(x, z, rad, base, base + high, r(16) < .5 ? WHITE : STEEL, SHEET, 10); m.drum(x, z, rad * .45, base + high, base + high + .9, STEEL, PLAIN, 8);
      }
    }
    if (longest && longest.len > 9 && h > 4.5 && r(17) < .35) {
      const { x1, z1, wx, wz, nx, nz, len } = longest, P = (s, o) => [x1 - wx * s + nx * o, z1 - wz * s + nz * o], y = base + h - .75;
      for (let k = 0; k < 2; k++) { const [x, z] = P(len / 2, .3 + k * .02); m.block(x, z, y - k * .42, wx, wz, len - 1, .22, .22, k ? linear('#d0a02c') : STEEL); }
      for (const s of [.7, len - .7]) { const [x, z] = P(s, .28); m.drum(x, z, .17, t.street(x, z), y + .25, STEEL, PLAIN, 6); }
    }
    return h;
  }
  return {
    take(u, use) {
      if (!data) return false;
      const o = u.rings[0], n = o.length / 2; let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += o[k * 2] / n; cz += o[k * 2 + 1] / n; }
      const ar = Math.abs(area(o));
      // a tank that the city's map has as a house: src/port.js draws it
      for (let k = 0; k < tanks.length; k += 3) if (ar < 3.8 * tanks[k + 2] ** 2 && Math.hypot(cx - tanks[k], cz - tanks[k + 1]) < tanks[k + 2]) { for (const [x0, z0, x1, z1, lo] of u.walls) if (lo < 2) t.solid.push([x0 + t.ox, z0 + t.oz, x1 + t.ox, z1 + t.oz]); u.top = 1; return true; }
      // schools, markets, hotels and offices stay what they are
      if (use !== undefined && use !== 16 && use !== 17) return false;
      const here = industrial(cx + t.ox, cz + t.oz);
      // a round house on industrial land is a silo or a tank too small or too tall to be in the list
      let round = 0; if (here && n >= 8 && u.rings.length === 1) { for (let k = 0; k < n; k++) round += Math.hypot(o[(k * 2 + 2) % o.length] - o[k * 2], o[(k * 2 + 3) % o.length] - o[k * 2 + 1]); round = 4 * Math.PI * ar / (round * round); }
      if (round > .9) {
        for (const [x0, z0, x1, z1, lo] of u.walls) if (lo < 2) t.solid.push([x0 + t.ox, z0 + t.oz, x1 + t.ox, z1 + t.oz]);
        const r = Math.sqrt(ar / Math.PI), high = u.base + Math.min(u.h, 30); at(cx, cz).drum(cx, cz, r, t.street(cx, cz) - .4, high, hash(u.b, 3) < .5 ? WHITE : STEEL, SHEET, r > 4 ? 14 : 10); u.drawn = true; u.top = Math.min(u.h, 30); return true;
      }
      // tall houses stay houses
      if (u.n > 5 || u.h > 24) return false;
      if (!(here || use === 16 && ar > 700 && u.n <= 3)) return false;
      u.drawn = true; u.top = build(u, cx, cz, ar);
      return true;
    },
    /** The meshes of the tile, after its last house. */
    *put() {
      for (const s of meshes.values()) { const mesh = new THREE.Mesh(s.geo(), t.lit(material())); mesh.name = 'factories'; mesh.castShadow = mesh.receiveShadow = true; t.own(mesh); yield; }
    }
  };
}
