import * as THREE from 'three';
import { hash } from '../shared/hash.js';
import { Mesh, SHEET, STEEL, WHITE, drawFactory } from './factory.js';
import { INDUSTRY, STORES } from './places.js';
import { area } from '../shared/ring.js';
import { H, TILE } from '../shared/land.js';
import * as FACTS from '#city/facts';
export { CLADDING } from './factory.js';
/* Factories and warehouses: the houses of industrial land (world/industry.json, tools/world/industry.py). Instead of fronts with windows and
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
/** The factories of one tile. `take` says whether a house is one, and then draws it. */
export const works = t => new Works(t);
class Works {
  meshes = new Map(); done = new Set();
  constructor(t) { this.t = t; this.tanks = data?.tanks[t.i + '_' + t.j] ?? []; }
  /** The mesh for a quarter of the tile. */
  at(x, z) { const k = (x > 200 ? 1 : 0) + (z > 200 ? 2 : 0); return this.meshes.get(k) ?? this.meshes.set(k, new Mesh()).get(k); }
  take(u, use) {
    if (!data) return false;
    const { t } = this, o = u.rings[0], n = o.length / 2; let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += o[k * 2] / n; cz += o[k * 2 + 1] / n; }
    const ar = Math.abs(area(o));
    if (this.isTank(cx, cz, ar)) { this.stop(u); u.top = 1; return true; }
    // schools, markets, hotels and offices stay what they are
    if (use !== undefined && use !== INDUSTRY && use !== STORES) return false;
    const here = industrial(cx + t.ox, cz + t.oz);
    if (here && u.rings.length === 1 && roundness(o, ar) > .9) this.silo(u, cx, cz, ar);
    else if (isFactory(u, use, here, ar)) { u.drawn = true; u.top = drawFactory(t, this.at(cx, cz), u, cx, cz, ar, !this.done.has(u.b)); this.done.add(u.b); }
    else return false;
    return true;
  }
  /** A tank that the city's map has as a house: src/street/port.js draws it. */
  isTank(cx, cz, ar) {
    const { tanks } = this; for (let k = 0; k < tanks.length; k += 3) if (ar < 3.8 * tanks[k + 2] ** 2 && Math.hypot(cx - tanks[k], cz - tanks[k + 1]) < tanks[k + 2]) return true;
    return false;
  }
  /** Its walls stop the wheel. */
  stop(u) { const { solid, ox, oz } = this.t; for (const [x0, z0, x1, z1, lo] of u.walls) if (lo < 2) solid.push([x0 + ox, z0 + oz, x1 + ox, z1 + oz]); }
  silo(u, cx, cz, ar) {
    const r = Math.sqrt(ar / Math.PI), high = Math.min(u.h, 30); this.stop(u); u.drawn = true; u.top = high;
    this.at(cx, cz).drum(cx, cz, r, this.t.street(cx, cz) - .4, u.base + high, hash(u.b, 3) < .5 ? WHITE : STEEL, SHEET, r > 4 ? 14 : 10);
  }
  /** The meshes of the tile, after its last house. */
  *put() {
    for (const s of this.meshes.values()) { const mesh = new THREE.Mesh(s.geo(), this.t.lit(material())); mesh.name = 'factories'; mesh.castShadow = mesh.receiveShadow = true; this.t.own(mesh); yield; }
  }
}
/** Tall houses stay houses, and so do those outside industrial land unless they are wide and low. */
const isFactory = (u, use, here, ar) => u.n <= 5 && u.h <= 24 && (here || use === INDUSTRY && ar > 700 && u.n <= 3);
/** 1 for a circle. A round house on industrial land is a silo or a tank too small or too tall to be in the list. */
function roundness(o, ar) {
  if (o.length < 16) return 0;
  let round = 0; for (let k = 0; k < o.length; k += 2) round += Math.hypot(o[(k + 2) % o.length] - o[k], o[(k + 3) % o.length] - o[k + 1]);
  return 4 * Math.PI * ar / (round * round);
}
