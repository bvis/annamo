import { Sheet, GLASS, THREE, box, ball, drum, rod, tint, flags, front } from '../../../src/landmarks/kit.js';
import { once, sides, surround, walls } from '../../../src/landmarks/shapes.js';
import { H } from '../../../src/shared/land.js';
import { frame } from './steps.js';
import { place } from './coastRailPlan.js';
/* The houses everyone in Badalona knows, by eye after public photographs: the town hall, the railway station, the museum and the church of
   Santa Maria. Outlines from the Catastro, heights from the ICGC's LiDAR. */
const TILE = '#a5563f', rect = (F, u0, u1, z0, z1) => [[u0, z0], [u1, z0], [u1, z1], [u0, z1]].map(([u, z]) => { const p = frame(F, u, z); return [p.x, p.z]; });
/** A painted front whose top is not level: `pts` in its own metres from the left foot. */
const gable = (w, F, s, pts, y0, out = 0) => w.tri(s, pts.map(([x, y]) => { const q = frame(F, x - s.W / 2, out); return [q.x, y0 + y, q.z]; }), pts.map(([x, y]) => [x / s.W, Math.min(.999, Math.max(.001, y / s.H))]), [Math.sin(F.yaw), 0, Math.cos(F.yaw)]);
const slope = ([x0, y0], [x1, y1], z, c, t, d) => tint(new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), t, d).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2 + t / 2, z), c);
const clock = (s, x, y, r) => { s.disc(x, y, r, '#f4f2ea').ring(x, y, r, r * .12, '#5a564e'); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s.line([[x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7], [x + Math.cos(a) * r * .85, y + Math.sin(a) * r * .85]], r * .08, '#2a2a2a'); } return s.line([[x, y], [x + r * .45, y + r * .2]], r * .1, '#2a2a2a').line([[x, y], [x - r * .15, y + r * .7]], r * .08, '#2a2a2a'); };

