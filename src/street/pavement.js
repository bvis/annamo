import { Drape, TILE } from '../shared/land.js';
export const F=3, SIDE=TILE*F;

/** Which third of a metre is pavement: rings filled row by row. */
export function fill(mask, rings) {
  let lo = 1e9, hi = -1e9; const E = []; for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const x0 = r[j] * F, y0 = r[j + 1] * F, x1 = r[i] * F, y1 = r[i + 1] * F; if (y0 === y1) continue; E.push(y0 < y1 ? [y0, y1, x0, (x1 - x0) / (y1 - y0)] : [y1, y0, x1, (x0 - x1) / (y0 - y1)]); lo = Math.min(lo, y0, y1); hi = Math.max(hi, y0, y1); }
  E.sort((a, b) => a[0] - b[0]); let on = [], k = 0; for (let y = Math.max(0, Math.floor(lo)); y < Math.min(SIDE, Math.ceil(hi)); y++) { const c = y + .5; while (k < E.length && E[k][0] <= c) on.push(E[k++]); on = on.filter(e => e[1] > c); const X = on.map(e => e[2] + (c - e[0]) * e[3]).sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) mask.fill(1, y * SIDE + Math.max(0, Math.round(X[i])), y * SIDE + Math.min(SIDE, Math.round(X[i + 1]))); }
}

export function preparePavement(ox,oz,raised) {
  const d=new Drape(ox,oz), mask=new Uint8Array(SIDE*SIDE);
  for(const polygon of raised){
    const rings=polygon.map(r=>{
      let x=0,z=0;
      return r.map((v,i)=>(i%2 ? z+=v : x+=v)*.1);
    });
    fill(mask,rings);
    d.poly(rings,.14);
  }
  if(!d.i.length) return {mask};
  const g=d.geo();
  return {mask,positions:g.attributes.position.array,normals:g.attributes.normal.array,indices:g.index.array};
}
