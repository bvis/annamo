import { Sheet, GLASS, THREE, flat, box, rod, tint, hash } from '../../../../src/landmarks/market.js';
import { drum, spire } from '../../../../src/landmarks/kit.js';
/* The markets of group b. Each is built in its own axes: `a` along the hall as surveyed, `b` across it, y over the pavement. */
const once = make => { let s; return () => s ??= make(); };

function frame(x, z, dx, dz) {
  const yaw = Math.atan2(-dz, dx), world = (a, y, b) => [x + a * dx - b * dz, y, z + a * dz + b * dx];
  /** A front standing at (a, b), turned by `turn` from facing +b. */
  const at = (a, b, turn = 0) => { const p = world(a, 0, b); return { x: p[0], z: p[2], yaw: yaw + turn }; };
  const oriented = (pts, hint) => { const P = pts.map(p => world(...p)), o = world(0, 0, 0), h = new THREE.Vector3(...world(...hint)).sub(new THREE.Vector3(...o)), u = new THREE.Vector3(...P[1]).sub(new THREE.Vector3(...P[0])), n = new THREE.Vector3();
    for (let i = 2; i < P.length && n.lengthSq() < 1e-6; i++) n.crossVectors(u, new THREE.Vector3(...P[i]).sub(new THREE.Vector3(...P[0])));
    const back = n.dot(h) < 0; if (back) n.negate(); return { P, back, n: n.normalize().toArray() }; };
  return {
    world, at, F: at(0, 0),
    /** A flat colored polygon of [a, y, b], seen from the side `hint` points to. */
    poly(w, pts, color, hint = [0, 1, 0]) { const { P, back, n } = oriented(pts, hint); if (back) P.reverse(); w.add(flat(P, n, color)); },
    /** The same under a sheet, with its place on the sheet for each point. */
    skin(w, sheet, pts, uv, hint = [0, 1, 0]) { const { P, back, n } = oriented(pts, hint), U = [...uv]; if (back) { P.reverse(); U.reverse(); } w.tri(sheet, P, U, n); },
  };
}
/** A repeating sheet along a front from u0 to u1. */
const strip = (w, F, sheet, u0, u1, y0, y1, out = 0) => w.hang(F, sheet, u0, u1, y0, y1, out, [0, 0, Math.max(1, Math.round((u1 - u0) / sheet.W)), 1]);
/** A cut-out of a facade sheet `W` wide (centred on the front) and `H` high: convex, [u, y] anticlockwise. */
function cutout(w, F, sheet, pts, W, H, out = 0) {
  const c = Math.cos(F.yaw), s = Math.sin(F.yaw), P = pts.map(([u, y]) => [F.x + u * c + out * s, y, F.z - u * s + out * c]);
  w.tri(sheet, P, pts.map(([u, y]) => [(u + W / 2) / W, y / H]), [s, 0, c]);
}
const coping = (w, F, pts, r, color, out = .1) => w.put(F, pts.slice(1).map((p, i) => rod([...pts[i], out], [...p, out], r, color, r, 4)));

