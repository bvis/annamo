import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
/* Models travel packed with Meshopt (tools/assets/models/pack.mjs): the same corners and triangles as in the JSON files they are made of,
   in a third of the download. */

/** Numbers from a model: base64 in its JSON file, already bytes when it came packed. */
export const bytes = (s, T = Uint8Array) => typeof s === 'string'
  ? new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer)
  : new T(s.buffer, s.byteOffset, s.byteLength / T.BYTES_PER_ELEMENT);

/** Without the padding that rounds a corner's bytes up to four. */
function narrow(b, n, wide, own) {
  if (wide === own) return b;
  const o = new Uint8Array(n * own);
  for (let i = 0; i < n; i++) for (let k = 0; k < own; k++) o[i * own + k] = b[i * wide + k];
  return o;
}
/** The table of the walks comes bone by bone and is read walker by walker. */
function walkers(b, n, row, frames, bones) {
  const o = new Uint8Array(b.length), many = n / bones / frames;
  for (let w = 0; w < many; w++) for (let f = 0; f < frames; f++) for (let j = 0; j < bones; j++) {
    const at = ((j * many + w) * frames + f) * row; o.set(b.subarray(at, at + row), ((w * frames + f) * bones + j) * row);
  }
  return o;
}
/** The JSON file again, with bytes where it has base64. `file` is what pack() made, already inflated. */
export function unpackModel(file) {
  const long = new DataView(file.buffer, file.byteOffset).getUint32(0, true), base = 4 + long;
  return JSON.parse(new TextDecoder().decode(file.subarray(4, base)), (_, v) => {
    if (!v?.$) return v;
    const [kind, at, size, n, own, frames, bones] = v.$, from = file.subarray(base + at, base + at + size);
    if (kind === 'raw') return from.slice();
    if (kind === 'index') { const o = new Uint8Array(n * own); MeshoptDecoder.decodeIndexBuffer(o, n, own, from); return o; }
    const wide = Math.ceil(own / 4) * 4, o = new Uint8Array(n * wide); MeshoptDecoder.decodeVertexBuffer(o, n, wide, from);
    return kind === 'moves' ? walkers(o, n, own, frames, bones) : narrow(o, n, wide, own);
  });
}
/** Inflated here, because a host may compress only the kinds of files it knows. */
export async function fetchInflated(url) {
  const r = await fetch(url); if (!r.ok) throw Error('missing ' + url);
  return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
}
export async function fetchModel(url) {
  const [file] = await Promise.all([fetchInflated(url), MeshoptDecoder.ready]);
  return unpackModel(new Uint8Array(file));
}
