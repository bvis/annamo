/* The downloaded tram becomes the light sections of Barcelona's: node tram.mjs scene.gltf OUTDIR
   A Citadis 302 is a cab, a door section and a middle one, then the same two turned round, with bellows between them, which src/transit/tram.js makes itself. What cannot be seen
   from outside goes, with Adelaide's badge and lettering. Every corner says what it is: 0 its own color, 1 glass, 2 paint, 3 lamp;
   src/transit/tram.js paints the livery, so its edges stay sharp however few triangles are left. Ahead is -z, the rails are y = 0, metres. */
import { NodeIO } from '@gltf-transform/core'; import { MeshoptSimplifier as S } from 'meshoptimizer'; import fs from 'fs';
const [, , file, out] = process.argv; await S.ready; S.useExperimentalFeatures = true;
const doc = await new NodeIO().read(file), srgb = c => c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055;
const PARTS = { cab: [2.4, 10.93, 5.9], door: [11.55, 17.23, 14.4], mid: [17.85, 22.05, 19.95] };   // from, to, the middle that turns
const LODS = { cab: [7000, 1700], door: [2600, 900], mid: [1900, 700] };
const DROP = /^(material_25|Color_007_0)$/, BLACK = /^(material_(28|30|32|37)|Color_(I16|I16_0|G11|D01|A01)|10_0)$/;   // seats and running gear; badge and lettering take the color of their panel
const PAINT = /^(material|material_7|material_24|material_27|Color_000|Color_000_0|default_face_material)$/, GLASS = /^material_(12|23)$/;
const T = Object.fromEntries(Object.keys(PARTS).map(k => [k, []])); let sign = [];
for (const n of doc.getRoot().listNodes()) {
  const me = n.getMesh(); if (!me) continue; const m = n.getWorldMatrix();
  for (const p of me.listPrimitives()) {
    if (p.getMode() !== 4) continue; const mt = p.getMaterial(), name = mt.getName(), pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), ix = p.getIndices().getArray(), a = [], V = [], N = [];
    for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, a); V.push([0, 1, 2].map(d => m[d] * a[0] + m[4 + d] * a[1] + m[8 + d] * a[2] + m[12 + d])); nor.getElement(i, a); const v = [0, 1, 2].map(d => m[d] * a[0] + m[4 + d] * a[1] + m[8 + d] * a[2]), l = Math.hypot(...v) || 1; N.push(v.map(x => x / l)); }
    if (/^(material_28|10_0)$/.test(name)) for (const v of V) if (v[0] < 5) sign.push(v);
    if (process.env.SHOW && V.some(v => v[0] < 11 && v[0] > 2)) { const lo = [0, 1, 2].map(d => Math.min(...V.map(v => v[d])).toFixed(2)), hi = [0, 1, 2].map(d => Math.max(...V.map(v => v[d])).toFixed(2)); console.log(name.padEnd(24), ix.length / 3, lo.join(), hi.join()); }
    if (DROP.test(name)) continue;
    let c = mt.getBaseColorFactor().slice(0, 3).map(srgb); if (BLACK.test(name) || Math.max(...c) < .5 && !GLASS.test(name)) c = [.13, .135, .14]; const lamp = name === 'Color_002' || name === 'material_31';
    for (let i = 0; i < ix.length; i += 3) {
      const t = [ix[i], ix[i + 1], ix[i + 2]], x = (V[t[0]][0] + V[t[1]][0] + V[t[2]][0]) / 3; if (Math.max(...t.map(k => V[k][1])) > 5.29 && Math.max(...t.map(k => V[k][0])) - Math.min(...t.map(k => V[k][0])) > 9) continue;
      const part = Object.keys(PARTS).find(k => x > PARTS[k][0] && x < PARTS[k][1]); if (!part) continue; const o = PARTS[part][2];
      const badge = part === 'cab' && t.every(k => V[k][0] < 2.95 && V[k][1] > .72 && V[k][1] < 1.1 && Math.abs(V[k][2] + 1.29) < .42);
      { const [A, B, C] = t.map(k => V[k]), u = B.map((v, d) => v - A[d]), v = C.map((w, d) => w - A[d]), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; // mirrored parts run the wrong way round
        if (t.reduce((s, k) => s + N[k].reduce((q, n, d) => q + n * g[d], 0), 0) < 0) t.reverse(); }
      T[part].push({ p: t.map(k => [-(V[k][2] + 1.29), V[k][1], V[k][0] - o]), n: t.map(k => [-N[k][2], N[k][1], N[k][0]]), badge, c: badge ? [.13, .135, .14] : c, f: badge ? 0 : GLASS.test(name) ? 1 : lamp ? 3 : PAINT.test(name) ? 2 : 0 });
    }
  }
}
{ const lo = [0, 1, 2].map(d => Math.min(...sign.map(v => v[d]))), hi = [0, 1, 2].map(d => Math.max(...sign.map(v => v[d]))); console.log('lettering', lo.map(v => v.toFixed(2)).join(), hi.map(v => v.toFixed(2)).join()); }
/** Which triangles are seen from outside, through an opaque skin: a depth picture from many sides. */
function seen(L) {
  const W = 700, front = new Uint32Array(L.length), back = new Uint32Array(L.length), dirs = []; for (let a = 0; a < 16; a++) for (const e of [-.12, .15, .55, 1.1]) dirs.push([Math.cos(a / 16 * 6.2832 + .1) * Math.cos(e), Math.sin(e), Math.sin(a / 16 * 6.2832 + .1) * Math.cos(e)]);
  for (const d of dirs) {
    const h = Math.hypot(d[0], d[2]), u = [d[2] / h, 0, -d[0] / h], v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const to = L.map(t => t.n.reduce((s, n) => s + dot(n, d), 0) > 0), Q = L.map(t => t.p.map(p => [dot(p, u), dot(p, v), dot(p, d)])); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const t of Q) for (const q of t) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const s = (W - 2) / Math.max(x1 - x0, y1 - y0), D = new Float32Array(W * W).fill(-1e9), I = new Int32Array(W * W).fill(-1);
    Q.forEach((t, k) => {
      const [A, B, C] = t.map(q => [(q[0] - x0) * s + 1, (q[1] - y0) * s + 1, q[2]]), ar = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(ar) < 1e-6) return;
      for (let y = Math.floor(Math.min(A[1], B[1], C[1])); y <= Math.ceil(Math.max(A[1], B[1], C[1])); y++) for (let x = Math.floor(Math.min(A[0], B[0], C[0])); x <= Math.ceil(Math.max(A[0], B[0], C[0])); x++) {
        const b = ((x - A[0]) * (C[1] - A[1]) - (y - A[1]) * (C[0] - A[0])) / ar, c = ((B[0] - A[0]) * (y - A[1]) - (B[1] - A[1]) * (x - A[0])) / ar; if (b < -.01 || c < -.01 || b + c > 1.01) continue;
        const z = A[2] + (B[2] - A[2]) * b + (C[2] - A[2]) * c, i = y * W + x; const o = I[i]; // of two sides of one face the outer counts, of two layers the one that says more
        if (z > D[i] + 2e-4 || z > D[i] - 2e-4 && (to[k] - to[o] || L[k].f - L[o].f) > 0) { D[i] = z; I[i] = k; }
      }
    }); for (const k of I) if (k >= 0) to[k] ? front[k]++ : back[k]++;
  } for (const [k, t] of L.entries()) if (back[k] > front[k]) { t.p.reverse(); t.n = t.n.reverse().map(n => n.map(v => -v)); } // some of the skin was modeled inside out
  return L.filter((_, k) => front[k] + back[k] > 1);
}
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'), res = { by: 'Adelaide Alstom Citadis 302 (original) by MiguelRamos, CC BY 4.0', parts: {} };
for (const [part, all] of Object.entries(T)) {
  let L = all; { // the ends are open, so they get a dark wall
    const [a, b, o] = PARTS[part], cap = z => { const q = [[-1.2, .15], [1.2, .15], [1.2, 3], [-1.2, 3]].map(([x, y]) => [x, y, z]); return [[q[0], q[1], q[2]], [q[0], q[2], q[3]]].map(p => ({ p, n: p.map(() => [0, 0, Math.sign(z)]), c: [.05, .05, .055], f: 0 })); };
    L = [...L, ...(part === 'cab' ? [] : cap(a - o + .12)), ...cap(b - o - .12)]; }
  L = seen(L); for (const t of L) if (t.badge) t.n = t.n.map(() => [0, .2, -.98]);   // its letters stand out of the panel: lit as one flat plate
  if (part === 'cab') { // and a plate behind them, for the gaps between the letters
    const z = Math.max(...L.filter(t => t.badge).flatMap(t => t.p.map(p => p[2]))) + .012, q = [[-.4, .74, z], [-.4, 1.06, z], [.4, 1.06, z], [.4, .74, z]], n = [0, .2, -.98];
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) L.push({ p: [q[a], q[b], q[c]], n: [n, n, n], c: [.13, .135, .14], f: 0 });
  }
  const key = new Map(), P = [], A = [], C = [], F = [], I = []; for (const t of L) for (let k = 0; k < 3; k++) { const id = [...t.p[k].map(v => Math.round(v * 1000)), ...t.n[k].map(v => Math.round(v * 12)), ...t.c.map(v => Math.round(v * 40)), t.f].join(); let i = key.get(id); if (i === undefined) { key.set(id, i = F.length); P.push(...t.p[k]); A.push(...t.n[k], t.f); C.push(...t.c); F.push(t.f); } I.push(i); }
  const lods = LODS[part].map((want, l) => {
    let ix = new Uint32Array(I); if (ix.length / 3 > want) [ix] = S.simplifyWithAttributes(ix, new Float32Array(P), 3, new Float32Array(A), 4, [.25, .25, .25, 1], null, want * 3, l ? .12 : .012, l ? ['Prune', 'Permissive'] : []);
    const at = new Map(), p = [], n = [], c = [], ii = []; for (const i of ix) { let j = at.get(i); if (j === undefined) { at.set(i, j = at.size); for (let d = 0; d < 3; d++) { p.push(Math.round(P[i * 3 + d] * 1000)); n.push(Math.round(A[i * 4 + d] * 127)); c.push(Math.round(C[i * 3 + d] * 255)); } c.push(F[i]); } ii.push(j); }
    return { n: ii.length / 3, p: b64(new Int16Array(p)), d: b64(new Int8Array(n)), c: b64(new Uint8Array(c)), i: b64(new Uint16Array(ii)) };
  });
  res.parts[part] = lods; console.log(part, all.length, '-> seen', L.length, '->', lods.map(l => l.n).join(' / '));
}
fs.writeFileSync(out + '/citadis.json', JSON.stringify(res)); console.log(Math.round(fs.statSync(out + '/citadis.json').size / 1024), 'kB');
