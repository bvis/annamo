/* A downloaded vehicle (.glb) becomes light meshes for the game: node convert.mjs NAME FILE.glb OUTDIR
   What cannot be seen from outside goes, colors and materials move from pictures into the corners of the triangles,
   and the rest is thinned out to a few levels of detail. Ahead is -z, the ground is y = 0, lengths are metres. */
import { CylinderGeometry } from 'three'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import draco3d from 'draco3dgltf'; import { MeshoptSimplifier as S } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs'; import { RULES } from './rules.mjs';
const [, , name, file, out] = process.argv, rule = RULES[name]; await S.ready; S.useExperimentalFeatures = true;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const input = await io.readAsJSON(file);
// Resolve extension-only WebP references before the material reader runs.
for (const t of input.json.textures ?? []) {
  const webp = t.extensions?.EXT_texture_webp;
  if (webp) { t.source = webp.source; delete t.extensions.EXT_texture_webp; }
}
// Some exported materials refer to empty texture slots. Keep their base factors.
for (const m of input.json.materials ?? []) {
  for (const layer of [m,m.pbrMetallicRoughness,...Object.values(m.extensions ?? {})]) {
    for (const [k,v] of Object.entries(layer ?? {})) {
      if (k.endsWith("Texture") && input.json.textures?.[v.index]?.source == null) delete layer[k];
    }
  }
}
// Some name samplers that the file does not hold.
input.json.samplers = (input.json.samplers ?? []).map(s => s ?? {}); for (const t of input.json.textures ?? []) if (!input.json.samplers[t.sampler]) delete t.sampler;
const doc = await io.readJSON(input);
const pics = new Map(), pic = async t => { if (!t) return null; if (!pics.has(t)) { const { data, info } = await sharp(Buffer.from(t.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); pics.set(t, { d: data, w: info.width, h: info.height }); } return pics.get(t); };
const texel = (p, u, v) => { const x = Math.floor((u - Math.floor(u)) * p.w) % p.w, y = Math.floor((v - Math.floor(v)) * p.h) % p.h, k = (y * p.w + x) * 4; return [p.d[k] / 255, p.d[k + 1] / 255, p.d[k + 2] / 255, p.d[k + 3] / 255]; };
const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, srgb = c => c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055;
const is = (r, s) => r && r.test(s), P = [], N = [], C = [], M = [], I = [], G = [], W8 = []; // place, normal, color, [paint, rough, metal, lamp], triangles, group
const included = new Set();
for (const n of doc.getRoot().listNodes()) {
  const me = n.getMesh(); if (!me) continue; const m = n.getWorldMatrix(), id0 = n.getName();
  if (rule.include && !rule.include.test(id0)) continue;
  if (rule.unique) { if (included.has(id0)) continue; included.add(id0); }
  for (const p of me.listPrimitives()) {
    const mt = p.getMaterial(), id = id0 + '|' + (mt?.getName() ?? ''); if (is(rule.drop, id) || p.getMode() !== 4) continue;
    const pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), uv = p.getAttribute('TEXCOORD_0'), ix = p.getIndices(), bt = await pic(mt?.getBaseColorTexture()), rt = await pic(mt?.getMetallicRoughnessTexture()), bf = mt?.getBaseColorFactor() ?? [1, 1, 1, 1], rf = mt?.getRoughnessFactor() ?? 1, mf = mt?.getMetallicFactor() ?? 1;
    const tt = mt?.getBaseColorTextureInfo()?.getExtension('KHR_texture_transform'), cnt = pos.getCount(), a = [], b = [], glass = is(rule.glass, id), head = is(rule.head, id), tail = is(rule.tail, id), plate = is(rule.plate, id), g = rule.groups?.findIndex(r => r.test(id0)) ?? 0, xyz = new Float64Array(cnt * 3), nrm = new Float64Array(cnt * 3), st = new Float64Array(cnt * 2);
    for (let i = 0; i < cnt; i++) {
      pos.getElement(i, a); for (let d = 0; d < 3; d++) xyz[i * 3 + d] = m[d] * a[0] + m[4 + d] * a[1] + m[8 + d] * a[2] + m[12 + d];
      if (nor) { nor.getElement(i, b); const v = [0, 1, 2].map(d => m[d] * b[0] + m[4 + d] * b[1] + m[8 + d] * b[2]), l = Math.hypot(...v) || 1; for (let d = 0; d < 3; d++) nrm[i * 3 + d] = v[d] / l; } else nrm[i * 3 + 1] = 1;
      if (uv) { uv.getElement(i, a); const o = tt?.getOffset() ?? [0, 0], k = tt?.getScale() ?? [1, 1], r = tt?.getRotation() ?? 0, x = a[0] * k[0], y = a[1] * k[1]; st[i * 2] = Math.cos(r) * x + Math.sin(r) * y + o[0]; st[i * 2 + 1] = Math.cos(r) * y - Math.sin(r) * x + o[1]; }
    }
    // the picture is read inside each triangle, never at its corners, where the next piece of the picture begins
    const q = ix ? ix.getArray() : [...Array(cnt).keys()], F = [], spots = [[1 / 3, 1 / 3], [.6, .2], [.2, .6], [.2, .2], [.45, .45], [.1, .45], [.45, .1]], flat = bf.slice(0, 3).map(srgb);
    for (let i = 0; i + 2 < q.length; i += 3) {
      let c = flat, ro = rf, met = mf; const at = ([u, v]) => { const w = 1 - u - v, [A, B, D] = [q[i], q[i + 1], q[i + 2]]; return [st[A * 2] * w + st[B * 2] * u + st[D * 2] * v, st[A * 2 + 1] * w + st[B * 2 + 1] * u + st[D * 2 + 1] * v]; };
      if (bt && uv) { const l = spots.map(o => texel(bt, ...at(o))).sort((x, y) => x[1] - y[1]).slice(1, 6); c = [0, 1, 2].map(d => srgb(l.reduce((s, x) => s + lin(x[d]), 0) / l.length * bf[d])); } if (rt && uv) { const l = spots.map(o => texel(rt, ...at(o))); ro *= l.reduce((s, x) => s + x[1], 0) / 7; met *= l.reduce((s, x) => s + x[2], 0) / 7; }
      if (glass) { c = [.045, .055, .06]; ro = .04; met = 0; } if (head) { c = [.86, .88, .88]; ro = .12; met = .3; } if (tail) { c = [.5, .03, .03]; ro = .15; met = 0; } if (plate) { c = [.9, .9, .88]; ro = .4; met = 0; } F.push([c, 0, ro, met, head ? 1 : tail ? 2 : 0, i]);
    }
    if (is(rule.paint, id) && !glass && !head && !tail && !plate) { // the color most of the part has is the paint; trim keeps its own
      const area = i => { const e = [1, 2].map(k => [0, 1, 2].map(d => xyz[q[i + k] * 3 + d] - xyz[q[i] * 3 + d])); return Math.hypot(e[0][1] * e[1][2] - e[0][2] * e[1][1], e[0][2] * e[1][0] - e[0][0] * e[1][2], e[0][0] * e[1][1] - e[0][1] * e[1][0]); };
      const bin = new Map(); for (const f of F) { const k = f[0].map(v => Math.round(v * 10)).join(); bin.set(k, (bin.get(k) ?? 0) + area(f[5])); } const top = rule.body ?? [...bin].sort((x, y) => y[1] - x[1])[0][0].split(',').map(v => v / 10); if (process.env.SHOW) console.log('   ', id.slice(0, 40), [...bin].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => k + ':' + v.toFixed(2)).join('  '));
      for (const f of F) if (Math.hypot(...[0, 1, 2].map(d => f[0][d] - top[d])) < (rule.near ?? .22)) { f[0] = [1, 1, 1]; f[1] = 1; f[2] = .3; f[3] = .1; } else if (rule.panes && Math.max(...f[0]) < rule.panes) { f[0] = [.045, .055, .06]; f[2] = .04; f[3] = 0; }
    }
    if (rule.pane && is(rule.pane[0], id)) { // panes that share the body's picture are pieces of their own: told by where they are
      const up = new Map(), by = [...Array(cnt).keys()], find = i => { while (by[i] !== i) i = by[i] = by[by[i]]; return i; }; for (let i = 0; i < cnt; i++) { const k = [0, 1, 2].map(d => Math.round(xyz[i * 3 + d] * 5000)).join(); up.has(k) ? by[find(i)] = find(up.get(k)) : up.set(k, i); } for (const f of F) { const i = f[5]; by[find(q[i])] = find(q[i + 1]); by[find(q[i + 1])] = find(q[i + 2]); }
      const box = new Map(); for (const f of F) { const r = find(q[f[5]]), b = box.get(r) ?? box.set(r, { lo: [9, 9, 9], hi: [-9, -9, -9], n: [0, 0, 0], f: [] }).get(r); b.f.push(f); for (let k = 0; k < 3; k++) for (let d = 0; d < 3; d++) { const v = xyz[q[f[5] + k] * 3 + d]; b.lo[d] = Math.min(b.lo[d], v); b.hi[d] = Math.max(b.hi[d], v); b.n[d] += Math.abs(nrm[q[f[5] + k] * 3 + d]) / 3; } }
      for (const b of box.values()) { b.n = b.n.map(v => v / b.f.length); const yes = rule.pane[1](b); if (process.env.SHOW && b.f.length > 8) console.log('   piece', b.f.length, b.lo.map(v => v.toFixed(2)).join(), b.hi.map(v => v.toFixed(2)).join(), 'n', b.n.map(v => v.toFixed(2)).join(), yes ? 'PANE' : ''); if (yes) for (const f of b.f) { f[0] = [.045, .055, .06]; f[1] = 0; f[2] = .04; f[3] = 0; } }
    }
    if (rule.at && is(rule.pane[0], id)) for (const f of F) { const c = [0, 1, 2].map(d => (xyz[q[f[5]] * 3 + d] + xyz[q[f[5] + 1] * 3 + d] + xyz[q[f[5] + 2] * 3 + d]) / 3); if (rule.at(...c)) { f[0] = [.045, .055, .06]; f[1] = 0; f[2] = .04; f[3] = 0; } }
    if (is(rule.rubber,id)) for(const f of F) { f[0]=[.115,.12,.125]; f[1]=0; f[2]=.75; f[3]=0; }
    if (is(rule.alloy,id)) for(const f of F) { f[0]=[.68,.7,.72]; f[1]=0; f[2]=.34; f[3]=.45; }
    if (is(rule.dark,id)) for(const f of F) { f[0]=[.07,.075,.08]; f[1]=0; f[2]=.6; f[3]=0; }
    if (is(rule.solid, id)) for (const f of F) { f[0] = [1, 1, 1]; f[1] = 1; f[2] = .3; f[3] = .1; }
    if (is(rule.lens, id)) for (const f of F) { const front = xyz[q[f[5]] * 3 + 2] * (rule.back ? -1 : 1) > 0; f[0] = front ? [.86, .88, .88] : [.5, .03, .03]; f[1] = 0; f[2] = .12; f[3] = 0; f[4] = front ? 1 : 2; }
    const corner = new Map(); for (const [c, pa, ro, met, lamp, i] of F) { const tag = c.map(v => Math.round(v * 14)).join() + pa + lamp + Math.round(ro * 5) + Math.round(met * 3), t = [0, 1, 2].map(k => { const v = q[i + k], key = v + '/' + tag; let n = corner.get(key); if (n === undefined) { corner.set(key, n = P.length / 3); P.push(xyz[v * 3], xyz[v * 3 + 1], xyz[v * 3 + 2]); N.push(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]); C.push(...c.map(x => Math.min(1, x))); M.push(pa, ro, met, lamp); } return n; }); I.push(...t); G.push(g); W8.push(is(rule.wheels, id) ? 1 : 0); }
  }
}
for (const [x0, y0, z0, x1, y1, z1, c, pa = 0] of rule.add ?? []) for (const [ax, s] of [[0, -1], [0, 1], [1, -1], [1, 1], [2, -1], [2, 1]]) { // a plate the model lacks
  const lo = [x0, y0, z0], hi = [x1, y1, z1], b = P.length / 3, [u, v] = [(ax + 1) % 3, (ax + 2) % 3]; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = [0, 0, 0]; p[ax] = s > 0 ? hi[ax] : lo[ax]; p[u] = i ? hi[u] : lo[u]; p[v] = j ? hi[v] : lo[v]; P.push(...p); N.push(...[0, 1, 2].map(d => d === ax ? s : 0)); C.push(...c); M.push(pa, .4, 0, 0); } for (const t of [[0, 1, 2], [0, 2, 3]]) { I.push(...(s > 0 ? t : t.toReversed()).map(k => b + k)); G.push(rule.groups ? rule.groups.length - 1 : 0); W8.push(0); } }
