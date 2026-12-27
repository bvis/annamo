import { THREE, Sheet, GLASS, Work, flat, box, rod, ball, tint, hash } from './kit.js';
import { canvas } from '../util.js';
import { night } from '../city.js';
import { H } from '../land.js';
import { plan, by, along, guards, EATS, FRONT, fronts, sofas, tubs } from './seafrontPlan.js';
/* The waterfront of the Barceloneta: the wall between the two promenades with its railing, the stairs and ramps, the footbridge at the
   Espigó del Gas, the restaurants with their terraces, the platforms with showers on the sand, the shade sails on Plaça del Mar
   and L'Estel Ferit by Rebecca Horn. Places from OpenStreetMap (seafrontPlan.js); shapes after photographs, sizes mostly estimates. */
const once = f => { let v; return () => { v ??= f(); v.keep = true; return v; }; }, P = q => [q.x, q.z];
const STEEL = '#b9b5a8', STONE = '#a9a69c', PALE = '#c3c0b6', WOOD = '#a5835c';
const wall = once(() => { const s = new Sheet(6, 4, 100), g = s.g; s.r(0, 0, 6, 4, '#a39c8d'); for (let i = 0; i < 10; i++) { s.r(i * .6, 0, .6, 4, `rgba(${hash(i, 3) < .5 ? '40,34,26' : '230,224,208'},${.02 + hash(i, 4) * .045})`).r(i * .6, 0, .018, 4, 'rgba(35,30,24,.55)'); } s.r(0, 0, .03, 4, 'rgba(25,22,18,.6)').stains(20, .1); g.fillStyle = 'rgba(214,196,158,.28)'; g.fillRect(0, 0, 6, .35); return s; });
/** The front of a restaurant: a glazed double door in the middle, a folding window here and there, and wall between them. `open` lists the bays with
    glass; behind it lies the room. The others are clad with boards. */
const BAYS = [[.3, 4.2], [4.8, 3.8], [8.9, 4.2]];
const facade = (e, k) => (e.front ??= [])[k] ??= (() => {
  const s = new Sheet(FRONT, 3, 130), F = e.frame, wood = new THREE.Color(e.clad); s.r(0, 0, FRONT, 3, e.back); for (let x = .3; x < FRONT; x += .6) s.r(x, 2.5, .012, .5, 'rgba(40,30,20,.16)');
  BAYS.forEach(([x, w], i) => {
    if (!open(e, k).includes(i)) { // boards of uneven tone
      for (let j = 0, n = Math.round(w / .15); j < n; j++) s.r(x + j * w / n, 0, w / n, 2.5, '#' + wood.clone().multiplyScalar(.84 + hash(j, i, k + 5) * .3).getHexString()).r(x + j * w / n, 0, .014, 2.5, 'rgba(20,14,8,.5)');
      s.r(x, 0, w, .14, 'rgba(20,14,8,.35)').r(x, 2.44, w, .06, F); return;
    }
    s.r(x - .06, 0, w + .12, 2.5, F).r(x, .1, w, 2.32, GLASS).room(x, .1, w, 2.32, e.rooms[i]).r(x, 1.98, w, .06, F);
    if (i === 1) { for (const t of [.95, 1.9, 2.85]) s.r(x + t - .045, .1, .09, 1.9, F); s.r(x + .95, .1, 1.9, .16, F); s.r(x, .1, .95, 2.4, e.back).r(x + 2.85, .1, .95, 2.4, e.back); for (const t of [1.78, 1.98]) s.r(x + t, .85, .04, .5, '#cfc7b4'); }
    else { for (let j = 1; j < 4; j++) s.r(x + j * w / 4 - .03, .1, .06, 1.9, F); s.r(x + w / 2 - .03, 2, .06, .42, F); }
  }); return s; })();
