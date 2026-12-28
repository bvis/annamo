import { THREE, merge, tint, box, rod, hash } from '../shared/util.js';
import { MOBILE } from '../shared/detail.js';
import { H } from '../shared/land.js';
import { farGround } from '../nature/forestRules.js';
import { soilAt } from '../buildings/far.js';
import * as FACTS from '#city/facts';
/* The port: container stacks, cranes, ships and tanks from world/port.json (tools/port.py). None of it is reached, so nothing here is
   solid. Everything is instanced, in squares of CHUNK metres; stacks far off are drawn as one box for some twenty of them. */
const CHUNK = 500, TIER = 2.6;
const BOXES = ['#8e3b30', '#a4553a', '#7d2f2c', '#2f5b86', '#3b7a78', '#b9b4aa', '#c98a2e', '#566b3f', '#8e3b30', '#35435e'];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
function many(group, geo, mat, rows, shadow = false) {
  const m = new THREE.InstancedMesh(geo, mat, rows.length);
  rows.forEach(([x, y, z, yaw, sx, sy, sz, color], i) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(sx, sy, sz))); if (color) m.setColorAt(i, C.set(color)); });
  m.computeBoundingSphere(); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'port'; group.add(m); m.updateMatrixWorld(true); return m;
}
const squares = rows => { const o = new Map(); for (const r of rows) { const k = Math.floor(r[0] / CHUNK) + ',' + Math.floor(r[2] / CHUNK); (o.get(k) ?? o.set(k, []).get(k)).push(r); } return o; };
/** A stack is one box from the ground up; every tier and, far off, every length of it takes a color of its own. */
function stackMaterial(far) {
  const m = new THREE.MeshStandardMaterial({ roughness: .8 });
  m.onBeforeCompile = q => {
    q.vertexShader = 'varying vec3 vB; varying vec3 vBn; flat varying float vSeed;\n' + q.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 bs=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vB=position*bs; vBn=normal; vSeed=fract(dot(instanceMatrix[3].xz,vec2(.1347,.2719)));`);
    q.fragmentShader = `varying vec3 vB; varying vec3 vBn; flat varying float vSeed;\n` + q.fragmentShader.replace('#include <color_fragment>', `
      { float tier=floor(vB.y/${TIER.toFixed(1)}-(vBn.y>.5?.5:0.)); float along=${far ? 'floor(vB.x/12.6)*7.+floor(vB.z/3.2)' : '0.'};
        float r=fract(sin(tier*12.99+along*4.137+vSeed*78.23)*437.58);
        vec3 c[10]=vec3[10](${BOXES.map(h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`; }).join(',')});
        diffuseColor.rgb=c[int(r*9.999)];
        float fw=fwidth(vB.x)+fwidth(vB.z)+fwidth(vB.y);
        if(abs(vBn.y)<.5){ float u=abs(vBn.x)>.5?vB.z:vB.x; float seam=step(fract(vB.y/${TIER.toFixed(1)}),.07); diffuseColor.rgb*=1.-.55*seam*smoothstep(1.2,.3,fw); diffuseColor.rgb*=1.-.22*step(fract(u/.55),.4)*smoothstep(.3,.08,fw); }
      }`);
  };
  m.customProgramCacheKey = () => 'portStack' + far;
  return m;
}
/** Box of one by one by one standing on its own floor, without the floor. */
function crate() {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), i = [...g.index.array]; i.splice(18, 6); g.setIndex(i); g.deleteAttribute('uv'); g.clearGroups(); return g;
}
const bar = (w, h, d, x, y, z, c = '#ffffff') => box(w, h, d, x, y, z, c);
/** A ship-to-shore gantry: the quay under it, the water towards +z. `up`: its boom raised out of the way. */
function gantry(up) {
  const parts = [], dark = '#3a3d40';
  for (const x of [-11, 11]) { for (const z of [-16, 13]) { parts.push(bar(1.7, 42, 1.7, x, 21, z), bar(2.4, 1.6, 5, x, .8, z, dark)); } parts.push(bar(1.2, 1.6, 29, x, 17, -1.5), bar(1.2, 1.6, 29, x, 41, -1.5), rod([x, 18, -16], [x, 40, 13], .45, '#ffffff', .45, 4), rod([x * .45, 72, 8], [x, 42, 13], .7, '#ffffff', .7, 4), rod([x * .45, 72, 8], [x, 42, -16], .55, '#ffffff', .55, 4)); }
  for (const z of [-16, 13]) parts.push(bar(23, 2, 1.6, 0, 42, z), bar(23, 1.4, 1.2, 0, 17, z));
  for (const x of [-3, 3]) parts.push(bar(1, 2.6, 47, x, 45, -9)); // the girder over land and its tail
  parts.push(bar(9, 6, 13, 0, 49.5, -20, '#e8e8e4'), bar(10.6, 1, 4, 0, 72, 8));
  const hinge = [0, 45, 14.5], tip = up ? [0, 45 + 50 * Math.sin(1.25), 14.5 + 50 * Math.cos(1.25)] : [0, 45, 64];
  for (const x of [-3, 3]) parts.push(rod([x, hinge[1], hinge[2]], [x, tip[1], tip[2]], .9, '#ffffff', .9, 4), rod([x, 72, 8], [x, hinge[1] + (tip[1] - hinge[1]) * .72, hinge[2] + (tip[2] - hinge[2]) * .72], .22, dark, .22, 3), rod([x, 72, 8], [x, 46, -31], .22, dark, .22, 3));
  if (!up) parts.push(bar(4, 3, 4, 0, 42, 38, dark), rod([-1.5, 41, 38], [-1.5, 28, 38], .08, dark, .08, 3), rod([1.5, 41, 38], [1.5, 28, 38], .08, dark, .08, 3), bar(2.6, .7, 12.4, 0, 27.6, 38, '#d8b12c'));
  return merge(parts);
}
/** A gantry over a block of stacks, its span along z, 30 m of it. */
function straddler() {
  const parts = [], dark = '#3a3d40';
  for (const z of [-15, 15]) { for (const x of [-5, 5]) parts.push(bar(.8, 19, .8, x, 9.5, z), bar(1.1, 1.2, 1.6, x, .6, z, dark)); parts.push(bar(11, .8, .8, 0, 2, z), bar(11, .8, .8, 0, 19, z)); }
  for (const x of [-3, 3]) parts.push(bar(.9, 1.5, 31, x, 20, 0));
  parts.push(bar(7, 2.4, 3.6, 0, 21.8, 4, '#e8e8e4'), bar(2.4, .5, 12.4, 0, 14, 4, dark), rod([0, 20, -1], [0, 14, -1], .08, dark, .08, 3), rod([0, 20, 9], [0, 14, 9], .08, dark, .08, 3));
  return merge(parts);
}
/** A ship lying along +z, its middle on the water at the origin. kind: 0 containers, 1 tanker, 2 ferry or freighter. */
function ship(L, B, kind) {
  const half = B / 2, deck = [9, 5.5, 13][kind], paint = [['#2c3f66', '#23272c', '#7a2a24'], ['#8b2e26', '#2b2e33'], ['#e9eae6', '#1f3a68']][kind], c = paint[Math.floor(hash(L, B, kind) * paint.length)];
  const hull = (y0, y1, color, k) => {
    const s = new THREE.Shape([[-half * k, -L / 2], [half * k, -L / 2], [half, -L * .38], [half, L * .32], [half * .66, L * .43], [0, L / 2], [-half * .66, L * .43], [-half, L * .32], [-half, -L * .38]].map(([x, z]) => new THREE.Vector2(x, z)));
    const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, y1, 0); g.deleteAttribute('uv'); return tint(g, color);
  };
  const parts = [hull(-.6, 1.6, '#8a3128', .7), hull(1.6, deck, c, .82)];
  parts.push(tint(new THREE.PlaneGeometry(B * .84, L * .78).rotateX(-Math.PI / 2).translate(0, deck + .06, -L * .03), kind === 1 ? '#8d4438' : '#6d6e6c'));
  const aft = -L * (kind ? .37 : .3);
  if (kind === 2) parts.push(bar(B * .9, 9, L * .62, 0, deck + 4.5, -L * .04, '#f1f1ee'), bar(B * .72, 4, L * .42, 0, deck + 11, 0, '#f1f1ee'), bar(B * .92, 1.2, L * .6, 0, deck + 5, -L * .04, '#27313c'), bar(B * .2, 8, L * .05, 0, deck + 16, -L * .1, c));
  else {
    for (let k = 0; k < 4; k++) parts.push(bar(B * .82 - k, 3, L * .055, 0, deck + 1.5 + k * 3.2, aft, '#eceae4'), bar(B * .83 - k, .9, L * .056, 0, deck + 2 + k * 3.2, aft, '#2b343c'));
    parts.push(bar(B * 1.02, .8, 2.4, 0, deck + 13.2, aft + 2, '#eceae4'), bar(B * .18, 8, L * .025, 0, deck + 16, aft - L * .045, paint[0]));
    if (kind === 1) { for (const x of [-2, 0, 2]) parts.push(rod([x, deck + 1.2, aft + L * .06], [x, deck + 1.2, L * .38], .45, '#c9c4b6', .45, 5)); parts.push(bar(B * .8, 1.5, 3, 0, deck + 1, 0, '#c9c4b6'), rod([0, deck, L * .1], [0, deck + 12, L * .1], .3, '#c9c4b6', .2, 4)); }
  }
  parts.push(rod([0, deck, L * .44], [0, deck + 11, L * .44], .25, '#dddddd', .15, 4));
  return merge(parts);
}
/** A tank of radius 1 and height 1: the wall, its rim and a low roof. */
function tank(sides) {
  return merge([tint(new THREE.CylinderGeometry(1, 1, 1, sides, 1, true).translate(0, .5, 0), '#ffffff'), tint(new THREE.CylinderGeometry(1.015, 1.015, .06, sides, 1, true).translate(0, .97, 0), '#b9b7b0'),
    tint(new THREE.ConeGeometry(1, .09, sides, 1, true).translate(0, 1.045, 0), '#e4e3de')]);
}
export function buildPort(scene, city) {
  const none = { step() {} };
  if (!FACTS.PORT) return none;
  const beyond = farGround(city, H), has = new Set(city.tiles.map(t => t.join()));
  const ground = (x, z) => Math.max(.6, has.has(Math.floor(x / 400) + ',' + Math.floor(z / 400)) ? H(x, z) : beyond(x, z));
  const group = new THREE.Group(), stacks = [], near = MOBILE ? 450 : 800;
  group.name = 'port'; scene.add(group);
  let data = null, where = [1e9, 1e9];
  const pick = (x, z) => { for (const s of stacks) { const d = Math.hypot(Math.max(s.x0 - x, 0, x - s.x0 - CHUNK), Math.max(s.z0 - z, 0, z - s.z0 - CHUNK)), close = d < near; if (s.near) s.near.visible = close; if (s.far) s.far.visible = !close; } };
  function raise(d) {
    const solidColor = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }), box1 = crate(), one = stackMaterial(false), lot = stackMaterial(true), cells = [], lumps = [];
    for (const [ang, pu, pv, turn, fx, fz, nv, nu, h] of d.yards) {
      const u = [Math.cos(ang), Math.sin(ang)], n = [-u[1], u[0]], long = turn ? n : u, yaw = Math.atan2(-long[1], long[0]), uyaw = Math.atan2(-u[1], u[0]);
      const at = (i, j) => [fx + u[0] * i * pu + n[0] * j * pv, fz + u[1] * i * pu + n[1] * j * pv];
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = +h[j * nu + i]; if (!k) continue; const [x, z] = at(i, j); cells.push([x, ground(x, z), z, yaw, 12.2, k * TIER, 2.55]); }
      // far off, one box for a group of cells, as high as they are on average
      const a = turn ? 7 : 2, b = turn ? 1 : 4;
      for (let j = 0; j < nv; j += b) for (let i = 0; i < nu; i += a) {
        let count = 0, sum = 0, ci = 0, cj = 0;
        for (let y = j; y < Math.min(nv, j + b); y++) for (let x = i; x < Math.min(nu, i + a); x++) { const k = +h[y * nu + x]; if (k) { count++; sum += k; ci += x; cj += y; } }
        if (count < a * b * .25) continue;
        const [x, z] = at(ci / count, cj / count), full = Math.min(1, count / (a * b) + .15);
        lumps.push([x, ground(x, z), z, uyaw, a * pu * full - .6, sum / count * TIER, turn ? 12.2 : b * pv - .8]);
      }
    }
    // quays that the terrain has as sea
    for (const ring of d.aprons) {
      const pts = ring.map(q => new THREE.Vector2(...q)), tri = THREE.ShapeUtils.triangulateShape(pts, []), g = new THREE.BufferGeometry(), up = tri.map(([a, b, c]) => (pts[b].x - pts[a].x) * (pts[c].y - pts[a].y) - (pts[b].y - pts[a].y) * (pts[c].x - pts[a].x) > 0 ? [a, c, b] : [a, b, c]);
      const n = pts.length, pos = [], nor = [], index = up.flat();
      for (const p of pts) { pos.push(p.x, .55, p.y); nor.push(0, 1, 0); }
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], k = pos.length / 3, l = Math.hypot(b.x - a.x, b.y - a.y); pos.push(a.x, .55, a.y, b.x, .55, b.y, b.x, -1, b.y, a.x, -1, a.y); for (let j = 0; j < 4; j++) nor.push((b.y - a.y) / l, 0, (a.x - b.x) / l); index.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(index);
      const m = new THREE.Mesh(g, soilAt(...ring[0])); m.name = 'port'; m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); m.updateMatrixWorld(true);
    }
    // the ships, and what the container ships carry
    const hulls = [];
    for (const [x, z, yaw, L, B, kind] of d.ships) {
      const g = ship(L, B, kind); g.rotateY(yaw); g.translate(x, .3, z); hulls.push(g);
      if (kind) continue;
      const s = Math.sin(yaw), c = Math.cos(yaw), rows = Math.floor(B / 2.8);
      for (let v = -L * .36; v < L * .34; v += 13.6) {
        if (Math.abs(v + L * .3) < L * .055) continue;
        const tall = 1 + Math.floor(hash(x, v, z) * 4);
        for (let r = 0; r < rows; r++) { const w = (r - (rows - 1) / 2) * 2.7, X = x + s * v + c * w, Z = z + c * v - s * w, k = Math.max(1, tall - (hash(X, Z) < .25 ? 1 : 0)); const row = [X, 9.3, Z, yaw + Math.PI / 2, 12.2, k * TIER, 2.55]; cells.push(row); }
        lumps.push([x + s * v, 9.3, z + c * v, yaw + Math.PI / 2, 12.6, tall * TIER - 1, rows * 2.7]);
      }
    }
    const hullMesh = new THREE.Mesh(merge(hulls), solidColor); hullMesh.name = 'port'; hullMesh.receiveShadow = true; hullMesh.matrixAutoUpdate = false; group.add(hullMesh); hullMesh.updateMatrixWorld(true);
    const fine = squares(cells), coarse = squares(lumps);
    for (const k of new Set([...fine.keys(), ...coarse.keys()])) { const [i, j] = k.split(',').map(Number); stacks.push({ x0: i * CHUNK, z0: j * CHUNK, near: fine.has(k) ? many(group, box1, one, fine.get(k)) : null, far: coarse.has(k) ? many(group, box1, lot, coarse.get(k)) : null }); }
    // cranes: the boom is down where a ship lies under it
    const paints = [['#c4473a', '#e2e3df'], ['#2f6fa8', '#e2e3df']], busy = [], idle = [];
    for (const [x, z, yaw, paint] of d.cranes) {
      const tip = [x + Math.sin(yaw) * 45, z + Math.cos(yaw) * 45], at = d.ships.some(([sx, sz, sy, L, B]) => { const s = Math.sin(sy), c = Math.cos(sy), v = (tip[0] - sx) * s + (tip[1] - sz) * c, w = (tip[0] - sx) * c - (tip[1] - sz) * s; return Math.abs(v) < L / 2 && Math.abs(w) < B; });
      (at || hash(x, z) < .5 ? busy : idle).push([x, ground(x, z), z, yaw, 1, 1, 1, paints[paint][hash(z, x) < .8 ? 0 : 1]]);
    }
    if (busy.length) many(group, gantry(false), solidColor, busy);
    if (idle.length) many(group, gantry(true), solidColor, idle);
    many(group, straddler(), solidColor, d.rtg.map(([x, z, yaw, span]) => [x, ground(x, z), z, yaw, 1, 1, span / 30, hash(x, z) < .5 ? '#d9a62a' : '#c4473a']));
    const round = tank(MOBILE ? 12 : 18), coats = ['#eeece4', '#eeece4', '#e6e2d6', '#d9dbd9', '#c9ccc8'];
    for (const rows of squares(d.tanks.map(([x, z, r, h]) => [x, ground(x, z) - .5, z, 0, r, h + .5, r, coats[Math.floor(hash(x, z) * coats.length)]])).values()) many(group, round, solidColor, rows);
    where = [1e9, 1e9];
  }
  fetch(FACTS.PORT).then(r => r.ok ? r.json() : Promise.reject(Error('missing port'))).then(d => { data = d; }).catch(e => console.warn(e.message));
  return {
    group,
    /** Built whole at the first call after the file has come; after that only picks which stacks are drawn finely. */
    step(x, z) {
      if (data) { raise(data); data = null; }
      if (Math.abs(x - where[0]) + Math.abs(z - where[1]) < 40) return;
      where = [x, z]; pick(x, z);
    }
  };
}
