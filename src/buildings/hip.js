// Keep the part of a convex polygon on the positive side of a line.
function clip(points, distance) {
  const out = [];
  let a = points.at(-1);
  for (const b of points) {
    const da = distance(a), db = distance(b);
    if (da * db < 0) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
    if (db >= 0) out.push(b);
    a = b;
  }
  return out;
}

// A guess from the footprint. A missing wall can mean a neighbour shares it.
export function hipRoof({ u, n, h, ar, rings, pub, use, mark, cx, cz }) {
  if (pub || use !== undefined || mark || u.setback || n < 1 || n > 2 || h < 3 || h > 9 ||
      ar < 55 || ar > 260 || rings.length !== 1) return;
  const r = rings[0], points = [], edges = [];
  if (r.length < 8 || r.length > 20 || u.walls.length !== r.length / 2) return;
  for (let i = 0; i < r.length; i += 2) {
    const x = r[i], z = r[i+1], j = (i+2) % r.length, X = r[j], Z = r[j+1];
    if (!u.walls.some(([a,b,c,d,lo,k]) => lo === 0 && k < 2 &&
      ((a === X && b === Z && c === x && d === z) || (a === x && b === z && c === X && d === Z)))) return;
    const dx = X-x, dz = Z-z, len = Math.hypot(dx,dz);
    if (len < .5) return;
    const sign = Math.sign(dx*(cz-z) - dz*(cx-x)), nx = -sign*dz/len, nz = sign*dx/len;
    points.push([x,z]);
    edges.push({ nx, nz, distance: ([a,b]) => nx*(a-x) + nz*(b-z) });
  }
  // Reject concave, collinear and very narrow footprints.
  for (const e of edges) {
    if (e.distance([cx,cz]) < 2.4 || points.filter(p => e.distance(p) < .001).length !== 2) return;
  }

  // Each plane rises from its eave until another eave is closer.
  const pitch = .42, faces = [], steps = [];
  let rise = 0;
  for (const e of edges) {
    let face = points;
    for (const other of edges) if (other !== e) face = clip(face, p => other.distance(p) - e.distance(p));
    const height = p => pitch * e.distance(p);
    rise = Math.max(rise, ...face.map(height));
    const scale = 1 / Math.hypot(1,pitch);
    faces.push({ ring: face.flat(), height, normal: [-pitch*e.nx*scale, scale, -pitch*e.nz*scale] });
  }
  // Rooftop movement uses horizontal blocks. Approximate the slope in short steps.
  for (let y = .2; y - .1 < rise; y += .2) {
    let inset = points;
    for (const e of edges) inset = clip(inset, p => e.distance(p) - (y-.1)/pitch);
    if (inset.length >= 3) steps.push([y, inset.flat()]);
  }
  return { faces, steps };
}