/* ---------------- Galvany, 1927: a Greek cross of iron halls behind brick, an octagon-like crossing with its lantern, a walled yard. */
const BRICK = '#96503a', DARK = '#7c4030', STONE = '#b3a48a', ROOF = '#8f918f', GREEN = '#5d7f62';
const brickwork = (s, W, H) => s.stone(BRICK, .28, .09, 'rgba(70,28,12,.34)', 0, 0, W, H, .16);
const louvred = (s, x, y, w, h) => { s.fill(x - .28, y - .05, w + .56, h + .33, 'round', '#ad6449').fill(x - .12, y, w + .24, h + .12, 'round', DARK).fill(x, y, w, h, 'round', '#33443a'); for (let v = y + .1; v < y + h - w * .55; v += .2) s.r(x, v, w, .09, GREEN); s.r(x + w / 2 - .03, y, .06, h - w / 2, '#2c3a30'); s.fill(x + .06, y + h - w / 2 - .06, w - .12, w / 2, 'round', '#8a9a8c'); for (let i = 1; i < 4; i++) s.r(x + i * w / 4 - .02, y + h - w / 2 - .06, .04, w * .42, '#3a4a40'); s.r(x, y + h - w / 2 - .1, w, .08, '#3a4a40').r(x - .1, y - .2, w + .2, .16, '#7d9478'); };
const scroll = (s, x, y, r, d, c) => { const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16 * 9, q = r * (1 - k / 22); pts.push([x + Math.cos(t * d) * q, y + Math.sin(t * d) * q]); } s.line(pts, r * .36, c); };
const mosaic = (s, x, y, w, h, n) => { s.r(x, y, w, h, '#d5ded2'); for (let i = 0; i < n; i++) s.disc(x + .1 + hash(i, x * 7) * (w - .2), y + .1 + hash(i, y * 5 + 3) * (h - .2), .06 + hash(i, 9) * .07, ['#d9a62b', '#c4604e', '#6f9a58', '#e3bd45'][i % 4]); scroll(s, x + w * .34, y + h * .42, Math.min(w, h) * .27, 1, '#d29a24'); scroll(s, x + w * .66, y + h * .6, Math.min(w, h) * .27, -1, '#dcae38'); };
const gFront = half => { let s; return () => { if (s) return s; const W = half * 2, H = 19.2, m = half; s = new Sheet(W, H, 60); brickwork(s, W, H);
  s.stone(STONE, .9, .45, 'rgba(60,50,30,.35)', 0, 0, W, 2.7).r(0, 2.7, W, .25, '#c9bb9e').r(0, 5.5, W, .22, STONE);
  for (const d of [-1, 1]) { const x = m + d * 4.35; s.r(x - .65, 2.95, 1.3, 11.6, DARK).r(x - .42, 3.1, .84, 11.2, BRICK); for (let y = 4; y < 14; y += .72) s.r(x - .24, y, .48, .22, '#5e2a19'); s.r(x - .8, 14.3, 1.6, .25, DARK);
    for (let i = -1; i <= 1; i++) { const c = m + d * (4.35 + (half - 4.35) / 2) + i * (half - 4.35) * .27; louvred(s, c - (half - 4.35) * .1, 7.2, (half - 4.35) * .2, 3.9 + (i === -d ? .45 : i === d ? -.45 : 0)); }
    s.r(m + d * (4.35 + (half - 4.35) / 2) - (half - 4.35) * .36, 3.5, (half - 4.35) * .72, 1.7, 'rgba(60,20,8,.25)'); }
  for (let i = -1; i <= 1; i++) louvred(s, m + i * 2.05 - .72, 8.9, 1.44, 3.9);
  mosaic(s, m - 3.3, 6.3, 1.9, 2.2, 40); mosaic(s, m - 1.05, 6.6, 2.1, 1.9, 45); mosaic(s, m + 1.4, 6.3, 1.9, 2.2, 40);
  s.shape([[m - 3.1, 13.2], [m + 3.1, 13.2], [m + 3.1, 15], [m, 16.6], [m - 3.1, 15]], '#ad6449').shape([[m - 2.85, 13.35], [m + 2.85, 13.35], [m + 2.85, 14.9], [m, 16.3], [m - 2.85, 14.9]], '#c9d9d4');
  for (let i = 0; i < 70; i++) s.disc(m - 2.5 + hash(i, 31) * 5, 13.55 + hash(i, 32) * 1.4, .06 + hash(i, 33) * .08, ['#d9a62b', '#c4604e', '#6f9a58', '#e3bd45'][i % 4]); for (const d of [-1, 1]) { scroll(s, m + d * 1.6, 14.15, .62, d, '#d29a24'); scroll(s, m + d * 2.3, 13.8, .38, -d, '#dcae38'); }
  s.disc(m, 14.65, .82, '#d29a24').disc(m, 14.65, .64, '#f0ead8');
  for (const [i, j] of [[0, 0], [1, 1]]) { const x = m - .42 + i * .42, y = 14.23 + j * .42; s.r(x + .17, y + .02, .08, .38, '#b63a32').r(x + .02, y + .17, .38, .08, '#b63a32'); }
  for (const [x, y] of [[m, 14.23], [m - .42, 14.65]]) for (let i = 0; i < 3; i++) s.r(x + .06 + i * .13, y, .065, .42, i % 2 ? '#e2b32e' : '#b63a32');
  // The door: a stone arch on two columns, the name in gold.
  s.fill(m - 2.55, 0, 5.1, 6.05, 'round', '#ad6449').fill(m - 2.15, 0, 4.3, 5.65, 'round', '#c4b498').fill(m - 1.65, 0, 3.3, 5.15, 'round', '#1d1a17');
  for (let x = m - 1.5; x < m + 1.6; x += .25) s.r(x, 0, .05, 2.9, '#575b55'); s.r(m - 2.3, 3.25, 4.6, .3, '#c4b498').r(m - 2.15, 0, .42, 3.3, '#cdbfa3').r(m + 1.73, 0, .42, 3.3, '#cdbfa3');
  s.text('Mercat', m, 4.55, .72, '#f3d77a', '700 1px Georgia, serif', 2.6).text('Galvany', m, 3.95, .8, '#f3d77a', '700 1px Georgia, serif', 3);
  s.shape([[m - .32, 5.1], [m + .32, 5.1], [m + .45, 6], [m - .45, 6]], '#cdbfa3').disc(m - .85, 5.75, .28, '#7a6a52').disc(m + .85, 5.75, .28, '#7a6a52');
  for (const d of [-1, 1]) { s.line([[m + d * half, 11.25], [m + d * 6, 14.9]], .22, '#6f321e').line([[m + d * half, 10.75], [m + d * 6, 14.4]], .12, '#ad6449'); }
  s.line([[m - 6, 17.25], [m, 18.75], [m + 6, 17.25]], .28, '#6f321e').line([[m - 5.4, 16.6], [m, 17.95], [m + 5.4, 16.6]], .12, '#ad6449');
  return s.stains(10, .05); }; };
const gFrontA = gFront(12.5), gFrontB = gFront(10.4);
const gAisle = once(() => { const W = 4.8, H = 10, s = new Sheet(W, H, 56); brickwork(s, W, H); s.stone(STONE, .9, .45, 'rgba(60,50,30,.35)', 0, 0, W, 2.4).r(0, 2.4, W, .22, '#c9bb9e').r(0, 0, .4, H, DARK).r(W - .4, 0, .4, H, DARK); for (let i = 0; i < 3; i++) louvred(s, .78 + i * 1.18, 5.5, .88, 3); s.r(0, 9.45, W, .55, DARK); for (let x = .1; x < W; x += .36) s.r(x, 9.25, .18, .25, DARK); return s.r(.7, 3.1, W - 1.4, 1.7, 'rgba(60,20,8,.22)'); });
const gClere = once(() => { const s = new Sheet(4.4, 2.3, 50).r(0, 0, 4.4, 2.3, '#43584a'); for (let x = .08; x < 4.3; x += .42) s.r(x, .2, .34, 1.8, x % 1.3 < .5 ? '#7d9e86' : '#6c9078'); return s.r(0, 1.45, 4.4, .08, '#35463b').r(0, 0, 4.4, .2, '#6d6f6a').r(0, 2.1, 4.4, .2, '#6d6f6a').r(0, 0, .16, 2.3, '#565c55'); });
const gTiles = once(() => { const s = new Sheet(4, 4, 32).r(0, 0, 4, 4, ROOF); for (let x = 0; x < 4; x += .34) s.r(x, 0, .09, 4, 'rgba(30,32,32,.3)').r(x + .09, 0, .08, 4, 'rgba(255,255,255,.14)'); return s; });
const gCross = once(() => { const W = 12.4, H = 6.4, s = new Sheet(W, H, 50); brickwork(s, W, H); for (let i = -2; i <= 2; i++) louvred(s, W / 2 + i * 1.5 - .48, 1.1, .96, 3.6 - Math.abs(i) * .55); return s.r(0, 0, W, .5, DARK); });
const gWall = once(() => { const s = new Sheet(3, 3.2, 50).r(0, 0, 3, 3.2, '#8d7a62'); for (let i = 0; i < 130; i++) s.disc(hash(i, 3) * 3, hash(i, 4) * 2.7, .09 + hash(i, 5) * .14, ['#a5927a', '#7a6753', '#b09c80', '#6e5c49'][i % 4]); return s.r(0, 2.75, 3, .45, BRICK).r(0, 3.05, 3, .15, DARK); });
const clockFace = once(() => { const s = new Sheet(1.3, 1.3, 80).r(0, 0, 1.3, 1.3, '#9d4d2d').disc(.65, .65, .55, '#efe9d8').ring(.65, .65, .55, .07, '#3b3a34'); return s.line([[.65, .65], [.65, 1.03]], .06, '#222').line([[.65, .65], [.93, .65]], .08, '#222'); });