// ---- the town hall on Plaça de la Vila: a gabled front of three bays between round corners
const LIME = '#ece4d2', SHADE = '#d6ccb6', IRON = '#2c2e30';
const arch = (s, x, y, w, h, c = GLASS) => { s.fill(x - w / 2 - .3, y + h * .45, w + .6, h * .55 + .32, 'round', SHADE).fill(x - w / 2 - .16, y + h * .45, w + .32, h * .55 + .16, 'round', LIME).fill(x - w / 2, y, w, h, 'round', '#3c3329'); s.fill(x - w / 2 + .09, y + .05, w - .18, h - .14, 'round', c); return c === GLASS ? s.r(x - .04, y, .08, h - .1, '#4a3b2e').r(x - w / 2, y + h - w / 2, w, .07, '#4a3b2e') : s; };
const gate = (s, x, w, h) => { arch(s, x, 0, w, h, '#57544c'); for (let k = -w / 2 + .2; k < w / 2 - .1; k += .22) s.r(x + k, 0, .05, h * .82, IRON); return s.r(x - w / 2, 1.2, w, .07, IRON).r(x - w / 2, h - w / 2, w, .1, IRON); };
const three = (s, x, y) => { for (const d of [-.8, 0, .8]) s.fill(x + d - .37, y, .74, 1.62, 'round', SHADE).fill(x + d - .26, y + .05, .52, 1.42, 'round', GLASS); return s.r(x - 1.35, y - .14, 2.7, .16, SHADE); };
const hallFront = once(() => { const s = new Sheet(14.2, 17, 75).r(0, 0, 14.2, 17, LIME).stains(16, .05).r(0, 0, 14.2, .7, SHADE); for (const x of [2.7, 7.1, 11.5]) gate(s, x, 2.3, 3.8); s.band(4.95, .22, SHADE).band(9.85, .16, SHADE); arch(arch(arch(s, 2.7, 5.9, 1.2, 2.9), 11.5, 5.9, 1.2, 2.9), 7.1, 5.4, 2.1, 5.3); three(three(s, 2.7, 10.9), 11.5, 10.9).r(6.3, 11.4, 1.6, .55, '#c9bfa8').disc(7.1, 12.75, .55, '#b9ae97').disc(7.1, 12.75, .4, '#d8cdb4'); for (const x of [2.7, 11.5]) s.fill(x - .25, 13.5, .5, .7, 'round', '#3a352c'); return clock(s, 7.1, 14.2, .45); });
const hallSide = once(() => { const s = new Sheet(3.3, 15, 75).r(0, 0, 3.3, 15, LIME).stains(6, .05).r(0, 0, 3.3, .7, SHADE); for (const x of [.95, 2.35]) s.fill(x - .42, 1.5, .84, 2.2, 'round', SHADE).fill(x - .3, 1.6, .6, 1.95, 'round', GLASS); s.band(4.95, .22, SHADE).band(9.85, .16, SHADE); arch(s, 1.65, 5.9, 1.15, 2.9); for (const x of [1.2, 2.1]) s.fill(x - .37, 10.9, .74, 1.62, 'round', SHADE).fill(x - .26, 10.95, .52, 1.42, 'round', GLASS); return s.band(14.3, .4, SHADE, .5); });
export function vila(w) {
  const A = [7217.6, -7566.7], B = [7227.2, -7556.2], C = [7241.5, -7569.5], D = [7232.8, -7580.8], F = front(...B, ...A), up = H(F.x + Math.sin(F.yaw) * 3, F.z + Math.cos(F.yaw) * 3) - w.base, P = [], k = F.w / 14.2;
  gable(w, F, hallFront(), [[7.1, 0], [14.2, 0], [14.2, 15], [7.1, 16.7], [0, 15], [0, 0]], up);
  for (const f of sides([A, B, C, D])) if (Math.hypot(f.x - F.x, f.z - F.z) > 2) w.hang(f, hallSide(), -f.w / 2, f.w / 2, up, up + 15, 0, [0, 0, Math.round(f.w / 3.3), 1]);
  for (const f of sides([A, B, C, D])) w.hang(f, hallSide(), -f.w / 2, f.w / 2, up - 3, up, 0, [0, .001, 1, .02]);
  w.cap([A, B, C, D], up + 14.7, '#b9674c');
  for (const e of [-1, 1]) { const x = e * 6.75 * k; for (let y = 0; y < 13.6; y += .8) P.push(drum(.5, .5, .74, x, y, -.12, LIME, 14), drum(.45, .45, .06, x, y + .74, -.12, SHADE, 14)); P.push(drum(.52, .85, 1, x, 13.6, -.12, '#8d8266', 14), box(1.8, .25, 1.6, x, 14.6, -.1, SHADE), slope([e * 7.6 * k, 14.85], [0, 16.7], 0, LIME, .5, 1.1), slope([e * 7.3 * k, 14.55], [0, 16.35], .25, SHADE, .22, .5)); for (let i = 1; i < 12; i++) P.push(box(.2, .3, .35, e * i * .58, 14.55 + (1 - i * .58 / 7.3) * 1.75 - .28, .22, SHADE)); }
  P.push(box(5, .22, 1.15, 0, 5.15, .55, SHADE), box(5, .06, .06, 0, 6.3, 1.05, IRON)); for (let x = -2.45; x <= 2.5; x += .175) P.push(box(.03, 1.05, .03, x, 5.75, 1.05, IRON)); for (const e of [-1, 1]) { P.push(box(.05, 1.05, 1, e * 2.45, 5.75, .55, IRON), box(.35, .5, .9, e * 2, 4.85, .4, SHADE), rod([e * 2.3, 6.3, 1], [e * 2.3, 7.9, 1], .04, IRON, .03, 6), ball(.16, e * 2.3, 8, 1, '#efe9d6')); const x = e * 4.4 * k; P.push(box(1.7, .16, .6, x, 5.72, .28, SHADE)); for (let i = -4; i <= 4; i++) P.push(box(.03, .95, .03, x + i * .19, 6.25, .53, IRON)); P.push(box(1.65, .05, .05, x, 6.75, .53, IRON)); }
  P.push(...flags(0, 16.4, -.6)); w.put(F, P, up);
}

