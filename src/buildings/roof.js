import { ShapeUtils, Vector2 } from 'three';
import { areaOf, clip, middleOf, outward, sidesOf, toPoints } from '../shared/ring.js';

// Entries are indexed by tile and unit. Recheck the plot and outline in case a
// world file was rebuilt without regenerating the roof survey.
export function matchRoof(u, row) {
  if (!row || u.setback) return;
  let check = u.b;
  for (let i = 0; i < u.rings[0].length; i++) {
    const delta = u.rings[0][i] - (u.rings[0][i - 2] ?? 0);
    check = (31 * check + Math.round(10 * delta)) >>> 0;
  }
  if (check === row[0]) return row;
}

// The signed distance across a roof is x*dx + z*dz, in metres. Each
// strip gives [start, end, rise at start, rise at end]. Shared with factories.
export function roofStrips(points, [, kind, grade, angle, extra]) {
  const a = angle * Math.PI / 1800, dx = Math.cos(a), dz = Math.sin(a);
  const along = ([x,z]) => x * dx + z * dz, values = points.map(along);
  const low = Math.min(...values), high = Math.max(...values), slope = grade / 1000;
  const strips = [];
  if (kind === 1) strips.push([low, high, 0, (high - low) * slope]);
  else if (kind === 2) {
    const ridge = along(middleOf(points)) + extra / 100;
    const rise = Math.max(ridge - low, high - ridge) * slope;
    strips.push([low, ridge, rise - (ridge - low) * slope, rise],
      [ridge, high, rise, rise - (high - ridge) * slope]);
  } else {
    const width = (high - low) / extra;
    for (let i = 0; i < extra; i++) {
      const start = low + i * width, mid = start + width / 2;
      strips.push([start, mid, 0, width * slope / 2], [mid, start + width, width * slope / 2, 0]);
    }
  }
  return { dx, dz, along, strips };
}

function plane(points, height, sx, sz) {
  const scale = 1 / Math.hypot(sx, 1, sz);
  return { ring: points.flat(), height, normal: [-sx * scale, scale, -sz * scale] };
}

// Hip planes meet at the nearest eave. The fitter only uses this model
// for convex footprints without holes.
function hip(points, slope) {
  const faces = [], steps = [], edges = [];
  for (const [x,z,X,Z] of sidesOf(points)) {
    const length = Math.hypot(X-x,Z-z), nx = (z-Z)/length, nz = (X-x)/length;
    const distance = ([a,b]) => nx*(a-x) + nz*(b-z);
    if (!edges.some(e => Math.abs(e.distance([x,z])) < 1e-6 && Math.abs(e.distance([X,Z])) < 1e-6))
      edges.push({nx,nz,distance});
  }
  let rise = 0;
  for (const e of edges) {
    let face = points;
    for (const other of edges) if (other !== e) face = clip(face, p => other.distance(p) - e.distance(p));
    const height = p => slope * e.distance(p);
    rise = Math.max(rise, ...face.map(height));
    faces.push(plane(face, height, slope * e.nx, slope * e.nz));
  }
  for (let y = .2; y - .1 < rise; y += .2) {
    let inset = points;
    for (const e of edges) inset = clip(inset, p => e.distance(p) - (y-.1)/slope);
    if (inset.length >= 3) steps.push([y, [inset.flat()]]);
  }
  return { faces, steps, ends: [] };
}

// A strip can cross a courtyard or an L-shaped house in two places.
// Cut triangles in that case so the roof never bridges the gap.
function parts(outline) {
  const ring = outline[0];
  if (outline.length === 1 && ring.every(([x,z],i) => {
    const [a,b] = ring[(i+1)%ring.length], [c,d] = ring[(i+2)%ring.length];
    return (a-x)*(d-b) >= (b-z)*(c-a);
  })) return outline;
  const vectors = outline.map(r => r.map(p => new Vector2(...p))), all = outline.flat();
  return ShapeUtils.triangulateShape(vectors[0], vectors.slice(1)).map(t => t.map(i => all[i]));
}

export function measuredRoof(rings, row) {
  const outline = rings.map((r,i) => {
    const p = outward(toPoints(r));
    return i ? p.reverse() : p;
  });
  if (row[1] === 0) return hip(outline[0], row[2] / 1000);
  const { dx, dz, along, strips } = roofStrips(outline[0], row);
  const pieces = parts(outline), faces = [], steps = [], ends = [];
  for (const [a,b,lo,hi] of strips) {
    const slope = (hi-lo)/(b-a), height = p => lo + (along(p)-a)*slope;
    const cut = r => clip(clip(r, p => along(p)-a), p => b-along(p));
    for (const piece of pieces) {
      const face = cut(piece);
      if (Math.abs(areaOf(face)) > 1e-7) faces.push(plane(face,height,dx*slope,dz*slope));
    }
    // Close only exterior edges, including those of a courtyard.
    for (const r of outline) for (const [x,z,X,Z] of sidesOf(r)) {
      const s = along([x,z]), delta = along([X,Z])-s;
      let start = 0, end = 1;
      if (Math.abs(delta) < 1e-9) {
        if (s < a-1e-8 || s > b+1e-8 || (a !== strips[0][0] && Math.abs(s-a)<1e-8)) continue;
      } else {
        const f = (a-s)/delta, g = (b-s)/delta;
        start = Math.max(0, Math.min(f,g)); end = Math.min(1, Math.max(f,g));
      }
      if (end-start < 1e-7) continue;
      const at = t => [x+t*(X-x), z+t*(Z-z)];
      const p = at(start), q = at(end), h = height(p), k = height(q);
      if (Math.max(h,k) > .001) ends.push([p,q,h,k]);
    }
  }
  // One horizontal collision block every 20 cm. Merge the two sides
  // of each ridge so the player doesn't meet an invisible wall at its crest.
  for (let i = 0; i < strips.length; i += 2) {
    const [a,b,lo,hi] = strips[i], right = strips[i+1];
    for (let y = .2; y-.1 < hi; y += .2) {
      const left = a + Math.max(0,y-.1-lo)*(b-a)/(hi-lo);
      const end = right ? right[1] - Math.max(0,y-.1-right[3])*(right[1]-b)/(hi-right[3]) : b;
      const inset = outline.map(r => clip(clip(r,p => along(p)-left),p => end-along(p)));
      if (inset[0].length >= 3) steps.push([y, inset.filter(r => r.length >= 3).map(r => r.flat())]);
    }
  }
  return { faces, steps, ends };
}