function galvany(w) {
  const H = frame(-1445.4, -1623.5, -.7193, .6947), A = 34.3, B = 28.1, ha = 12.5, hb = 10.4, n = 6;
  const sh = gAisle(), walls = [ // the aisle walls round the cross: from, to, and which way they face
    [[hb, ha], [A, ha], 0], [[-A, ha], [-hb, ha], 0], [[hb, -ha], [A, -ha], Math.PI], [[-A, -ha], [-hb, -ha], Math.PI],
    [[hb, ha], [hb, B], Math.PI / 2], [[hb, -B], [hb, -ha], Math.PI / 2], [[-hb, ha], [-hb, B], -Math.PI / 2], [[-hb, -B], [-hb, -ha], -Math.PI / 2]];
  for (const [p, q, turn] of walls) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), F = H.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, turn); strip(w, F, sh, -l / 2, l / 2, 0, 10); strip(w, F, gWall(), -l / 2, l / 2, -4, 0); w.put(F, [box(l + .3, .25, .7, 0, 10.05, .1, '#7c7e7c')]); }
  // the four arms, each with its two lean-to roofs, its raised glazing and its pitched roof
  const roof = gTiles(), slope = (pts, hint) => H.skin(w, roof, pts, pts.map(([a, , b]) => [a / 4, b / 4]), hint);
  for (const s of [-1, 1]) {
    slope([[s * A, 10.1, ha], [s * hb, 10.1, ha], [s * n, 11.8, n], [s * A, 11.8, n]]); slope([[s * A, 10.1, -ha], [s * hb, 10.1, -ha], [s * n, 11.8, -n], [s * A, 11.8, -n]]);
    slope([[hb, 10.1, s * ha], [hb, 10.1, s * B], [n, 11.8, s * B], [n, 11.8, s * n]]); slope([[-hb, 10.1, s * ha], [-hb, 10.1, s * B], [-n, 11.8, s * B], [-n, 11.8, s * n]]);
    for (const t of [-1, 1]) {
      strip(w, H.at(s * (A + n) / 2, t * n, t > 0 ? 0 : Math.PI), gClere(), -(A - n) / 2, (A - n) / 2, 11.8, 14.1);
      strip(w, H.at(t * n, s * (B + n) / 2, t * Math.PI / 2), gClere(), -(B - n) / 2, (B - n) / 2, 11.8, 14.1);
      slope([[s * n, 16.5, 0], [s * A, 16.5, 0], [s * A, 14.05, t * (n + .5)], [s * n, 14.05, t * (n + .5)]]);
      slope([[0, 16.5, s * n], [0, 16.5, s * B], [t * (n + .5), 14.05, s * B], [t * (n + .5), 14.05, s * n]]);
    }
  }
  // the four fronts
  for (const [a, b, turn, half, sheet] of [[A, 0, Math.PI / 2, ha, gFrontA], [-A, 0, -Math.PI / 2, ha, gFrontA], [0, B, 0, hb, gFrontB], [0, -B, Math.PI, hb, gFrontB]]) {
    const F = H.at(a, b, turn), S = sheet(), cut = pts => cutout(w, F, S, pts, half * 2, 19.2, .12);
    cut([[-half, 0], [half, 0], [half, 11.5], [6, 15.2], [-6, 15.2], [-half, 11.5]]); cut([[-6, 15.2], [6, 15.2], [6, 17.4], [0, 18.95], [-6, 17.4]]);
    coping(w, F, [[-half, 11.55], [-6, 15.2], [-6, 17.45], [0, 19], [6, 17.45], [6, 15.2], [half, 11.55]], .2, '#7a3a24', .15);
    strip(w, F, gWall(), -half, half, -4, 0, .1);
    w.put(F, [box(1, 11.5, .5, -half + .4, 5.75, .1, BRICK), box(1, 11.5, .5, half - .4, 5.75, .1, BRICK), box(.34, 3, .34, -1.95, 1.5, .35, '#cdbfa3'), box(.34, 3, .34, 1.95, 1.5, .35, '#cdbfa3')]);
  }
  // the crossing: four gables, and the lantern with its clocks
  const c = 6.2;
  for (const [a, b, turn] of [[c, 0, Math.PI / 2], [-c, 0, -Math.PI / 2], [0, c, 0], [0, -c, Math.PI]]) { const F = H.at(a, b, turn); cutout(w, F, gCross(), [[-c, 11.8], [c, 11.8], [c, 16], [0, 18.4], [-c, 16]].map(([u, y]) => [u, y]), c * 2, 18.4); coping(w, F, [[-c, 16], [0, 18.4], [c, 16]], .18, '#7a3a24'); }
  // cutout() reads the sheet from the pavement, so the windows stand in the upper part of it
  for (const sa of [-1, 1]) for (const sb of [-1, 1]) { slope([[sa * c, 16, sb * c], [sa * c, 18.4, 0], [0, 18.4, 0]]); slope([[sa * c, 16, sb * c], [0, 18.4, 0], [0, 18.4, sb * c]]); }
  w.put(H.F, [drum(2.5, 2.5, 1.4, 0, 17.8, 0, BRICK, 8, Math.PI / 8), drum(1.9, 1.9, 2.4, 0, 19.2, 0, '#557062', 8, Math.PI / 8), drum(2.45, 2.3, .3, 0, 21.6, 0, '#c9bb9e', 8, Math.PI / 8), spire(2.3, 1.9, 0, 21.9, 0, ROOF), rod([0, 23.6, 0], [0, 25.6, 0], .08, '#4a4d4a', .03, 5)]);
  for (let i = 0; i < 8; i++) w.put(H.F, [box(.22, 2.4, .22, Math.sin(i * Math.PI / 4) * 1.95, 20.4, Math.cos(i * Math.PI / 4) * 1.95, '#c9bb9e')]);
  for (let i = 0; i < 4; i++) w.hang(H.at(0, 0, i * Math.PI / 2), clockFace(), -.65, .65, 17.85, 19.15, 2.4);
  // the yard wall, stone with brick piers, as surveyed at the corners
  const fence = [[[-10.4, 27.9], [-40.5, 27.7], [-45.1, 23.1], [-45.1, 3.8]], [[10.4, 27.9], [40.5, 27.8], [45.1, 23], [45.1, 4.2]], [[31.3, -24.5], [39.3, -24.5]], [[44.2, -18.9], [44.2, -3.1]], [[-43.8, -7.6], [-43.8, -3.4]], [[-19, -26.3], [-16.7, -26.3]]];
  for (const line of fence) for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i], da = q[0] - p[0], db = q[1] - p[1], l = Math.hypot(da, db), turn = Math.atan2(-db, da), m = H.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, turn);
    for (const f of [0, Math.PI]) strip(w, { ...m, yaw: m.yaw + f }, gWall(), -l / 2, l / 2, 0, 3.2, .25); w.put(m, [box(l, .12, .62, 0, 3.22, 0, DARK), box(l, 4, .45, 0, -2, 0, '#8d7a62')]);
    const k = Math.max(1, Math.round(l / 7)); for (let j = 0; j <= k; j++) w.put(H.at(p[0] + da * j / k, p[1] + db * j / k, turn), [box(.85, 4, .85, 0, 2, 0, BRICK), box(1.05, .25, 1.05, 0, 4.1, 0, STONE)]); }
  w.put(H.at(14.4, -20.2), [box(6, 3.2, 6, 0, 1.6, 0, BRICK), box(6.4, .3, 6.4, 0, 3.35, 0, ROOF)]); // the little house in the yard
}