// ---- the railway station: claret and cream, seven bays on three floors, with its long shelter on the platform
const CLARET = '#7d2630', CREAM = '#eadfc6', DEEP = '#cdbf9f';
const bricks = s => { const g = s.g; g.fillStyle = 'rgba(40,8,10,.22)'; for (let y = 0; y < s.H; y += .16) g.fillRect(0, y, s.W, .025); for (let y = 0, j = 0; y < s.H; y += .16, j++) for (let x = (j % 2) * .16; x < s.W; x += .32) g.fillRect(x, y, .02, .16); return s; };
/** One floor under another, at the places given. */
const bays = (s, X) => { s.r(0, 0, s.W, .55, '#5a5652'); for (const x of X) s.fill(x - .98, .55, 1.96, 3.85, 'round', CREAM).fill(x - .68, .2, 1.36, 3.85, 'round', '#2e2621').fill(x - .6, .2, 1.2, 3.72, 'round', GLASS).r(x - .68, 2.75, 1.36, .12, '#4a3a30').r(x - .04, .2, .08, 2.6, '#4a3a30').win(x - .5, 6.95, 1, 2.15, { top: 'low', edge: CREAM, rim: .3, bar: '#dad4c4', cols: 1, rows: 3 }).win(x - .5, 11.05, 1, 1.05, { edge: CREAM, rim: .26, bar: '#dad4c4', cols: 1, rows: 1 });
  return s.r(0, 5.5, s.W, .8, CREAM).r(0, 5.62, s.W, .07, DEEP).r(0, 9.75, s.W, .85, CREAM).r(0, 9.9, s.W, .3, DEEP).r(0, 12.75, s.W, 2.1, CREAM).r(0, 12.95, s.W, .3, DEEP).r(0, 13.5, s.W, .12, DEEP); };
