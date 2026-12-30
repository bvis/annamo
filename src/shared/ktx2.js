import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
/* Pictures that stay packed on the graphics card (tools/assets/ktx2.py). What unpacks them into the kind of blocks this card reads runs in a
   worker, comes only when the first one is asked for, and goes again after the last. */
let loader = null;
/** The picture at `url` with all its smaller copies, in this card's own format. */
export async function blocks(url, renderer) {
  const r = await fetch(url, { priority: 'low' }); if (!r.ok) throw Error(r.status);
  const data = await r.arrayBuffer();
  loader ??= new KTX2Loader().setWorkerLimit(1).detectSupport(renderer);
  return new Promise((ok, no) => loader.parse(data, ok, no));
}
export function done() { loader?.dispose(); loader = null; }