/* ---------------- Ninot, 1933 (rebuilt 2015): a tall nave with a great glazed arch at each end, three low gabled halls on either side. */
const nBrick = (s, W, H) => s.stone('#9b4b33', .28, .09, 'rgba(60,24,12,.34)', 0, 0, W, H, .15);
const nPanes = (s, x, y, w, h, top = 'flat') => { s.fill(x - .14, y - .1, w + .28, h + .24, top, '#cfc4ad').fill(x, y, w, h, top, '#44525c'); s.g.save(); s.path(x, y, w, h, top); s.g.clip(); s.r(x, y, w, h, GLASS); for (let u = x; u <= x + w; u += .55) s.r(u - .03, y, .06, h, '#b9bdb4'); for (let v = y; v < y + h; v += .65) s.r(x, v, w, .05, '#b9bdb4'); s.g.restore(); };
const nFront = once(() => { const W = 22, H = 20.4, m = 11, s = new Sheet(W, H, 60); nBrick(s, W, H);
  // the arch and its three lights
  s.fill(m - 8.2, 6, 16.4, 11.3, 'round', '#cdbd9d').fill(m - 7.6, 6, 15.2, 10.7, 'round', '#a9573a').fill(m - 7.05, 6, 14.1, 10.15, 'round', '#cdbd9d');
  s.g.save(); s.path(m - 6.8, 6, 13.6, 9.9, 'round'); s.g.clip(); nBrick(s, W, H);
  nPanes(s, m - 6.6, 6.4, 3.3, 9.4); nPanes(s, m - 2.6, 6.4, 5.2, 9.4); nPanes(s, m + 3.3, 6.4, 3.3, 9.4); s.g.restore();
  // the grey stone base with the door
  s.stone('#78746d', 1.3, .65, 'rgba(30,28,24,.4)', 0, 0, W, 5.7).r(0, 5.5, W, .3, '#9b968b').r(0, 1.1, W, .14, '#6f6c66');
  for (const x of [m - 4.1, m + 3.3]) s.r(x, 0, .8, 5.5, '#8b867d');
  s.r(m - 3, 0, 6, 4.9, '#514e48').r(m - 2.7, 0, 5.4, 4.6, GLASS); for (let i = 1; i < 4; i++) s.r(m - 2.7 + i * 1.35 - .04, 0, .08, 4.6, '#c3c6c0'); s.r(m - 2.7, 3.1, 5.4, .3, '#c3c6c0');
  s.r(m - 6.2, 6.0, 12.4, .12, '#6f6c66').text('MERCAT DEL NINOT', m, 6.65, 1.15, '#f4f2ea', '700 1px "Arial Narrow", Arial, sans-serif', 12);
  // giant fluted pilasters
  for (const x of [0, W - 2]) { s.r(x, 5.7, 2, 10.9, '#b7ab93'); for (let u = x + .3; u < x + 1.8; u += .36) s.r(u, 6.6, .12, 9.2, 'rgba(70,55,35,.4)'); s.r(x, 5.7, 2, .7, '#a59a85').r(x, 16.2, 2, .45, '#d8ccb2'); }
  s.line([[0, 16.75], [m, 19.9], [W, 16.75]], .55, '#d2c3a2').line([[1.8, 16.4], [m, 18.9], [W - 1.8, 16.4]], .22, '#d2c3a2');
  return s.stains(10, .05); });
const nFlank = once(() => { const W = 7.9, H = 11, s = new Sheet(W, H, 60); nBrick(s, W, H); s.stone('#78746d', 1.3, .65, 'rgba(30,28,24,.4)', 0, 0, W, 4.2).r(0, 4.1, W, .3, '#9b968b'); for (let i = 0; i < 3; i++) nPanes(s, 1 + i * 2.25, 5.1, 1.45, 4.3); return s.r(0, 10.1, W, .25, '#cdbd9d').r(0, 10.55, W, .45, '#a59a85'); });
const nSide = once(() => { const W = 6.2, H = 7, s = new Sheet(W, H, 50); nBrick(s, W, H); s.stone('#78746d', 1.3, .65, 'rgba(30,28,24,.4)', 0, 0, W, 1.3); nPanes(s, 1, 2.1, 4.2, 3.4); s.r(0, 0, .55, H, '#b7ab93'); return s.r(0, 6.5, W, .5, '#cdbd9d'); });
const nGable = once(() => { const W = 12.7, H = 10, s = new Sheet(W, H, 50).r(0, 0, W, H, '#77746a'); for (let x = .3; x < W; x += .42) s.r(x, 0, .12, H, '#565349'); s.r(0, 0, W, 4.1, '#514e48'); for (let x = .6; x < W - .5; x += 2.34) s.r(x, 0, 2.1, 3.6, GLASS).r(x + 1.02, 0, .06, 3.6, '#c3c6c0'); s.r(0, 4.1, W, .5, '#cdbd9d').r(0, 6.8, W, .12, '#aeb0a8').r(0, 0, .5, 7, '#b7ab93').r(W - .5, 0, .5, 7, '#b7ab93'); return s.line([[0, 7], [W / 2, 9.75], [W, 7]], .35, '#cdbd9d'); });
const nClere = once(() => { const s = new Sheet(3.7, 3, 45).r(0, 0, 3.7, 3, '#7c3d2c'); nPanes(s, .3, .45, 3.1, 2.1); return s; });
const zinc = once(() => { const s = new Sheet(4, 4, 32).r(0, 0, 4, 4, '#8b8f90'); for (let x = 0; x < 4; x += .5) s.r(x, 0, .07, 4, 'rgba(20,25,28,.35)').r(x + .07, 0, .07, 4, 'rgba(255,255,255,.16)'); return s; });