const post = (s, x, w = .75) => s.r(x - w / 2, .55, w, 14.3, CREAM).r(x - w / 2, .55, .06, 14.3, DEEP);
const stationFront = once(() => { const s = bays(bricks(new Sheet(26.4, 14.85, 60).r(0, 0, 26.4, 14.85, CLARET)), [2.6, 5.9, 9.9, 13.2, 16.5, 20.5, 23.8]); for (const x of [.4, 8, 18.4, 26]) post(s, x); return s; });
const stationSide = once(() => { const s = bays(bricks(new Sheet(12.6, 14.85, 60).r(0, 0, 12.6, 14.85, CLARET)), [2.9, 6.3, 9.7]); return post(post(s, .4), 12.2); });
const lodge = once(() => { const s = bricks(new Sheet(7, 4.7, 70).r(0, 0, 7, 4.7, CLARET)); s.r(0, 0, 7, .9, CREAM).r(0, 3.75, 7, .95, CREAM).r(0, 3.9, 7, .08, DEEP).r(0, 0, .5, 4.7, CREAM).r(6.5, 0, .5, 4.7, CREAM); return s.fill(1.1, 1, 4.8, 2.6, 'low', CREAM).win(1.4, 1.15, 4.2, 2, { top: 'low', edge: null, cols: 5, rows: 1, bar: '#d9d2c0' }); });
export function station(w) {
  const at = (s, o) => { const p = place(s, o); return [p.x, p.z]; }, ring = [at(4619.9, -17.8), at(4646.4, -17.8), at(4646.4, -30.4), at(4619.9, -30.4)], M = place(4633.1, -17.8), up = H(M.x, M.z) - w.base + .1, P = [];
  const all = sides(ring).sort((a, b) => b.w - a.w); all.forEach((F, i) => { w.hang(F, i < 2 ? stationFront() : stationSide(), -F.w / 2, F.w / 2, up, up + 14.85, 0); w.hang(F, stationSide(), -F.w / 2, F.w / 2, up - 2, up, 0, [0, .003, 1, .02]); w.put(F, [box(F.w + .5, .28, .5, 0, 13.35, .02, CREAM), box(F.w + .3, .2, .4, 0, 10.6, .02, CREAM), box(F.w + .3, .16, .35, 0, 6.25, .02, CREAM), box(F.w + .2, .2, .4, 0, 14.85, 0, CREAM)], up); });
  w.cap(ring, up + 13.9, '#7d5a48');
  for (const F of all.slice(0, 2)) { P.length = 0; const s = new THREE.Shape(); s.moveTo(-2.1, 0); s.lineTo(-2.1, .8); s.absarc(0, .8, 1.5, Math.PI, 0, true); s.lineTo(2.1, .8); s.lineTo(2.1, 0); P.push(box(10.4, .9, .5, 0, 15.3, -.1, CREAM), tint(new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false, curveSegments: 12 }).translate(0, 15, -.3), CREAM), drum(.75, .75, .1, 0, 0, 0, DEEP, 20).rotateX(Math.PI / 2).translate(0, 16.1, .2)); for (const x of [-5.2, 5.2]) P.push(box(1.1, 1.3, .7, x, 15.4, 0, CREAM), ball(.45, x, 16.1, 0, CREAM)); for (const x of [-12.9, 12.9]) P.push(box(.8, .7, .7, x, 15.1, 0, CREAM)); w.put(F, P.map(g => g.clone()), up); }
  const low = [[4612.6, -18.3], [4613.8, -17.2], [4619.9, -17.3], [4619.9, -22.1], [4613.6, -22.2], [4612.6, -20.8]].map(p => at(...p)); for (const F of sides(low)) { const small = F.w < 3; w.hang(F, lodge(), -F.w / 2, F.w / 2, up - .01, up + 4.7, 0, small ? [0, 0, .07, 1] : [0, 0, 1, 1]); w.put(F, [box(F.w + .3, .22, .35, 0, 4.7, 0, CREAM)], up); } w.cap(low, up + 4.5, '#9a5a48');
  // the shelter along the platform, on dark posts
  const S = place(4631.5, -15.7), F = { ...S, yaw: -Math.atan2(S.dz, S.dx) }, R = [box(31, .16, 4.4, 0, 5, .1, '#8f8a84'), box(31, .34, .1, 0, 4.86, 2.3, '#9c5f4c')]; for (let x = -15; x <= 15; x += 5) R.push(rod([x, 0, 1.9], [x, 4.9, 1.9], .08, IRON, .08, 8), box(.08, .14, 4, x, 4.8, .1, IRON)); w.put(F, R, up);
}