// Round wheels drawn here, for a model whose own are too finely treaded to thin well: [radius, outer side, along, width].
for (const [r, x, z, wide] of rule.tyres ?? []) for (const s of [-1, 1]) for (const [radius, thick, out, color, rough, metal] of [[r, wide, x, [.115, .12, .125], .75, 0], [r * .56, .012, x + .006, [.68, .7, .72], .34, .45], [r * .18, .012, x + .016, [.5, .52, .54], .4, .45]]) {
  const g = new CylinderGeometry(radius, radius, thick, 24).rotateZ(Math.PI / 2).translate(s * (out - thick / 2), r, z), b = P.length / 3, to = g.attributes.normal.array, ix = g.index.array;
  P.push(...g.attributes.position.array); N.push(...to); for (let i = 0; i < to.length / 3; i++) { C.push(...color); M.push(0, rough, metal, 0); }
  for (let i = 0; i < ix.length; i += 3) { I.push(b + ix[i], b + ix[i + 1], b + ix[i + 2]); G.push(0); W8.push(1); }
}
if (rule.turn) for (let i = 0; i < P.length; i += 3) for (const V of [P, N]) { const x = V[i]; V[i] = V[i + 2]; V[i + 2] = -x; } // drawn along x
// where it stands: nose to -z, wheels on the ground
const nv = P.length / 3, [ex, ey, ez] = [0, 1, 2].map(k => { let lo = 1e9, hi = -1e9; for (let i = k; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } return [lo, hi]; }), sc = rule.length ? rule.length / (ez[1] - ez[0]) : 1, cx = (ex[0] + ex[1]) / 2, cz = rule.origin ?? (ez[0] + ez[1]) / 2, f = rule.back ? 1 : -1;
for (let i = 0; i < nv; i++) { const k = i * 3; P[k] = f * (P[k] - cx) * sc; P[k + 1] = (P[k + 1] - ey[0]) * sc; P[k + 2] = f * (P[k + 2] - cz) * sc; N[k] *= f; N[k + 2] *= f; }
rule.after?.(P, N, I, G, W8);
// look at it from all round, and keep what is seen
const seen = new Uint8Array(I.length / 3), W = 700, views = []; for (const el of [-.12, .15, .5, .95]) for (let k = 0; k < 12; k++) views.push([k * Math.PI / 6 + el, el]); views.push([0, 1.57]);
const box = [0, 1, 2].map(k => { let lo = 1e9, hi = -1e9; for (let i = k; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } return [lo, hi]; }), R = Math.hypot(...box.map(b => b[1] - b[0])) / 2, mid = box.map(b => (b[0] + b[1]) / 2), px = W / 2 / R;
if (rule.hull !== false) for (const [az, el] of views) {
  const s = Math.sin(az), c = Math.cos(az), u = Math.sin(el), w = Math.cos(el), Z = new Float32Array(W * W).fill(-1e9), X = new Float32Array(nv), Y = new Float32Array(nv), D = new Float32Array(nv);
  for (let i = 0; i < nv; i++) { const x = P[i * 3] - mid[0], y = P[i * 3 + 1] - mid[1], z = P[i * 3 + 2] - mid[2], h = x * s + z * c; X[i] = (x * c - z * s) * px + W / 2; Y[i] = (y * w - h * u) * px + W / 2; D[i] = h * w + y * u; }
  for (let t = 0; t < I.length; t += 3) { const [a, b, d] = [I[t], I[t + 1], I[t + 2]], ar = (X[b] - X[a]) * (Y[d] - Y[a]) - (X[d] - X[a]) * (Y[b] - Y[a]); if (Math.abs(ar) < 1e-9) continue; const x0 = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[d]) - .5)), x1 = Math.min(W - 1, Math.floor(Math.max(X[a], X[b], X[d]) - .5)), y0 = Math.max(0, Math.ceil(Math.min(Y[a], Y[b], Y[d]) - .5)), y1 = Math.min(W - 1, Math.floor(Math.max(Y[a], Y[b], Y[d]) - .5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = x + .5, r = y + .5, l1 = ((X[d] - X[b]) * (r - Y[b]) - (Y[d] - Y[b]) * (q - X[b])) / ar, l2 = ((X[a] - X[d]) * (r - Y[d]) - (Y[a] - Y[d]) * (q - X[d])) / ar, l3 = 1 - l1 - l2; if (l1 < 0 || l2 < 0 || l3 < 0) continue; const z = l1 * D[a] + l2 * D[b] + l3 * D[d]; if (z > Z[y * W + x]) Z[y * W + x] = z; } }
  const tol = R * .004; for (let t = 0; t < I.length; t += 3) if (!seen[t / 3]) { const x = (X[I[t]] + X[I[t + 1]] + X[I[t + 2]]) / 3 | 0, y = (Y[I[t]] + Y[I[t + 1]] + Y[I[t + 2]]) / 3 | 0, z = (D[I[t]] + D[I[t + 1]] + D[I[t + 2]]) / 3; if (z > Z[y * W + x] - tol) seen[t / 3] = 1; }
} else seen.fill(1);
let l = 0, wd = 0, hg = 0; for (let i = 0; i < nv; i++) { l = Math.max(l, Math.abs(P[i * 3 + 2]) * 2); wd = Math.max(wd, Math.abs(P[i * 3]) * 2); hg = Math.max(hg, P[i * 3 + 1]); }
if (process.env.AXLES && rule.wheels) for (const side of [-1, 1]) { let y0 = 9, y1 = -9, z0 = 9, z1 = -9; for (let t = 0; t < G.length; t++) if (W8[t]) for (let k = 0; k < 3; k++) { const i = I[t * 3 + k]; if (Math.sign(P[i * 3 + 2]) !== side) continue; y0 = Math.min(y0, P[i * 3 + 1]); y1 = Math.max(y1, P[i * 3 + 1]); z0 = Math.min(z0, P[i * 3 + 2]); z1 = Math.max(z1, P[i * 3 + 2]); } console.log('axle', ((y0 + y1) / 2).toFixed(3), ((z0 + z1) / 2).toFixed(3)); }
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'), res = { l: +l.toFixed(3), w: +wd.toFixed(3), h: +hg.toFixed(3), lods: [] }, groups = rule.groups?.length ?? 1;
for (const target of rule.lods ?? [10000, 4200, 2200]) { const parts = []; for (let g = 0; g < groups; g++) {
  // corners that are the same become one
  const key = new Map(), p = [], at = [], c = [], mt = [], ix = [], wh = []; for (let t = 0; t < G.length; t++) { if ((!seen[t] && !(rule.keepWheels && W8[t])) || G[t] !== g) continue; const q = [0, 1, 2].map(k => { const i = I[t * 3 + k], s = [0, 1, 2].map(d => Math.round(P[i * 3 + d] * 4000)).join() + '|' + [0, 1, 2].map(d => Math.round(N[i * 3 + d] * 24)).join() + '|' + [0, 1, 2].map(d => Math.round(C[i * 3 + d] * 20)).join() + '|' + M[i * 4] + M[i * 4 + 3] + Math.round(M[i * 4 + 1] * 5) + Math.round(M[i * 4 + 2] * 3); let j = key.get(s); if (j === undefined) { key.set(s, j = p.length / 3); for (let d = 0; d < 3; d++) { p.push(P[i * 3 + d]); c.push(C[i * 3 + d]); } at.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2], C[i * 3], C[i * 3 + 1], C[i * 3 + 2], M[i * 4]); mt.push(...M.slice(i * 4, i * 4 + 4)); } return j; }); if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) { ix.push(...q); wh.push(W8[t]); } }
  // the wheels are the busiest part of a car and would eat the whole allowance: they have their own
  const pf = new Float32Array(p), af = new Float32Array(at), all = Math.round(target * (rule.share?.[g] ?? 1)), thin = (idx, goal) => { goal *= 3; if (idx.length <= goal) return idx; let r = S.simplifyWithAttributes(idx, pf, 3, af, 7, [.35, .35, .35, .5, .5, .5, .6], null, goal, .08, ['Prune', 'Permissive'])[0]; if (r.length > goal * 1.35) { const q = S.simplifySloppy(idx, pf, 3, null, goal, .2)[0]; if (q.length > goal * .4) r = q; } return r; };
  const split = rule.wheels ? .3 : 0, part = w => new Uint32Array(ix.filter((_, k) => wh[k / 3 | 0] === w)), idx = [...thin(part(0), Math.round(all * (1 - split))), ...thin(part(1), Math.max(rule.minWheelTriangles ?? 0, Math.round(all * split)))];
  const re = new Map(), o = []; for (const i of idx) { let j = re.get(i); if (j === undefined) re.set(i, j = re.size); o.push(j); } const n = re.size, op = new Int16Array(n * 3), fine = rule.fine > 4000, on = new (fine ? Int16Array : Int8Array)(n * 4), oc = new Uint8Array(n * 4), om = new Uint8Array(n * 4); for (const [i, j] of re) { for (let d = 0; d < 3; d++) { op[j * 3 + d] = Math.round(p[i * 3 + d] * (rule.fine ?? 4000)); on[j * 4 + d] = Math.round(at[i * 7 + d] * (fine ? 32767 : 127)); oc[j * 4 + d] = Math.round(lin(c[i * 3 + d]) ** .5 * 255); } om[j * 4] = mt[i * 4] * 255; om[j * 4 + 1] = Math.min(1, mt[i * 4 + 1]) * 255; om[j * 4 + 2] = Math.min(1, mt[i * 4 + 2]) * 255; om[j * 4 + 3] = mt[i * 4 + 3]; }
  parts.push({ n, t: o.length / 3, p: b64(op), v: b64(on), c: b64(oc), m: b64(om), i: b64(n < 65536 ? new Uint16Array(o) : new Uint32Array(o)) }); } res.lods.push(parts); }
res.fine = rule.fine ?? 4000; if (groups > 1) res.box = [...Array(groups).keys()].map(g => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let t = 0; t < G.length; t++) if (G[t] === g) for (let k = 0; k < 3; k++) for (let d = 0; d < 3; d++) { const v = P[I[t * 3 + k] * 3 + d]; if (v < lo[d]) lo[d] = v; if (v > hi[d]) hi[d] = v; } return [...lo, ...hi].map(v => +v.toFixed(4)); }); fs.writeFileSync(`${out}/${name}.json`, JSON.stringify(res)); console.log(name, 'l', res.l, 'w', res.w, 'h', res.h, 'all', I.length / 3, 'seen', seen.reduce((a, b) => a + b), res.lods.map(p => p.map(q => q.t).join('+')).join(' | '), (fs.statSync(`${out}/${name}.json`).size / 1000 | 0) + ' KB');