function ninot(w) {
  const H = frame(-567.2, -665.3, .7101, -.7041), front = 27.8, back = -28.6, C = 18.9, set = 18.5, G = 12.7;
  const roof = zinc(), slope = pts => H.skin(w, roof, pts, pts.map(([a, , b]) => [a / 4, b / 4]));
  for (const [b, turn] of [[front, 0], [back, Math.PI]]) {
    const F = H.at(0, b, turn), S = nFront();
    cutout(w, F, S, [[-11, 0], [11, 0], [11, 16.8], [0, 20], [-11, 16.8]], 22, 20.4, .15);
    coping(w, F, [[-11.2, 16.9], [0, 20.15], [11.2, 16.9]], .24, '#d2c3a2', .2);
    for (const s of [-1, 1]) { strip(w, H.at(s * (11 + C) / 2, b, turn), nFlank(), -(C - 11) / 2, (C - 11) / 2, 0, 11);
      w.put(F, [box(2.1, 17, .6, s * 10, 8.5, .15, '#b0a48c'), box(2.5, .5, .9, s * 10, 17.2, .15, '#d2c3a2'), box(2.5, 5.6, .9, s * 10, 2.8, .15, '#78746d')]); }
    w.put(F, [box(8, .25, 1.6, 0, 5, .9, '#5b5e5c')]);
  }
  const mid = (front + back) / 2, len = front - back;
  for (const s of [-1, 1]) {
    // the flanks of the nave above the low halls, the aisle roof, the raised glazing and the pitched roof
    strip(w, H.at(s * C, mid, s * Math.PI / 2), nClere(), -len / 2, len / 2, 8, 11);
    strip(w, H.at(s * C, (set + front) / 2, s * Math.PI / 2), nFlank(), -(front - set) / 2, (front - set) / 2, 0, 11);
    slope([[s * C, 11, back], [s * C, 11, front], [s * 11, 12.6, front], [s * 11, 12.6, back]]);
    strip(w, H.at(s * 11, mid, s * Math.PI / 2), nClere(), -len / 2, len / 2, 12.4, 15.4);
    slope([[0, 18.6, back], [0, 18.6, front], [s * 11.6, 15.3, front], [s * 11.6, 15.3, back]]);
    w.put(H.F, [box(2.6, 1.1, len * .72, 0, 18.7, mid, '#5d6b6e'), box(3.2, .2, len * .72 + .5, 0, 19.35, mid, '#8b8f90')]);
    // the three gabled halls
    for (let i = 0; i < 3; i++) {
      const a0 = s * (C + i * G), a1 = s * (C + (i + 1) * G), am = (a0 + a1) / 2;
      slope([[a0, 7, back], [a0, 7, set], [am, 9.8, set], [am, 9.8, back]]); slope([[am, 9.8, back], [am, 9.8, set], [a1, 7, set], [a1, 7, back]]);
      for (const [b, turn] of [[back, Math.PI], [set, 0]]) { const F = H.at(am, b, turn); cutout(w, F, nGable(), [[-G / 2, 0], [G / 2, 0], [G / 2, 7], [0, 9.8], [-G / 2, 7]], G, 10); w.put(F, [box(.6, 7, .5, -G / 2, 3.5, 0, '#b7ab93'), box(.6, 7, .5, G / 2, 3.5, 0, '#b7ab93')]); coping(w, F, [[-G / 2, 7], [0, 9.8], [G / 2, 7]], .14, '#cdbd9d'); }
    }
    strip(w, H.at(s * 57, (back + set) / 2, s * Math.PI / 2), nSide(), -(set - back) / 2, (set - back) / 2, 0, 7);
    w.put(H.at(s * 57, (back + set) / 2, s * Math.PI / 2), [box(set - back + .3, .25, .5, 0, 7.05, 0, '#cdbd9d')]);
  }
  for (const [a, b, l, turn] of [[0, front, C * 2, 0], [0, back, C * 2 + G * 6, Math.PI], [(C + 57) / 2, set, 57 - C, 0], [-(C + 57) / 2, set, 57 - C, 0]]) w.put(H.at(a, b, turn), [box(l, 4, .3, 0, -2, -.2, '#78746d')]);
}

/* ---------------- Horta, 1951: cream render, shops along the street, eaves of tile on brackets, a set back upper floor. */
const CREAM = '#ddd5c0', TILE = '#a0583c';
const hFront = once(() => { const W = 8.4, H = 9.2, s = new Sheet(W, H, 60).stone(CREAM, 1.2, .6, 'rgba(90,75,50,.16)', 0, 0, W, 9.2, .04);
  for (let i = 0; i < 2; i++) { const x = .5 + i * 4.2; s.r(x - .15, 0, 3.5, 3.1, '#8b7d68').r(x, 0, 3.2, 2.95, '#6e2f2b'); for (let y = .2; y < 2.9; y += .17) s.r(x, y, 3.2, .05, '#521f1d'); s.r(x, 2.2, 3.2, .75, i ? '#d9d4c6' : '#efece2').text(i ? 'CARNS · PEIX' : 'FRUITA', x + 1.6, 2.57, .42, '#273a6b', '700 1px Arial', 2.9);
    s.r(x - .1, 5.6, 3.4, 1.85, '#bfb6a0').r(x + .05, 5.75, 3.1, 1.6, GLASS); for (let u = x + .2; u < x + 3.1; u += .22) s.r(u, 5.75, .05, 1.6, '#3b2c28'); s.r(x, 6.5, 3.2, .06, '#3b2c28'); }
  s.r(0, 0, W, .8, '#8e4c42').r(0, 3.5, W, .55, '#5e3b30'); for (let x = .15; x < W; x += .3) s.r(x, 3.25, .06, .3, '#e8e6df'); return s.r(0, 8.6, W, .25, 'rgba(60,40,20,.3)'); });