// ---- the museum over the Roman baths: a round white front of slabs with narrow slits, a glazed gallery on top
const SLAB = '#ddd7cb', METAL = '#6f6963', ARC = 27.6;
const drumFront = once(() => { const s = new Sheet(6.4, ARC, 60).stone(SLAB, 1.07, .55, 'rgba(90,84,74,.3)', 0, 0, 6.4, ARC, .05); s.r(0, 0, 6.4, 4.7, GLASS).r(0, 0, 6.4, .25, '#3b3835'); for (let x = 0; x < 6.4; x += 1.6) s.r(x, 0, .08, 4.7, '#23211f'); for (let j = 0; j < 6; j++) for (const x of [j % 2 ? 2.7 : .4, j % 2 ? 5.9 : 3.6]) for (const d of [0, .85]) s.r(x - .05, 6.4 + j * 2.75 + d, 1.4, .46, '#8d877b').r(x, 6.45 + j * 2.75 + d, 1.3, .36, GLASS); s.r(0, 23.1, 6.4, 3.7, GLASS); for (let x = 0; x < 6.4; x += 1.6) s.r(x, 23.1, .3, 3.7, '#efeae0').r(x + .9, 23.1, .06, 3.7, '#b8b2a6'); return s.r(0, 22.95, 6.4, .2, '#f0ebe1').r(0, 25, 6.4, .07, '#b8b2a6'); });
const plainWall = once(() => new Sheet(6, 6, 40).r(0, 0, 6, 6, '#d8b9a6').stains(8, .05));
const sign = once(() => new Sheet(8, 1.1, 90).r(0, 0, 8, 1.1, METAL).text('MUSEU DE BADALONA', 4, .52, .62, '#3f8fd0', '600 1px Helvetica, sans-serif', 7.6));
export function museum(w, units) {
  const R = [[7237.7, -7780.4], [7240.9, -7783.6], [7243.1, -7786.5], [7244.3, -7789], [7245, -7793.1], [7244.9, -7795.6], [7243.9, -7799.4], [7242.2, -7802.7], [7240.2, -7805.3], [7237.8, -7807.9]], up = H(7247, -7794) - w.base, X = 7231, Z = -7794;
  for (const u of units) { if (Math.abs(u.h - 26.8) < .6) continue; walls(w, u.ring, plainWall(), -3, u.h + u.base - w.base, false); w.cap(u.ring, u.h + u.base - w.base - .05, '#a8483f', u.holes); }
  // the round front is one sheet from end to end, a hand's breadth before the walls of the map
  const out = (p, d) => { const l = Math.hypot(p[0] - X, p[1] - Z); return [p[0] + (p[0] - X) / l * d, p[1] + (p[1] - Z) / l * d]; }, Q = R.map(p => out(p, .2)); let a = 0;
  for (let i = 1; i < Q.length; i++) { const F = front(...Q[i - 1], ...Q[i]), away = Math.sin(F.yaw) * (F.x - X) + Math.cos(F.yaw) * (F.z - Z) > 0, f = away ? F : front(...Q[i], ...Q[i - 1]), b = a + F.w / 6.4; w.hang(f, drumFront(), -F.w / 2, F.w / 2, up, up + ARC, 0, away ? [a, 0, b, 1] : [b, 0, a, 1]); a = b; w.put(f, [box(F.w + .1, .5, .9, 0, ARC, -.4, '#efeae0')], up); }
  w.block([...Q, out([7236, -7806.2], 0), out([7236.2, -7781.9], 0)], up + ARC - .3, up + ARC, '#efeae0');
  // the metal canopy, drawn out to a point over the corner
  const tip = [7250.2, -7793.6], C = [out(R[2], .1), out(R[4], .1), out(R[6], .1), out(R[7], 2.2), tip, out(R[1], 2.2)]; w.block(C, up + 4.1, up + 5.4, METAL, null, '#57524d');
  for (const [p, q] of [[C[3], tip], [tip, C[5]]]) { const F = front(...p, ...q), f = Math.sin(F.yaw) * (F.x - X) + Math.cos(F.yaw) * (F.z - Z) > 0 ? F : front(...q, ...p); w.hang(f, sign(), -3.6, 3.6, up + 4.25, up + 5.25, .05); }
  w.add(rod([7248.6, up, -7793.7], [7248.6, up + 4.2, -7793.7], .16, '#8b857d', .16, 10));
}

// ---- Santa Maria in the old town on the hill: a stone front of 1909 with a star in its rose and an eight-sided bell tower
const STONE = '#cbb389', RIM = '#b39a70', CHURCH = front(7137.8, -7839.9, 7119.4, -7827.5);
const ashlar = (s, c = STONE) => s.stone(c, .75, .36, 'rgba(90,66,38,.25)', 0, 0, s.W, s.H, .12);
const face = once(() => { const s = ashlar(new Sheet(22.2, 21, 65)).stains(24, .07).r(0, 0, 22.2, 1.1, '#a8916a'); s.band(9.6, .7, RIM, .7).band(17.6, .75, RIM, .6); for (const x of [.8, 4.6, 17.6, 21.4]) for (const [y, h] of [[1.1, 8.4], [10.4, 7.1]]) s.r(x - .5, y, 1, h, '#d3bd95').r(x - .5, y, .08, h, RIM).r(x + .42, y, .08, h, RIM).r(x - .65, y + h - .6, 1.3, .6, RIM);
  s.disc(11.1, 13.9, 2.35, RIM).disc(11.1, 13.9, 2.05, '#d8c49d').disc(11.1, 13.9, 1.8, '#26343c'); for (const f of [0, Math.PI]) s.line([0, 1, 2, 0].map(i => [11.1 + Math.sin(f + i * Math.PI * 2 / 3) * 1.75, 13.9 + Math.cos(f + i * Math.PI * 2 / 3) * 1.75]), .13, '#b7a47c'); s.disc(11.1, 13.9, .4, '#4d6f86');
  for (const x of [2.7, 19.5]) s.fill(x - .85, 11.4, 1.7, 3.5, 'low', RIM).win(x - .6, 11.7, 1.2, 2.9, { top: 'low', edge: null, glass: '#33505f', bar: '#6b6152', cols: 2, rows: 4 }); return s.r(6.4, 4.4, .8, 1.1, '#e9e4d6').r(15, 4.4, .8, 1.1, '#e9e4d6'); });
