import { WORDS } from '#city/facts';
import { THREE, box, canvas, merge, rod, tint } from './util.js';
import { H } from './land.js';
import { night } from './city.js';
import { TOP, ramp, spot } from './stands.js';
/* A stop of Trambaix or Trambesòs after street photographs: granite platform with a ramp at each end, a railing behind it, and a gray steel
   canopy with light panels over a glass wall, two round posts and the block with ticket machine and maps. In a canopy +z faces the track. */
const steel = '#767c7c', dark = '#4d5454', light = '#c9d3d2', green = '#0c7a5f';
const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .35 }), stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
const pane = new THREE.MeshStandardMaterial({ color: '#9fb9b5', roughness: .06, metalness: .1, transparent: true, opacity: .24, side: THREE.DoubleSide, depthWrite: false });
const lit = new THREE.MeshBasicMaterial({ vertexColors: true });   // posters and the lamps under the roof
lit.onBeforeRender = () => lit.color.setScalar(.62 + .5 * night.value);
const kits = new Map(), names = new Map();
function canopy(l, w) {
  const id = Math.round(l) + '/' + Math.round(w * 5); if (kits.has(id)) return kits.get(id); const small = l < 9, h = l / 2, back = -w / 2, front = w / 2 + (small ? 0 : .25), slope = Math.atan2(.4, front - back), deep = Math.hypot(.4, front - back), parts = [], lamps = [], mid = 2.93, zm = (front + back) / 2;
  const lie = g => g.rotateX(-slope).translate(0, mid, zm);
  parts.push(lie(box(l, .13, .1, 0, 0, deep / 2, steel)), lie(box(l, .16, .12, 0, 0, -deep / 2, steel)), lie(box(l - .1, .03, deep - .08, 0, .045, 0, light)));
  const n = Math.round(l / .62); for (let i = 0; i <= n; i++) parts.push(lie(box(.07, .12, deep, -h + .035 + (l - .07) * i / n, 0, 0, steel)));
  for (const s of [-1, 1]) parts.push(rod([s * l * .34, 0, back + .42], [s * l * .34, 2.9, back + .42], .095, steel, .095, 14));
  for (const s of [-1, 1]) lamps.push(lie(box(l * .36, .03, .09, s * l * .24, -.075, -.1, '#fff1d6')));
  const wide = small ? 0 : 3.7, glass = [];
  if (!small) {
    const z = back + .32;   // the block
    parts.push(box(wide, 2.62, .46, 0, 1.33, z, steel), box(wide - .1, .5, .03, 0, 2.3, z + .24, dark), box(.86, 1.78, .06, -1.32, 1.0, z + .245, green), box(.5, .34, .03, -1.32, 1.5, z + .285, '#cfe6dd'), box(.3, .16, .05, -1.32, 1.08, z + .285, '#1b2624'), box(.42, .2, .06, -1.32, .62, z + .285, '#12201c'));
    for (const x of [-.32, .98]) parts.push(box(1.16, 1.86, .05, x, 1.02, z + .245, '#9aa1a1'));
    for (const x of [-.32, .98]) lamps.push(box(1.0, 1.06, .02, x, 1.36, z + .28, '#e9efe9'), box(.9, .3, .01, x, 1.62, z + .294, '#8fc1b4'), box(.9, .5, .01, x, 1.16, z + .294, '#d3ddd8'));
    for (let y = .3; y < 2.6; y += .19) parts.push(box(wide - .06, .012, .012, 0, y, z - .235, dark));
    for (const s of [-1, 1]) { // benches, bins, the little flag
      parts.push(box(1.9, .06, .42, s * 3.55, .5, back + .6, '#a9afaf'), box(.06, .47, .3, s * 2.85, .24, back + .6, dark), box(.06, .47, .3, s * 4.25, .24, back + .6, dark), rod([s * 6.9, 0, back + .5], [s * 6.9, .82, back + .5], .19, '#8b9090', .2, 14));
      parts.push(box(.02, .42, .42, s * (wide / 2 + .02), 2.2, z, '#e8efe9'), box(.03, .2, .42, s * (wide / 2 + .02), 2.31, z, green));
      parts.push(box(.05, 2.4, .05, s * (h - .75), 1.35, back + .1, steel), box(h - .75 - wide / 2, .06, .07, s * (h - .75 + wide / 2) / 2, .16, back + .1, steel), box(h - .75 - wide / 2, .05, .05, s * (h - .75 + wide / 2) / 2, 2.55, back + .1, steel));
      for (let i = 0; i < 3; i++) { const g = (h - .75 - wide / 2) / 3; glass.push(new THREE.PlaneGeometry(g - .03, 2.34).translate(s * (wide / 2 + g * (i + .5)), 1.36, back + .1)); }
    }
  } else { parts.push(box(1.7, .06, .4, 0, .5, back + .5, '#a9afaf'), box(.06, .47, .3, -.6, .24, back + .5, dark), box(.06, .47, .3, .6, .24, back + .5, dark), box(l * .7, .05, .05, 0, .2, back + .1, steel)); glass.push(new THREE.PlaneGeometry(l * .7, 2.2).translate(0, 1.32, back + .1)); }
  const kit = { frame: merge(parts), glass: merge(glass), lamps: merge(lamps), back, small }; kits.set(id, kit); return kit;
}
function label(name) {
  if (names.has(name)) return names.get(name); const c = canvas(1024, 256), g = c.getContext('2d'); g.fillStyle = '#4d5454'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#767c7c'; g.fillRect(0, 128, 1024, 128); g.fillStyle = '#fff'; g.textBaseline = 'middle';
  for (const y of [64, 192]) { g.font = 'bold 64px sans-serif'; g.fillText(WORDS.tram, 560, y - 22); g.font = '40px sans-serif'; g.fillText(name.replace('|', ' · '), 560, y + 32, 440); g.beginPath(); g.moveTo(505, y - 44); g.lineTo(540, y - 22); g.lineTo(505, y); g.lineTo(516, y - 22); g.fill(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map, roughness: .6 }); names.set(name, m); return m;
}
const plate = (up, y, z, turn) => { const g = new THREE.PlaneGeometry(3.55, .5), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, uv.getY(i) / 2 + (up ? .5 : 0)); if (turn) g.rotateY(Math.PI); return g.translate(0, y, z); };
const plates = new Map();
/** The platform itself: top, a paler edge and a ribbed strip toward the track, sides, and a railing behind. */
function platform(s) {
  const p = [], c = [], ix = [], col = h => new THREE.Color(h).toArray(), top = col('#a7a39b'), edge = col('#c6c2b8'), strip = col('#8d8a83'), side = col('#8f8b84'), near = s.sheds[0], turn = near ? (Math.sin(near.yaw) * -s.uz + Math.cos(near.yaw) * s.ux > 0 ? 1 : -1) : 1;
  const at = (a, t, k) => { const [x, z] = spot(s, a, t); return [x - s.x, H(x, z) + (k ? Math.max(s.bed + .012, (TOP + s.bed) * ramp(s, a)) : -.05), z - s.z]; };
  const band = (f, color, flip) => { const o = p.length / 3; s.rows.forEach(r => { for (const v of f(r)) { p.push(...v); c.push(...color); } }); for (let i = 0; i + 1 < s.rows.length; i++) { const a = o + i * 2; flip ? ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
  const T = (r, d) => turn > 0 ? r[2] - d : r[1] + d, B = r => turn > 0 ? r[1] : r[2], up = turn > 0;
  band(r => [at(r[0], B(r), 1), at(r[0], T(r, .82), 1)], top, !up); band(r => [at(r[0], T(r, .82), 1), at(r[0], T(r, .42), 1)], strip, !up); band(r => [at(r[0], T(r, .42), 1), at(r[0], T(r, 0), 1)], edge, !up);
  band(r => [at(r[0], T(r, 0), 1), at(r[0], T(r, 0), 0)], edge, !up); band(r => [at(r[0], B(r), 0), at(r[0], B(r), 1)], side, !up);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
  const rail = [], long = s.hi - s.lo; if (long > 38 && s.rows[s.rows.length >> 1][2] - s.rows[s.rows.length >> 1][1] < 3.4) {
    const covered = (x, z) => s.sheds.some(q => Math.abs((x - q.x) * Math.cos(q.yaw) - (z - q.z) * Math.sin(q.yaw)) < q.l / 2 - .7); let last = null;
    for (const r of s.rows) { const v = at(r[0], B(r) + turn * .12, 1), open = !covered(v[0] + s.x, v[2] + s.z); if (open) { const b = v.slice(), t = [v[0], v[1] + 1.02, v[2]]; rail.push(rod(b, t, .03, steel, .024, 6)); if (last) rail.push(rod(last, t, .042, '#8b9191', .042, 8), rod([last[0], last[1] - .5, last[2]], [t[0], t[1] - .5, t[2]], .016, steel, .016, 5)); last = t; } else last = null; }
  } return { floor: g, rail: rail.length ? merge(rail) : null };
}
/** One stop as a group in the city, and the walls that go with it. */
export function buildStand(s, ground) {
  const g = new THREE.Group(), walls = []; g.position.set(s.x, 0, s.z); const own = [], add = (geo, mat, shade = true, to = g) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shade; m.receiveShadow = true; to.add(m); return m; };
  if (s.rows) { const m = s.rows[s.rows.length >> 1], q = s.sheds[0], side = q && Math.sin(q.yaw) * -s.uz + Math.cos(q.yaw) * s.ux > 0 ? m[2] + 1.4 : m[1] - 1.4, [bx, bz] = spot(s, m[0], side); s.bed = Math.min(.14, Math.max(0, ground.height(bx, bz) - H(bx, bz))); const { floor, rail } = platform(s); add(floor, stone, false); own.push(floor); if (rail) { add(rail, metal); own.push(rail); } }
  for (const q of s.sheds) {
    const kit = canopy(q.l, q.w), o = new THREE.Group(), cs = Math.cos(q.yaw), sn = Math.sin(q.yaw), y = ground.height(q.x + sn * .2, q.z + cs * .2); o.position.set(q.x - s.x, y, q.z - s.z); o.rotation.y = q.yaw; g.add(o);
    add(kit.frame, metal, true, o); add(kit.lamps, lit, false, o); add(kit.glass, pane, false, o).renderOrder = 2;
    if (!kit.small) { const key = kit.back; if (!plates.has(key)) plates.set(key, merge([plate(true, 2.3, key + .32 + .262), plate(false, 1.75, key + .32 - .25, true)])); add(plates.get(key), label(s.name), false, o); }
    const half = kit.small ? q.l * .35 : q.l / 2 - .75, z = kit.back + .1, to = x => [q.x + x * cs + z * sn, q.z - x * sn + z * cs]; walls.push([...to(-half), ...to(half)]);
  }
  g.updateMatrixWorld(true); g.traverse(m => { m.matrixAutoUpdate = false; }); return { group: g, walls, drop() { for (const x of own) x.dispose(); } };
}