const hDoor = once(() => { const W = 8, H = 9.6, s = new Sheet(W, H, 60).r(0, 0, W, H, CREAM).r(1.3, 0, 5.4, 6.8, '#c9bfa6').r(1.8, 0, 4.4, 6.4, '#211d19');
  s.r(2.2, 4.3, 3.6, 1.9, '#3f7d44').text('Mercat d\u2019Horta', 4, 4.95, .5, '#f4f2ea', 'italic 700 1px Georgia, serif', 3.3).text('MERCAT', 4, 5.65, .4, '#f4f2ea', '700 1px Arial', 3); for (const x of [1.85, 5.65]) s.r(x, 2.6, .5, 3.8, '#c9572e'); for (let x = 2; x <= 6; x += .8) s.r(x, 0, .08, 3.4, '#8d918c'); s.r(1.8, 3.3, 4.4, .25, '#8d918c');
  s.shape([[3.55, 7.9], [3.55, 8.5], [4.45, 8.5], [4.45, 7.9], [4, 7.35]], '#d9c9a6').r(3.75, 7.8, .2, .6, '#b9463a').r(4.1, 7.8, .2, .6, '#b9463a'); return s.r(0, 0, 1.3, .9, '#8e4c42').r(6.7, 0, 1.3, .9, '#8e4c42'); });
const hUpper = once(() => { const s = new Sheet(5.6, 3, 50).r(0, 0, 5.6, 3, CREAM).r(1.1, .7, 3.4, 1.5, '#b9b09a').r(1.25, .8, 3.1, 1.3, '#9fb0bf'); for (let x = 1.4; x < 4.3; x += .28) s.r(x, .8, .08, 1.3, '#dfe3e2'); return s.r(1.25, 1.45, 3.1, .07, '#6b7580'); });
const hSide = once(() => { const s = new Sheet(5, 9.2, 40).r(0, 0, 5, 9.2, CREAM).r(0, 0, 5, .8, '#8e4c42'); for (const y of [1.5, 5.6]) s.r(1.2, y, 2.6, 1.8, '#bfb6a0').r(1.35, y + .15, 2.3, 1.5, GLASS).r(2.47, y + .15, .07, 1.5, '#3b2c28'); return s; });