const rubble = once(() => { const s = new Sheet(5, 10, 50).r(0, 0, 5, 10, '#9c8468'); for (let i = 0; i < 420; i++) { const k = (i * 7919 % 997) / 997, q = (i * 104729 % 991) / 991; s.r(k * 5, q * 10, .22 + k * .25, .14 + q * .12, ['#b59a78', '#857056', '#a68a6d', '#8f6a50'][i % 4]); } return s.r(0, 0, .5, 10, '#8a4f3a').r(0, 9.5, 5, .5, '#8a4f3a'); });
const clere = once(() => ashlar(new Sheet(4.6, 8.4, 50), '#a98d6c').fill(1.1, 1.6, 2.4, 4.6, 'round', '#8a4f3a').fill(1.4, 1.9, 1.8, 4, 'round', GLASS).r(0, 7.9, 4.6, .5, '#8a4f3a'));
const shaft = once(() => ashlar(new Sheet(2.15, 14.5, 70)).band(9.6, .3, RIM).band(14, .5, RIM));
const bell = once(() => ashlar(new Sheet(2.15, 14.5, 70)).band(9.6, .3, RIM).band(14, .5, RIM).fill(.5, 10.5, 1.15, 2.8, 'round', RIM).fill(.62, 10.5, .9, 2.65, 'round', '#1d1a17')), dial = once(() => clock(ashlar(new Sheet(2, 2, 90)), 1, 1, .85));
export function santaMaria(w) {
  const F = CHURCH, up = H(F.x + Math.sin(F.yaw) * 4, F.z + Math.cos(F.yaw) * 4) - w.base, P = [], E = 37.4;
  // nave and aisles, each aisle under a roof leaning on the nave
  const nave = rect(F, -7.4, 6.2, -E, -1); walls(w, nave, clere(), up + 9.6, up + 18); w.ridge({ ring: nave }, up + 18, 2.2, TILE);
  for (const [u0, u1, z1, hi, lo] of [[-7.4, -15.6, -6.6, 11.8, 9.6], [6.2, 15.2, -8.6, 11.8, 9]]) {
    const q = rect(F, Math.min(u0, u1), Math.max(u0, u1), -E, z1); walls(w, q, rubble(), up - 4, up + lo); const p = (u, z, y) => { const g = frame(F, u, z); return [g.x, up + y, g.z]; }, m = Math.abs(u1 - u0), a = Math.atan2(hi - lo, m), l = Math.hypot(m + .5, hi - lo);
    P.push(tint(new THREE.BoxGeometry(l, .2, E + z1 + .5).rotateZ(u1 < u0 ? a : -a).translate((u0 + u1) / 2, (hi + lo) / 2, (z1 - E) / 2), TILE));
    for (const z of [z1, -E]) { const t = [p(u0, z, lo), p(u1, z, lo), p(u0, z, hi)], n = z === z1 ? 1 : -1, N = [Math.sin(F.yaw) * n, 0, Math.cos(F.yaw) * n]; w.tri(rubble(), (u1 < u0) === (n > 0) ? t.toReversed() : t, [[0, .9], [1, .9], [0, .99]], N); }
  }
  walls(w, rect(F, -11.1, 11.1, -8.7, -.05), rubble(), up - 2, up + 11); walls(w, rect(F, -11.1, 11.1, -1.2, -.05), shaft(), up + 9, up + 17.9);
  gable(w, F, face(), [[11.1, 0], [22.2, 0], [22.2, 18.3], [16.4, 18.3], [11.1, 20.9], [5.8, 18.3], [0, 18.3], [0, 0]], up);
  P.push(box(22.9, .35, 1.5, 0, 18.35, -.4, RIM), box(22.6, .3, .7, 0, 10.1, .05, RIM), slope([-5.6, 18.45], [0, 21], -.2, RIM, .32, 1.3), slope([0, 21], [5.6, 18.45], -.2, RIM, .32, 1.3), ball(.3, 0, 21.6, 0, RIM));
  // the door between two pairs of pilasters, three saints above it
  P.push(surround(2.7, 4.9, .4, .3, 0, 0, .3, RIM, 'low'), box(2.7, 4.7, .1, 0, 2.35, .06, '#5d4128')); for (const x of [-.65, .65]) for (const y of [.8, 2.2, 3.6]) P.push(box(1, 1.1, .05, x, y, .13, '#74533a')); for (const e of [-1, 1]) P.push(box(.75, 5.4, .45, e * 2.35, 2.7, .2, '#d3bd95'), box(1.9, .4, .85, e * 2.5, 5.7, .35, RIM), box(.75, .4, .5, e * 2.6, 6.1, .35, RIM), drum(.34, .22, 1.5, e * 2.6, 6.3, .35, '#a77f63', 8), ball(.2, e * 2.6, 7.95, .35, '#a77f63'));
  { const s = new THREE.Shape(); s.absarc(0, 5.7, 1.75, Math.PI, 0, true); const o = new THREE.Path(); o.absarc(0, 5.7, 1.35, Math.PI, 0, true); s.holes.push(o); P.push(tint(new THREE.ExtrudeGeometry(s, { depth: .75, bevelEnabled: false, curveSegments: 12 }), RIM), drum(.36, .22, 1.8, 0, 7.7, .35, '#d9c8a5', 8), ball(.22, 0, 9.65, .35, '#d9c8a5')); }
  for (let k = 0; k < 4; k++) P.push(box(7 + k * .8, .17, 1.2 + k * .4, 0, .6 - k * .17, .6 + k * .2, '#b8a88a'));
  w.put(F, P, up);
  // the tower over the left end of the front, with the iron cage of its bells
  const T = frame(F, -7.9, -2.75), ring = Array.from({ length: 8 }, (_, i) => { const a = F.yaw + (i + .5) * Math.PI / 4; return [T.x + Math.sin(a) * 2.75, T.z + Math.cos(a) * 2.75]; });
  sides(ring).forEach(f => { const turn = Math.round((f.yaw - F.yaw) / (Math.PI / 4)), open = turn % 2 === 0; w.hang(f, open ? bell() : shaft(), -f.w / 2, f.w / 2, up + 18.3, up + 32.8, 0); if (open) w.hang(f, dial(), -.85, .85, up + 25, up + 26.7, .05); w.put(f, [box(f.w + .5, .35, .7, 0, 32.9, .1, RIM), box(f.w + .2, .8, .22, 0, 33.4, -.1, '#d3bd95')], up); });
  w.cap(ring, up + 33, '#a8916a'); const I = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; I.push(rod([Math.sin(a) * 1.7, 33, Math.cos(a) * 1.7], [Math.sin(a) * 1.5, 35.6, Math.cos(a) * 1.5], .06, IRON, .05, 5), rod([Math.sin(a) * 1.5, 35.6, Math.cos(a) * 1.5], [0, 36.6, 0], .05, IRON, .04, 5), rod([Math.sin(a) * 1.5, 35.6, Math.cos(a) * 1.5], [Math.sin(a + Math.PI / 4) * 1.5, 35.6, Math.cos(a + Math.PI / 4) * 1.5], .05, IRON, .05, 5)); if (i % 2) I.push(drum(.42, .18, .6, Math.sin(a) * 1, 34.3, Math.cos(a) * 1, '#5d5a45', 10)); } I.push(rod([0, 36.6, 0], [0, 38, 0], .05, IRON, .03, 5), box(.8, .07, .07, 0, 37.5, 0, IRON)); w.put({ x: T.x, z: T.z, yaw: F.yaw }, I, up);
}
