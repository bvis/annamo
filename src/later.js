import * as THREE from 'three';
/* Pictures the ride can start without: what the photograph shows of the far town, the rooms behind the windows, the fine relief of
   plaster and asphalt. Each has a plain stand-in, so that whatever wears it can be built, shaded and drawn at once. The real one
   takes its place in the same texture as soon as it is here. */
const WAITING = 2, RIDING = 6, TRIES = 3; // how many come at a time, before one can ride and after
let queue = [], busy = 0, begun = false, riding = false, gpu = null, idlers = [], line = Promise.resolve();

/** A picture of one color. */
export function oneColor(r, g, b, a = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const x = c.getContext('2d'); x.fillStyle = `rgba(${r},${g},${b},${a})`; x.fillRect(0, 0, 1, 1);
  return c;
}
/** A texture that shows `stand` until `url` is here. Those with the lowest `order` come first. */
export function later(url, stand, order = 1) {
  const t = new THREE.Texture(stand); t.needsUpdate = true;
  queue.push({ t, url, order }); next();
  return t;
}
/** What the start waits for has been loaded: the line is free for the rest. */
export function begin() { begun = true; next(); }
/** One can ride. From here on each picture goes to the graphics card in a frame of its own. */
export function ride(renderer) { riding = true; gpu = renderer; next(); }
/** Resolves once nothing is on its way any more. */
export const settled = () => busy || queue.length ? new Promise(ok => idlers.push(ok)) : Promise.resolve();

function next() {
  if (!begun) return;
  queue.sort((a, b) => a.order - b.order);
  while (queue.length && busy < (riding ? RIDING : WAITING)) { busy++; bring(queue.shift()).finally(() => { busy--; next(); }); }
  if (!busy && !queue.length) { for (const ok of idlers) ok(); idlers = []; }
}
const frame = () => line = line.then(() => new Promise(ok => document.hidden ? setTimeout(ok, 30) : requestAnimationFrame(() => ok())));
async function bring({ t, url }) {
  for (let n = 1; ; n++) try {
    const r = await fetch(url, { priority: 'low' }); if (!r.ok) throw Error(r.status);
    // Turned and unpacked here, away from the frames, because the graphics card takes a bitmap as it is.
    const im = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: t.premultiplyAlpha ? 'premultiply' : 'none', colorSpaceConversion: 'none' });
    if (riding) await frame();
    t.dispose(); // the stand-in has another size
    t.image = im; t.flipY = false; t.needsUpdate = true;
    t.onUpdate = () => { im.close(); t.onUpdate = null; };
    if (riding) gpu?.initTexture(t);
    return;
  } catch (e) {
    if (n === TRIES) { console.warn(`${url} is unavailable: ${e.message}`); return; } // its stand-in stays
    await new Promise(ok => setTimeout(ok, 1500 * n));
  }
}