function eaves(w, F, l, y, out = .9) { w.put(F, [box(l + out, .16, out + .2, 0, y, out / 2, '#c9bda2'), box(l + out + .2, .14, out + .35, 0, y + .16, out / 2 + .05, TILE)]); for (let u = -l / 2 + .5; u < l / 2; u += 1.4) w.put(F, [box(.22, .34, out * .75, u, y - .24, out * .38, '#8a6d55')]); }
function horta(w, units) {
  const H = frame(-320.4, -5272.6, .4069, .9135), ring = units.reduce((a, u) => u.area > a.area ? u : a).ring, sheet = hSide();
  const c = Math.cos(H.F.yaw), s = Math.sin(H.F.yaw), local = p => [(p[0] - H.F.x) * c - (p[1] - H.F.z) * s, (p[0] - H.F.x) * s + (p[1] - H.F.z) * c], L = ring.map(local);
  const area = L.reduce((t, p, i) => { const q = L[(i + 1) % L.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0);
  for (let i = 0; i < L.length; i++) { let p = L[i], q = L[(i + 1) % L.length]; if (area > 0) [p, q] = [q, p]; const da = q[0] - p[0], db = q[1] - p[1], l = Math.hypot(da, db), turn = Math.atan2(-db, da), F = H.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, turn);
    w.put(F, [box(l, 4, .2, 0, -2, -.12, '#8e4c42')]);
    if (p[1] > 12 && q[1] > 12) { const side = (l - 8) / 2; for (const d of [-1, 1]) strip(w, H.at(d * (4 + side / 2), 13.7), hFront(), -side / 2, side / 2, 0, 9.2); w.hang(H.at(0, 13.7), hDoor(), -4, 4, 0, 9.6, .12); w.put(H.at(0, 13.7), [box(8.3, .25, .5, 0, 9.7, .1, '#c9bda2')]); }
    else strip(w, F, sheet, -l / 2, l / 2, 0, 9.2);
    eaves(w, F, l, 9.2, p[1] > 12 && q[1] > 12 ? .9 : .5); }
  w.cap(ring, 9.25, '#a9705a');
  // the upper floor, hipped in tile
  const a0 = -24, a1 = 22, b0 = -4, b1 = 11, up = hUpper();
  for (const [a, b, l, turn] of [[(a0 + a1) / 2, b1, a1 - a0, 0], [(a0 + a1) / 2, b0, a1 - a0, Math.PI], [a1, (b0 + b1) / 2, b1 - b0, Math.PI / 2], [a0, (b0 + b1) / 2, b1 - b0, -Math.PI / 2]]) { const F = H.at(a, b, turn); strip(w, F, up, -l / 2, l / 2, 9.2, 12.2); eaves(w, F, l, 12.25, .8); }
  for (const a of [a0 + .5, a1 - .5]) w.put(H.at(a, b1), [box(1.2, 3, .3, 0, 10.7, .05, '#a35545')]);
  const m = (b0 + b1) / 2, r0 = a0 + 7, r1 = a1 - 7, y = 12.4, t = 14.4, o = .8;
  H.poly(w, [[a0 - o, y, b1 + o], [a1 + o, y, b1 + o], [r1, t, m], [r0, t, m]], TILE); H.poly(w, [[a0 - o, y, b0 - o], [a1 + o, y, b0 - o], [r1, t, m], [r0, t, m]], TILE);
  H.poly(w, [[a0 - o, y, b0 - o], [a0 - o, y, b1 + o], [r0, t, m]], '#8f4a33'); H.poly(w, [[a1 + o, y, b0 - o], [a1 + o, y, b1 + o], [r1, t, m]], '#8f4a33');
}

/* ---------------- Sant Gervasi (remade 1968, renewed 2000s): grey and glass on a podium, under big tilted slabs that fly out past the walls. */
const sgWall = once(() => { const s = new Sheet(5.2, 4.8, 60).r(0, 0, 5.2, 4.8, '#a9acae').r(0, 0, 5.2, 1, '#77787a').r(.2, 1, 4.8, 2.9, GLASS);
  for (let i = 0; i < 46; i++) s.r(.4 + hash(i, 1) * 4.2, 1.2 + Math.floor(hash(i, 2) * 4) * .5, .22, .3, ['#d9a24a', '#b9533c', '#e6d3a1', '#7c9a58'][i % 4]); for (let x = .2; x <= 5; x += 1.6) s.r(x, 1, .08, 2.9, '#d2d4d2'); return s.r(0, 3.9, 5.2, .12, '#80858a'); });
const sgName = once(() => new Sheet(9, 1.1, 90).r(0, 0, 9, 1.1, '#d6d7d5').text('Mercat de Sant Gervasi', 4.5, .55, .68, '#26282a', '700 1px Arial, sans-serif', 8.4));
const sgDoor = once(() => { const s = new Sheet(6, 3.1, 60).r(0, 0, 6, 3.1, '#d2d4d2').r(.15, 0, 5.7, 2.95, '#6b4a2a').r(.3, 0, 5.4, 2.8, '#c98f4c'); for (let i = 0; i < 70; i++) s.r(.4 + hash(i, 3) * 5, .2 + hash(i, 4) * 2.1, .2, .28, ['#e8c27a', '#a8432f', '#f1e3bd', '#5f7f46'][i % 4]); for (let x = 1.6; x < 5.6; x += 1.4) s.r(x, 0, .08, 2.8, '#44484a'); return s; });
const sgVent = once(() => { const s = new Sheet(4.5, 1.6, 45).r(0, 0, 4.5, 1.6, '#c6c8c6'); for (let x = .15; x < 2; x += .2) s.r(x, .15, .08, 1.3, '#63676a'); s.line([[2.3, .3], [2.7, 1.3], [3, .4], [3.6, 1.2], [4.2, .5]], .22, '#b9463a'); return s.line([[2.4, .9], [3.3, .8], [4.3, 1.1]], .14, '#4f8a58'); });

function santGervasi(w) {
  const H = frame(-1884.6, -2606.5, -.5649, .8251), a0 = -21.4, a1 = 28, h = 10.4, sh = sgWall();
  for (const [a, b, l, turn] of [[(a0 + a1) / 2, h, a1 - a0, 0], [(a0 + a1) / 2, -h, a1 - a0, Math.PI], [a1, 0, h * 2, Math.PI / 2], [a0, 0, h * 2, -Math.PI / 2]]) { const F = H.at(a, b, turn); strip(w, F, sh, -l / 2, l / 2, 0, 4.8); w.put(F, [box(l, 4, .2, 0, -2, -.12, '#77787a'), box(l + .1, .45, .3, 0, 5, 0, '#b9bcbc')]); }
  // the slabs: four along the hall, each rising toward one side and toward the end
  const n = 4, P = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const s0 = a0 + i * P, s1 = s0 + P + .9, y = (a, b) => 6.2 + (b + h + 2) * .1 + (s1 - a) * .2, q = [[s0, -h - 2], [s1, -h - 2], [s1, h + 2], [s0, h + 2]];
    H.poly(w, q.map(([a, b]) => [a, y(a, b) + .35, b]), '#8e908d'); H.poly(w, q.map(([a, b]) => [a, y(a, b), b]), '#c4c2bc', [0, -1, 0]);
    q.forEach((p, j) => { const r = q[(j + 1) % 4]; H.poly(w, [[p[0], y(...p), p[1]], [r[0], y(...r), r[1]], [r[0], y(...r) + .35, r[1]], [p[0], y(...p) + .35, p[1]]], '#c4c3bd', [(p[0] + r[0]) / 2 - (s0 + s1) / 2, 0, (p[1] + r[1]) / 2]); });
    for (const b of [-h, h]) { H.poly(w, [[s0, 5.2, b], [s0 + P, 5.2, b], [s0 + P, y(s0 + P, b), b], [s0, y(s0, b), b]], '#c9cbc9', [0, 0, b]); w.hang(H.at(s0 + P / 2, b, b > 0 ? 0 : Math.PI), sgVent(), -2.25, 2.25, 5.25, 6.6, .06); }
  }
  for (const a of [a0, a1]) { const i = a === a0 ? 0 : n - 1, s0 = a0 + i * P, s1 = s0 + P + .9, y = b => 6.2 + (b + h + 2) * .1 + (s1 - a) * .2; H.poly(w, [[a, 5.2, -h], [a, 5.2, h], [a, y(h), h], [a, y(-h), -h]], '#c9cbc9', [a, 0, 0]); for (const u of [-5, 0, 5]) w.hang(H.at(a, u, a > 0 ? Math.PI / 2 : -Math.PI / 2), sgVent(), -2.25, 2.25, 5.7, 7.3, .08); }
  // entrances: the name, the doors and a flight of steps, on the long side and at the end on the square
  for (const [a, b, turn] of [[0, h, 0], [a0, 0, -Math.PI / 2]]) { const F = H.at(a, b, turn); w.hang(F, sgDoor(), -3, 3, 1, 4.1, .15); w.hang(F, sgName(), -4.5, 4.5, 4.25, 5.35, .25);
    w.put(F, [0, 1, 2, 3].map(k => box(7.5, 1 - k * .25, .4, 0, (1 - k * .25) / 2, .3 + k * .4, '#8c8d8e')));
    w.put(F, [-3.7, -1.2, 1.2, 3.7].flatMap(u => [rod([u, 2, .2], [u, 1.1, 1.8], .04, '#c9cdd0', .04, 4), rod([u, 0, 1.8], [u, 1.1, 1.8], .04, '#c9cdd0', .04, 4)])); }
}

/* ---------------- Guineueta (1960s, renewed 2010s): low, a red lattice over glass, its name in red letters on the roof edge. */
const guWall = once(() => { const W = 6, H = 6.4, s = new Sheet(W, H, 60).r(0, 0, W, H, '#8b8d8c').r(0, 0, W, .4, '#66686a').r(.1, .4, W - .2, 2.9, GLASS); for (let x = .1; x < W; x += 1.45) s.r(x, .4, .09, 2.9, '#a9adaa');
  s.r(0, 3.4, W, 2.45, '#5a2b22'); for (let j = 0; j < 11; j++) for (let i = 0; i < 28; i++) s.disc(i * .22 + (j % 2) * .11, 3.52 + j * .22, .065 + hash(i, j) * .03, hash(j, i) > .8 ? '#e0a45c' : hash(j, i) > .4 ? '#b4513a' : '#96402e');
  return s.r(0, 5.85, W, .55, '#e4e4df').r(0, 3.3, W, .14, '#d5d6d2'); });