/** Which bays of front `k` have glass: the door and one window in the first, only a window in the second. */
const open = (e, k) => k ? [2 - e.window] : [1, e.window];
const board = e => e.sign ??= (() => { const w = Math.min(8.6, 1.6 + e.name.length * .56), s = new Sheet(w, .84, 180); s.r(0, 0, w, .84, e.board).r(.06, .06, w - .12, .014, e.ink).r(.06, .766, w - .12, .014, e.ink).text(e.name, w / 2, .42, .56, e.ink, '600 1px Arial, Helvetica, sans-serif', w - .5);
  const t = new THREE.CanvasTexture(s.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .7 }); // lamps light it after dark
  m.onBeforeCompile = q => { q.uniforms.uNight = night; q.fragmentShader = 'uniform float uNight;\n' + q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.9,.74)*.85*uNight;'); }; m.customProgramCacheKey = () => 'sea boards'; return { W: w, keep: true, mat: () => m }; })();
const room = name => once(() => { const s = new Sheet(7, 2.7, 110); s.r(0, 0, 7, 2.7, '#5f6466'); for (let i = 0; i < 4; i++) s.r(.1 + i * 1.73, .08, 1.6, 2.05, '#34383a').r(.17 + i * 1.73, .15, 1.46, 1.91, GLASS); return s.text(name, 3.5, 2.4, .28, '#eef0ee', '600 1px Arial, Helvetica, sans-serif', 6.4); });
const ROOMS = [[2724, 122, room('ESPAI DE MAR')], [2800, -32, room('CENTRE DE LA PLATJA')], [2817, -70, room('WC')], [2652, 285, room('BASE NÀUTICA')]];
const passage = once(() => { const s = new Sheet(24, 3.2, 60); s.r(0, 0, 24, 3.2, '#17191a'); for (let i = 0; i < 6; i++) s.r(.5 + i * 4, .1, 3.4, 2.6, '#202a30').r(2.15 + i * 4, .1, .06, 2.6, '#0d0f10'); return s; });
const boards = once(() => { const s = new Sheet(3, 3, 120); s.r(0, 0, 3, 3, '#a08a6c'); for (let i = 0; i < 20; i++) s.r(0, i * .15, 3, .15, `rgba(${hash(i, 8) < .5 ? '50,38,24' : '235,222,196'},${.05 + hash(i, 9) * .14})`).r(0, i * .15, 3, .014, 'rgba(35,26,16,.75)'); s.tall = true; return s; });
let slats = null;
/** The bars of the railing are a picture with holes; from afar they run together into a veil. */
const bars = { keep: true, mat() { if (slats) return slats; const c = canvas(256, 64), g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = '#cbb48a'; g.fillRect(i * 32 + 6, 0, 15, 64); g.fillStyle = 'rgba(60,45,25,.45)'; g.fillRect(i * 32 + 17, 0, 4, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return slats = new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, roughness: .55, metalness: .25, side: THREE.DoubleSide }); } };
let shine = null; const glow = () => shine ??= Object.assign(new THREE.MeshStandardMaterial({ color: '#e9e4d6', roughness: .4, emissive: '#ffe2b0', emissiveIntensity: 0 }), { onBeforeCompile(q) { q.uniforms.uNight = night; q.fragmentShader = 'uniform float uNight;\n' + q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.82,.55)*2.6*uNight;'); }, customProgramCacheKey: () => 'sea lamps' });
/** A beam between two points in the air, `w` wide and `h` high, its top on the points. */
function beam(a, b, w, h, color) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); d.divideScalar(l); const side = new THREE.Vector3(-d.z, 0, d.x).normalize(), up = new THREE.Vector3().crossVectors(side, d); if (up.y < 0) up.negate(); return tint(new THREE.BoxGeometry(l, h, w).translate(l / 2, -h / 2, 0).applyMatrix4(new THREE.Matrix4().makeBasis(d, up, new THREE.Vector3().crossVectors(d, up)).setPosition(...a)), color); }
function railing(w, r) {
  let run = 0; for (let i = 0; i + 1 < r.length;) { let k = i + 1; const [ax, az, ay] = r[i]; while (k + 1 < r.length && Math.hypot(r[k][0] - ax, r[k][1] - az) < 4) k++; const [bx, bz, z] = r[k], l = Math.hypot(bx - ax, bz - az), n = [(bz - az) / l, 0, -(bx - ax) / l];
    w.solid.push(beam([ax, ay + 1.08, az], [bx, z + 1.08, bz], .24, .045, STEEL)); w.tri(bars, [[ax, ay - .02, az], [bx, z - .02, bz], [bx, z + 1.04, bz], [ax, ay + 1.04, az]], [[run, 0], [run + l, 0], [run + l, 1], [run, 1]], n); run += l; i = k; }
}
/** A restaurant: its front, a roof over the door, the name on the edge of it, lamps, sofas and tubs. The tables are laid with those of all cafés. */
function eatery(w, e, mine, heads, F) {
  const lowAt = (s, d) => { const q = by(s, d); return e.floor ? e.floor.y0 : H(q.x, q.z, true) + .15; }, deep = e.deck ? 1.9 : 3.2, top = 2.62;
  const lamp = (s, d, y, r = .07) => { const q = by(s, d); heads.push(new THREE.SphereGeometry(r, 7, 5).translate(q.x, y, q.z)); };
  for (const [k, m] of fronts(e).entries()) { const s = e.s + m, q = by(s); if (!mine(q.x, q.z)) continue; const y = lowAt(s, .5), f = F(s, 0);
    w.hang(f, facade(e, k), -FRONT / 2, FRONT / 2, y, y + 3, .14); const P = [box(FRONT, .14, deep, 0, top, .1 + deep / 2, e.fronts > 1 ? e.back : e.frame), box(FRONT + .04, .2, .06, 0, top, .1 + deep, e.frame)];
    for (const u of [-6.55, -2.05, 2.05, 6.55]) P.push(box(.24, 2.55, .2, u, 1.27, .2, e.back), box(.28, .12, .24, u, .06, .2, e.frame)); // piers stand out from the glass
    for (const u of [-6.5, -2.2, 2.2, 6.5]) P.push(rod([u, 0, deep], [u, top, deep], .045, e.frame));
    P.push(box(.5, .02, .03, 2.75, 1.45, deep + .1, e.frame), box(.52, .74, .04, 2.75, 1.08, deep + .1, '#f4efe2'), box(.56, .06, .4, 2.75, .03, deep + .1, e.frame), rod([2.75, 0, deep + .07], [2.75, 1.45, deep + .07], .025, e.frame)); for (let i = 0; i < 5; i++) P.push(box(i ? .36 : .26, i ? .018 : .05, .01, 2.75, 1.33 - i * .11, deep + .126, i ? '#8b8377' : e.frame)); // the menu
    w.put(f, P, y); for (let u = -6; u <= 6; u += 2) lamp(s + u, .1 + deep * .55, y + top - .12, .08);
    // lamps on a string over the tables
    for (const d of e.deck ? [8.3] : [8]) { for (const u of [-6.6, 0, 6.6]) w.put(F(s + u, d), [rod([0, 0, 0], [0, 3.05, 0], .035, e.frame)], lowAt(s + u, d)); for (const c of [-3.3, 3.3]) { const p = t => { const k = by(s + c + t * 3.3, d); return [k.x, lowAt(s + c + t * 3.3, d) + 3 - .42 * (1 - t * t), k.z]; }; for (let i = -4; i < 4; i++) w.solid.push(beam(p(i / 4), p((i + 1) / 4), .015, .015, '#2c2a27')); for (let i = -3; i <= 3; i++) { const [x, Y, z] = p(i / 3.5); heads.push(new THREE.SphereGeometry(.05, 6, 4).translate(x, Y - .06, z)); } } } }
  const c = by(e.s); if (!mine(c.x, c.z)) return;
  const n = board(e), y = lowAt(e.s, .5) + top + (e.deck ? .8 : .5), D = .1 + deep; w.hang(F(e.s, 0), n, -n.W / 2, n.W / 2, y, y + .84, D + .04); w.put(F(e.s, 0), [box(n.W + .06, .88, .05, 0, .42, D, e.frame), ...[-.38, 0, .38].map(k => rod([k * n.W, -.75, D - .05], [k * n.W, .4, D - .05], .035, e.frame))], y); for (let k = -1; k <= 1; k++) { const u = k * n.W * .32, q = by(e.s + u); w.put(F(e.s + u, 0), [rod([0, .86, D], [0, 1.02, D + .42], .018, e.frame)], y); lamp(e.s + u, D + .44, y + 1, .075); }
  for (const [s, d] of tubs(e)) w.put(F(s, d), [box(.46, .5, 1.6, 0, .25, 0, e.frame), ...[-.55, 0, .55].map((v, i) => ball(.3, 0, .68 + hash(s | 0, i) * .08, v, i % 2 ? '#4f6b3a' : '#5d7a41'))], lowAt(s, d));
  for (const [s, d] of sofas(e)) w.put(F(s, d), [box(1, .06, .8, 0, .42, 0, WOOD), box(.08, .4, .08, 0, .2, 0, e.frame), ...[-1, 1].flatMap(k => [box(1.9, .38, .72, 0, .21, k * .95, '#efeae0'), box(1.9, .36, .18, 0, .56, k * 1.27, '#e4ddcf'), box(.44, .3, .13, -.6, .55, k * 1.12, e.shade), box(.44, .3, .13, .6, .55, k * 1.12, e.ink)])], lowAt(s, d));
}
/** Everything of the waterfront that stands on one tile: `mine(x, z)` says whether a place belongs to it, `masts` are the city's lamps on the wall. */
export function buildSeafront(group, mine, masts, solid) {
  const w = new Work([], 0), low = (x, z) => H(x, z, true), up = (x, z) => H(x, z, false), F = (s, d, turn = 0) => { const q = by(s, d); return { x: q.x, z: q.z, yaw: Math.atan2(q.nx, q.nz) + turn, y: 0 }; };
  if (plan.box) {
    for (const g of guards()) if (mine((g[0] + g[2]) / 2, (g[1] + g[3]) / 2)) solid.push(g);
    // the wall, as far as the two levels lie apart, and the coping on it
    for (let i = 0; i + 1 < plan.line.length; i++) { const s0 = plan.at[i], l = plan.at[i + 1] - s0, n = Math.max(1, Math.ceil(l / 2)); for (let k = 0; k < n; k++) {
      const s = s0 + l * k / n, e = s0 + l * (k + 1) / n - 1e-3, a = by(s, .04), b = by(e, .04), m = by((s + e) / 2); if (!mine(m.x, m.z)) continue;
      const ya = up(a.x, a.z) + .15, yb = up(b.x, b.z) + .15, la = low(a.x, a.z), lb = low(b.x, b.z); if (Math.max(ya - la, yb - lb) < .2) continue;
      w.tri(wall(), [[a.x, la - .4, a.z], [b.x, lb - .4, b.z], [b.x, yb, b.z], [a.x, ya, a.z]], [[s / 6, 0], [e / 6, 0], [e / 6, (yb - lb) / 4], [s / 6, (ya - la) / 4]], [a.nx, 0, a.nz]);
      const c = by(s, -.12), f = by(e + .02, -.12); w.solid.push(beam([c.x, ya + .05, c.z], [f.x, yb + .05, f.z], .46, .16, PALE)); } }
    const begins = r => mine(r[0][0], r[0][1]); for (const r of [...plan.edge, ...plan.rails]) if (begins(r)) railing(w, r);
    for (const p of plan.pieces) { if (!mine(p.x, p.z)) continue; const yaw = Math.atan2(p.ux, p.uz), at = t => [p.x + p.ux * t, p.z + p.uz * t], y = t => p.y0 + (p.y1 - p.y0) * Math.min(1, Math.max(0, t / p.l));
      if (p.kind === 'steps') { const n = Math.max(2, Math.round((p.y0 - p.y1) / .16)), d = p.l / n; for (let i = 0; i < n; i++) { const [x, z] = at((i + .5) * d), top = y((i + .5) * d), foot = Math.min(low(x, z), top) - .3; w.put({ x, z, yaw }, [box(p.w, top - foot, d + .01, 0, (top - foot) / 2, 0, i % 2 ? STONE : '#b1aea4'), box(p.w, .012, .05, 0, top - foot + .006, d / 2 - .04, '#77746c')], foot); } }
      else if (p.kind === 'terrace') { const q = (u, t) => { const [x, z] = at(t); return [x - p.uz * u, p.y0, z + p.ux * u]; }, h = p.w / 2; w.tri(boards(), [q(h, 0), q(-h, 0), q(-h, p.l), q(h, p.l)], [[0, 0], [p.w / 3, 0], [p.w / 3, p.l / 3], [0, p.l / 3]], [0, 1, 0]); const [x, z] = at(p.l / 2); w.put({ x, z, yaw }, [box(p.w, .9, p.l, 0, -.456, 0, '#7d6a52')], p.y0); }
      else if (p.kind === 'landing') { const [x, z] = at(p.l / 2), foot = low(x, z) - .3; w.put({ x, z, yaw }, [box(p.w, p.y0 - foot, p.l, 0, (p.y0 - foot) / 2, 0, STONE)], foot); }
      else { const deck = p.kind === 'bridge', n = Math.ceil(p.l / 3), c = deck ? '#8d9496' : '#8f8d86'; for (const [t, e] of [[-p.e, 0], [0, p.l], [p.l, p.l + p.f]]) if (e > t) { const f = at(t), g = at(e); w.solid.push(beam([f[0], y(t), f[1]], [g[0], y(e), g[1]], p.w, .22, c)); }
        for (let i = 0; i < n; i++) { const [x, z] = at((i + .5) * p.l / n), top = y((i + .5) * p.l / n) - .2, foot = low(x, z) - .3; if (top - foot < .35 || along(x, z)[1] < .5) continue; if (deck) for (const s of [-.8, .8]) w.put({ x, z, yaw }, [rod([s, 0, 0], [s, top - foot, 0], .06, '#6f7678')], foot); }
        if (!deck) for (const s of [-1, 1]) { const q = t => { const [x, z] = at(t); return [x - p.uz * s * p.w / 2, z + p.ux * s * p.w / 2]; }, e = q(0), f = q(p.l), g = [[e[0], low(...e) - .3, e[1]], [f[0], low(...f) - .3, f[1]], [f[0], p.y1, f[1]], [e[0], p.y0, e[1]]]; w.tri(wall(), g, [[0, 0], [p.l / 6, 0], [p.l / 6, .02], [0, .8]], [-p.uz * s, 0, p.ux * s]); } } }
    const heads = []; // what shines after dark
    // rooms in the wall, and the restaurants
    for (const [x, z, sheet] of ROOMS) { const [s] = along(x, z), q = by(s); if (mine(q.x, q.z)) w.hang(F(s, 0), sheet(), -3.5, 3.5, low(q.x, q.z) + .1, low(q.x, q.z) + 2.8, .08); }
    for (const e of EATS) eatery(w, e, mine, heads, F);
    { const a = along(3042, -401)[0], b = along(3067, -426)[0], q = by((a + b) / 2); if (mine(q.x, q.z)) { const y = low(q.x, q.z) + .1; w.hang(F((a + b) / 2, 0), passage(), (a - b) / 2 + .6, (b - a) / 2 - .6, y, y + 3.1, .08); for (let i = 0; i <= 6; i++) w.put(F(a + .8 + (b - a - 1.6) * i / 6, .3), [box(.45, 3.2, .45, 0, 1.6, 0, PALE)], y); } }
    for (const [x0, z0, x1, z1] of plan.bench) { if (!mine(x0, z0)) continue; const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 2.6), at = t => { const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; return [x, H(x, z) + .15, z]; }; for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + .985) / n), lift = (p, y) => [p[0], p[1] + y, p[2]], nx = -(z1 - z0) / l, nz = (x1 - x0) / l; w.solid.push(beam(lift(a, .36), lift(b, .36), .62, .5, STONE)); for (let j = -3; j <= 3; j++) { const o = p => [p[0] + nx * j * .125, p[1] + .44, p[2] + nz * j * .125]; w.solid.push(beam(o(a), o(b), .1, .06, hash(i, j, 3) < .5 ? '#c9bba0' : '#bdae92')); } } }
    for (const d of plan.decks) { if (!mine(d.x, d.z)) continue; const y = low(d.x, d.z) + .36, c = Math.cos(d.yaw), s = Math.sin(d.yaw), q = (u, v) => [d.x + u * c + v * s, y, d.z - u * s + v * c]; w.tri(boards(), [q(-4.6, 3.8), q(4.6, 3.8), q(4.6, -3.8), q(-4.6, -3.8)], [[0, 0], [3, 0], [3, 2.5], [0, 2.5]], [0, 1, 0]);
      w.put(d, [box(9.2, .5, 7.6, 0, -.255, 0, '#80705a'), ...[-1.8, -.6, .6, 1.8].flatMap(u => [rod([u, 0, 1.6], [u, 2.25, 1.6], .055, '#a9aeb0'), box(.09, .05, .34, u, 2.2, 1.72, '#8d9294')]), box(.55, .5, .55, -3.4, .25, 2.6, '#eeebe2'), box(.55, .5, .55, 3.2, .25, 2.4, '#eeebe2'), tint(new THREE.CylinderGeometry(.33, .28, .9, 14).translate(-3.9, .45, -2.7), '#d9c21f'), tint(new THREE.CylinderGeometry(.33, .28, .9, 14).translate(-3.1, .45, -2.8), '#3c6f8f')], y); }
    for (const m of masts) { const [s] = along(m[0], m[1]), q = by(s, -.75), f = { ...F(s, -.75), y: up(q.x, q.z) + .15 }; w.put(f, [rod([0, 0, 0], [.55, 11.5, 0], .1, '#c3c0b2', .06, 10), box(.5, .05, .4, 0, .03, 0, '#8f8d86'), ...[7.4, 8.4, 9.4, 10.4].map((y, i) => rod([y * .048, y, 0], [y * .048 + (i % 2 ? .5 : -.5), y + .05, .15], .03, '#a8a598'))], f.y); solid.push([q.x - .12, q.z - .12, q.x + .12, q.z + .12]);
      for (const [i, y] of [7.4, 8.4, 9.4, 10.4].entries()) { const u = y * .048 + (i % 2 ? .62 : -.62); w.put(f, [tint(new THREE.CylinderGeometry(.1, .24, .36, 12, 1).rotateX(-.5).translate(u, y, .2), '#7f8f86')], f.y); heads.push(new THREE.CircleGeometry(.21, 12).rotateX(Math.PI / 2 - .5).translate(u, y - .16, .29).rotateY(f.yaw).translate(f.x, f.y, f.z)); } }
    if (heads.length) { const p = [], N = []; for (const h of heads) { const g = h.toNonIndexed(); p.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); const o = new THREE.Mesh(g, glow()); o.userData.landmark = o.userData.keep = true; group.add(o); }
  }
  if (mine(...STAR)) star(w, solid); if (mine(...SAILS)) sails(w, group, solid);
  if (w.solid.length || w.faces.size) w.done(group);
}
/* L'Estel Ferit, 1992: four rusty cubes, ten metres in all, stacked askew, with windows that glow at dusk. */
export const STAR = [2516.6, 616.6];
const cube = once(() => { const s = new Sheet(2.6, 2.5, 120); s.r(0, 0, 2.6, 2.5, '#3b2c23').stains(20, .16).r(.42, .4, 1.76, 1.62, '#1b1512').r(.48, .46, 1.64, 1.5, GLASS); for (let i = 1; i < 4; i++) s.r(.48 + i * .41 - .02, .46, .04, 1.5, '#241b16'); for (let j = 1; j < 3; j++) s.r(.48, .46 + j * .5 - .02, 1.64, .04, '#241b16'); return s; });
function star(w, solid) {
  const [x, z] = STAR, y = H(x, z) + .1; [[0, 0, 0], [.22, -.12, .1], [-.2, .1, -.07], [.12, .16, .13]].forEach(([a, b, turn], i) => { const f = { x: x + a, z: z + b, yaw: .43 + turn }, Y = y + i * 2.5; for (let k = 0; k < 4; k++) w.hang({ ...f, yaw: f.yaw + k * Math.PI / 2 }, cube(), -1.3, 1.3, Y, Y + 2.48, 1.3); w.put(f, [box(2.58, 2.46, 2.58, 0, 1.24, 0, '#33261e'), box(2.66, .07, 2.66, 0, 2.47, 0, '#2a1f19')], Y); });
  for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) solid.push([x + a * 1.5, z + b * 1.5, x + c * 1.5, z + d * 1.5]);
}
/* The shade sails of Plaça del Mar: rows of poles, and between them cloth in sand, white and blue, drawn high at one corner and low at the next. */
export const SAILS = [2394, 822];
let cloth = null, petals = null;
function sails(w, group, solid) {
  const STEP = 8.5, N = 4, yaw = .45, [cx, cz] = SAILS, c = Math.cos(yaw), s = Math.sin(yaw), at = (i, j) => { const u = (i - (N - 1) / 2) * STEP, v = (j - (N - 1) / 2) * STEP; return [cx + u * c + v * s, cz - u * s + v * c]; }, tall = (i, j) => (i + j) % 2 ? 4.3 : 6.1, base = H(cx, cz) + .15, p = [], C = [], tone = new THREE.Color();
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const [x, z] = at(i, j), y = H(x, z) + .1; w.put({ x, z, yaw }, [rod([0, 0, 0], [0, base - y + tall(i, j) + .25, 0], .11, '#8d9396', .09, 12), box(.4, .05, .4, 0, .06, 0, '#6d7274')], y); solid.push([x - .13, z - .13, x + .13, z + .13]); }
  const M = 8; for (let i = 0; i + 1 < N; i++) for (let j = 0; j + 1 < N; j++) { if (hash(i, j, 77) < .08) continue; tone.set(['#e9c48c', '#f1ede2', '#2f5d92'][(i + j * 2) % 3]); const Y = [tall(i, j), tall(i + 1, j), tall(i, j + 1), tall(i + 1, j + 1)];
    const pt = (a, b) => { const pull = .13 * STEP, e = Math.sin(a * Math.PI), f = Math.sin(b * Math.PI), u = i + .015 + .97 * a + (pull / STEP) * f * (1 - 2 * a) , v = j + .015 + .97 * b + (pull / STEP) * e * (1 - 2 * b), q = at(u, v); return [q[0], base + Y[0] * (1 - a) * (1 - b) + Y[1] * a * (1 - b) + Y[2] * (1 - a) * b + Y[3] * a * b, q[1]]; };
    for (let a = 0; a < M; a++) for (let b = 0; b < M; b++) { const q = [pt(a / M, b / M), pt((a + 1) / M, b / M), pt((a + 1) / M, (b + 1) / M), pt(a / M, (b + 1) / M)]; for (const k of [0, 2, 1, 0, 3, 2]) { p.push(...q[k]); C.push(tone.r, tone.g, tone.b); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); cloth ??= new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .85, emissive: '#fff', emissiveIntensity: 0 });
  // the sun shines through the cloth: from below it is nearly as bright as from above
  if (!cloth.userData.on) { cloth.userData.on = true; cloth.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif(!gl_FrontFacing) reflectedLight.indirectDiffuse*=2.1;'); }; }
  const o = new THREE.Mesh(g, cloth); o.castShadow = true; o.receiveShadow = true; o.userData.landmark = o.userData.keep = true; group.add(o);
  // white petals round every pole
  if (!petals) { const k = 512, d = canvas(k), e = d.getContext('2d'); e.strokeStyle = '#e9e7df'; e.lineWidth = 17; for (let i = 0; i < 4; i++) { e.save(); e.translate(k / 2, k / 2); e.rotate(i * Math.PI / 2 + Math.PI / 4); e.beginPath(); e.moveTo(0, 0); e.quadraticCurveTo(k * .16, -k * .3, 0, -k * .66); e.quadraticCurveTo(-k * .16, -k * .3, 0, 0); e.stroke(); e.restore(); } const t = new THREE.CanvasTexture(d); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; petals = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); }
  const Q = [], U = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const f = (u, v) => { const [x, z] = at(i - .5 + u / 4, j - .5 + v / 4); return [x, H(x, z) + .165, z]; }; for (const [u, v] of [[a, b], [a + 1, b + 1], [a + 1, b], [a, b], [a, b + 1], [a + 1, b + 1]]) { Q.push(...f(u, v)); U.push(u / 4, 1 - v / 4); } }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); h.computeVertexNormals(); const m = new THREE.Mesh(h, petals); m.receiveShadow = true; m.userData.landmark = m.userData.keep = true; group.add(m);
}
/** Is there anything of the waterfront on this tile? */
export const seaside = (x, z, size) => !!plan.box && x < Math.max(plan.box[1], SAILS[0] + 20) && x + size > SAILS[0] - 20 && z < SAILS[1] + 20 && z + size > plan.box[2];
/** A breakwater: great blocks of stone tipped into the sea. The map draws its outline as if it were a house. */
export function rocks(w, units) {
  for (const u of units) {
    const X = u.ring.map(p => p[0]), Z = u.ring.map(p => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Z), d = Math.max(...Z), foot = u.base > .5 ? u.base : 2, n = Math.min(1500, Math.ceil(u.area / 2.1)), size = Math.sqrt(u.area / n), step = size * .98;
    const edge = (x, z) => { let m = 1e9, on = false; for (const r of [u.ring, ...u.holes]) r.forEach(([p, q], i) => { const [s, t] = r[(i + 1) % r.length], l = (s - p) ** 2 + (t - q) ** 2 || 1, k = Math.min(1, Math.max(0, ((x - p) * (s - p) + (z - q) * (t - q)) / l)); m = Math.min(m, Math.hypot(x - p - (s - p) * k, z - q - (t - q) * k)); if ((q > z) !== (t > z) && x < (s - p) * (z - q) / (t - q) + p) on = !on; }); return on ? m : -m; };
    for (let x = a - 4, i = 0; x < b + 4; x += step, i++) for (let z = c - 4, j = 0; z < d + 4; z += step, j++) { const px = x + (hash(i, j, 1) - .5) * step * .7 + (j % 2) * step / 2, pz = z + (hash(i, j, 2) - .5) * step * .7, e = edge(px, pz); if (e < -4) continue;
      const top = foot + (e > 0 ? .3 + Math.min(.7, e * .25) : e * .85) + (hash(i, j, 3) - .5) * .5, r = size * (.62 + hash(i, j, 4) * .3), g = new THREE.IcosahedronGeometry(1, 0).scale(r, r * (.62 + hash(i, j, 5) * .3), r * (.8 + hash(i, j, 6) * .4)).rotateX(hash(i, j, 7) * 6).rotateY(hash(i, j, 8) * 6).translate(px, top - r * .45 - w.base, pz); const k = .72 + hash(i, j, 9) * .34, wet = top < .7 ? .55 : 1; w.solid.push(tint(g, new THREE.Color(.21 * k * wet, .19 * k * wet, .165 * k * wet))); }
  }
}
