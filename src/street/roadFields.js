import { TILE } from '../shared/land.js';
import { noise as h3 } from '../shared/hash.js';

/** How much of each dot is painted, one byte a dot. */
function coverage(ctx, size) {
  const pixels = ctx.getImageData(0, 0, size, size).data, data = new Uint8Array(size * size);
  for (let i = 0; i < data.length; i++) data[i] = pixels[4 * i + 3];
  return data;
}

// Rasterize the same signed offsets used by traffic on either canvas type.
export function drawTracks(canvas,size,edges) {
  const ctx = canvas(size).getContext('2d', { willReadFrequently: true });
  ctx.scale(size / TILE, size / TILE);
  ctx.lineJoin = ctx.lineCap = 'round';
  const tracks = new Path2D();
  for (const [, , oneWay, , , points, lanes] of edges) {
    const offsets = new Set(lanes);
    if (!oneWay) for (const lane of lanes) offsets.add(-lane);
    for (const lane of offsets) for (const side of [-.74, .74]) {
      const offset = lane + side;
      let start = true;
      for (let i = 2; i < points.length; i += 2) {
        const x = points[i - 2], z = points[i - 1];
        const dx = points[i] - x, dz = points[i + 1] - z;
        const length = Math.hypot(dx, dz);
        if (length < .1) continue;
        const a = x - dz * offset / length, b = z + dx * offset / length;
        if (start) tracks.moveTo(a, b);
        else tracks.lineTo(a, b);
        tracks.lineTo(a + dx, b + dz);
        start = false;
      }
    }
  }
  for (const [width, alpha] of [[1.14, .18], [.72, .42], [.43, .85]]) {
    ctx.strokeStyle = 'rgba(255,255,255,' + alpha + ')';
    ctx.lineWidth = width;
    ctx.stroke(tracks);
  }
  return coverage(ctx, size);
}

export function drawLights(canvas,lamps) {
  const size=512, ctx=canvas(size).getContext('2d',{willReadFrequently:true});
  ctx.scale(size/TILE,size/TILE);
  ctx.globalCompositeOperation='lighter';
  function beam(x,z,r,alpha) {
    const g=ctx.createRadialGradient(x,z,0,x,z,r);
    for(const [f,v] of [[0,1],[.28,.78],[.66,.25],[1,0]])
      g.addColorStop(f,`rgba(255,255,255,${alpha*v})`);
    ctx.fillStyle=g;
    ctx.fillRect(x-r,z-r,2*r,2*r);
  }
  for(const [x,z,a,wall] of lamps) {
    const s=Math.sin(a), c=Math.cos(a);
    if(wall===3) beam(x,z,12,.82); // a round head straight above
    else if(wall) beam(x+s,z+c,7,.64);
    else {
      beam(x+s*1.75,z+c*1.75,12,.82);
      beam(x-s,z-c,6,.37);
    }
  }
  return coverage(ctx, size);
}

const CANOPY_WIDTH = {
  p: 1.14, h: .94, k: 1.3, s: 1.02, t: 1.26, m: .87, b: .71, j: 1.03, r: .68,
  o: .56, q: .91, c: .44, l: .97, e: .67, a: .82, w: .76, d: 1.18, n: 1.6,
  v: 1.2, z: .9, y: .3, x: .7, i: .78, g: .98, f: 1.22,
  G: .8, M: .92, R: 1.2, O: .5, B: .71, W: 1.15, P: .95,
};
const CANOPY_FALLBACK = ['p', 'a', 'd', 'n'];

/**
 * Rasterize rain sheltering from tree canopies and bus shelter roofs into a
 * 256×256 single-channel tile field (0 = open sky, 255 = sheltered).
 */
export function drawShelter(trees, buses = [], botany = null, seed = 0, size = 256) {
  const data = new Uint8Array(size * size);
  const scale = size / TILE;
  const stampCircle = (cx, cz, r, peak) => {
    const x0 = Math.max(0, Math.floor((cx - r) * scale));
    const x1 = Math.min(size - 1, Math.ceil((cx + r) * scale));
    const z0 = Math.max(0, Math.floor((cz - r) * scale));
    const z1 = Math.min(size - 1, Math.ceil((cz + r) * scale));
    const invR = 1 / Math.max(.2, r);
    for (let j = z0; j <= z1; j++) {
      const dz = (j + .5) / scale - cz;
      const row = j * size;
      for (let i = x0; i <= x1; i++) {
        const dx = (i + .5) / scale - cx;
        const d = Math.hypot(dx, dz) * invR;
        if (d >= 1) continue;
        // Strong dry core under canopy, soft drip-line falloff near the rim.
        const t = d < .55 ? 1 : 1 - (d - .55) / .45;
        const v = Math.round(peak * t * t * (3 - 2 * t) * 255);
        if (v > data[row + i]) data[row + i] = v;
      }
    }
  };
  for (let i = 0; i < trees.length; i++) {
    const [x, z, k] = trees[i];
    const code = botany?.length === trees.length ? botany[i] : CANOPY_FALLBACK[k] ?? 'p';
    const w = CANOPY_WIDTH[code] ?? 1;
    const s = .83 + .33 * h3(i, 3, seed);
    const isPalm = code === 'w' || code === 'd';
    const r = (isPalm ? 2.2 : 2.75) * w * s;
    stampCircle(x, z, r, isPalm ? .58 : .88);
  }
  for (const [x, z, a, side] of buses) {
    const yaw = -a + (side > 0 ? Math.PI : 0);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const hw = 2.05, hd = .85, bound = Math.hypot(hw, hd) + .4;
    const x0 = Math.max(0, Math.floor((x - bound) * scale));
    const x1 = Math.min(size - 1, Math.ceil((x + bound) * scale));
    const z0 = Math.max(0, Math.floor((z - bound) * scale));
    const z1 = Math.min(size - 1, Math.ceil((z + bound) * scale));
    for (let j = z0; j <= z1; j++) {
      const dz = (j + .5) / scale - z, row = j * size;
      for (let i = x0; i <= x1; i++) {
        const dx = (i + .5) / scale - x;
        const lx = Math.abs(dx * c - dz * s), lz = Math.abs(dx * s + dz * c);
        if (lx > hw + .35 || lz > hd + .35) continue;
        const fx = lx < hw ? 1 : Math.max(0, 1 - (lx - hw) / .35);
        const fz = lz < hd ? 1 : Math.max(0, 1 - (lz - hd) / .35);
        const v = Math.round(.94 * fx * fz * 255);
        if (v > data[row + i]) data[row + i] = v;
      }
    }
  }
  return data;
}