const guLetters = once(() => { const W = 40, H = 2, s = new Sheet(W, H, 50); const t = 'MERCAT DE LA GUINEUETA'; [...t].forEach((ch, i) => s.text(ch, (i + .5) * W / t.length, 1, 1.75, '#e0261b', '700 1px Arial, sans-serif', W / t.length * .86)); s.mat({ alphaTest: .5 }); return s; });
const guDoor = once(() => { const s = new Sheet(8, 3.3, 50).r(0, 0, 8, 3.3, '#55585a').r(.2, 0, 7.6, 3.1, '#3a4248'); for (let x = 1.2; x < 7.8; x += 1.1) s.r(x, 0, .07, 3.1, '#b9bdba'); return s.r(.2, 2.3, 7.6, .08, '#b9bdba').r(2.6, 2.45, 2.8, .5, '#c8342a').text('MERCAT', 4, 2.7, .38, '#fff', '700 1px Arial', 2.6); });
const guTop = once(() => { const s = new Sheet(5, 2, 40).r(0, 0, 5, 2, '#b9bbb8'); for (let x = 0; x < 5; x += .5) s.r(x, 0, .07, 2, '#8f928f'); return s.r(.6, .6, 3.8, .8, '#52646c').r(0, 1.8, 5, .2, '#e4e4df'); });

function guineueta(w) {
  const H = frame(764.4, -6254.9, .1268, -.9919), a = 38.2, b = 21.6, sh = guWall(), top = guTop();
  const box4 = (a0, a1, b0, b1, sheet, y0, y1, color) => { for (const [x, z, l, turn] of [[(a0 + a1) / 2, b1, a1 - a0, 0], [(a0 + a1) / 2, b0, a1 - a0, Math.PI], [a1, (b0 + b1) / 2, b1 - b0, Math.PI / 2], [a0, (b0 + b1) / 2, b1 - b0, -Math.PI / 2]]) strip(w, H.at(x, z, turn), sheet, -l / 2, l / 2, y0, y1); H.poly(w, [[a0, y1, b0], [a1, y1, b0], [a1, y1, b1], [a0, y1, b1]], color); };
  box4(-a, a, -b, b, sh, 0, 6.4, '#a7aaa6'); box4(-35.8, 20, -12, 21, top, 6.4, 8.4, '#c3c5c1');
  w.put(H.F, [box(a * 2, 4, b * 2, 0, -2.02, 0, '#66686a')]);
  const F = H.at(a, 0, Math.PI / 2); w.hang(F, guLetters(), -20.5, 20.5, 6.4, 8.45, -.3); w.hang(F, guDoor(), -6, 2, 0, 3.3, .12);
  w.put(F, [box(9, .18, 1.8, -2, 3.42, .9, '#d5d6d2'), box(4.5, 3.6, .8, 9, 1.8, .5, '#5d6b6e')]);
  for (const [x, z, turn] of [[0, b, 0], [0, -b, Math.PI]]) w.hang(H.at(x, z, turn), guDoor(), -4, 4, 0, 3.3, .12);
}

/* ---------------- Tres Torres (1958): a red brick block, grey stone frames of upright slats, shutters below, the name in white. */
const ttBay = once(() => { const W = 4.8, H = 10.6, s = new Sheet(W, H, 70); s.stone('#99503c', .28, .085, 'rgba(70,28,16,.35)', 0, 0, W, H, .13);
  s.r(.45, 0, 3.9, 4, '#a9a49a').r(.65, 0, 3.5, 3.75, '#7f8c96'); for (let y = .15; y < 3.7; y += .16) s.r(.65, y, 3.5, .05, '#64707a');
  s.r(.25, 4.25, 4.3, .3, '#c9c4b8').r(.25, 4.1, 4.3, .16, 'rgba(30,15,8,.4)');
  s.r(.5, 4.75, 3.8, 4.3, '#c5bfb1'); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) s.r(.78 + i * .9, 5 + j * 1.35, .5, 1.05, '#3a3c3e').r(.98 + i * .9, 5 + j * 1.35, .08, 1.05, '#9c978b');
  return s.r(0, 0, W, .9, 'rgba(110,108,100,.75)').r(.65, 0, 3.5, .9, '#7f8c96').r(0, H - .2, W, .2, '#8a3f2c'); });
const ttName = once(() => { const s = new Sheet(10, 1.1, 80); s.text('Mercat de Les Tres Torres', 5, .55, .8, '#f6f4ee', '600 1px Arial, sans-serif', 9.8); s.mat({ alphaTest: .4 }); return s; });
function tresTorres(w) {
  const H = frame(-2490.5, -1997.1, .6005, .7996), ring = [[14, -13.3], [15.5, 5.6], [-15.6, 5.6], [-13.4, -13.5]], sh = ttBay(), BR = '#99503c';
  ring.forEach((p, i) => { const q = ring[(i + 1) % 4], [r, t] = [q, p], da = t[0] - r[0], db = t[1] - r[1], l = Math.hypot(da, db), turn = Math.atan2(-db, da), F = H.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, turn + (i < 0 ? Math.PI : 0));
    const out = Math.sin(turn) * (p[0] + q[0]) + Math.cos(turn) * (p[1] + q[1] + 8) < 0; if (out) F.yaw += Math.PI;
    strip(w, F, sh, -l / 2, l / 2, 0, 10.6); w.put(F, [box(l, 4, .2, 0, -2, -.12, '#8d8a82'), box(l + .2, .2, .35, 0, 10.65, 0, '#8a3f2c')]); });
  w.cap(ring.map(p => { const q = H.world(p[0], 0, p[1]); return [q[0], q[2]]; }), 10.5, '#b7b3aa');
  // the raised parapets that carry the name
  for (const [a, b, turn] of [[-5, -13.4, Math.PI], [5.5, -13.3, Math.PI]]) { const F = H.at(a, b, turn); w.put(F, [box(10.6, 1.7, .4, 0, 11.45, -.15, BR), box(10.8, .18, .55, 0, 12.35, -.15, '#8a3f2c')]); }
  w.hang(H.at(5.5, -13.4, Math.PI), ttName(), -5, 5, 10.8, 11.9, .1); w.hang(H.at(14.75, -3.85, Math.PI / 2 + .079), ttName(), -5, 5, 9.2, 10.3, .08);
}

export const MARKETS_B = {
  5257379: { build: w => ninot(w) },
  3215674: { build: w => galvany(w) },
  4965333: { build: (w, u) => horta(w, u) },
  4065933: { build: w => santGervasi(w) },
  8502335: { build: w => guineueta(w) },
  8377380: { build: w => tresTorres(w) },
};
