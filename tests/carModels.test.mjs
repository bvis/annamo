import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PLATES} from '../src/traffic/carSeats.js';
import {open,close,kind} from '../tools/assets/models/polish.mjs';
import {FIXES} from '../tools/assets/models/fixes.mjs';

const load=name=>JSON.parse(readFileSync(new URL(`../public/models/${name}.json`,import.meta.url)));
test('Every mended car keeps its outline, its weight and its lamps',()=>{
  assert.ok(Object.keys(FIXES).every(n=>PLATES[n]));
  for(const name of Object.keys(PLATES)){
    const d=load(name), limit=[12500,4700,3200];
    d.lods.forEach(([q],level)=>{
      const g=open(q,d.fine); assert.ok(q.t<limit[level],`${name} ${level}: ${q.t} triangles`);
      // Nothing sticks out like a spike: every corner stays in the box of the car, mirrors and antenna included.
      for(const [x,y,z] of g.spots) assert.ok(Math.abs(x)<d.w/2+.02 && Math.abs(z)<d.l/2+.04 && y>-.02 && y<d.h+.02,`${name} ${level}: ${x},${y},${z}`);
      if(level<2 && FIXES[name]) for(const lamp of [4,5]) assert.ok(g.tris.some(t=>g.corners[t[0]].m[3]===lamp),`${name} ${level} lacks lamp ${lamp}`);
    });
  }
});
test('Paint is shaded the way its faces look',()=>{
  for(const name of Object.keys(FIXES)){
    const d=load(name), g=open(d.lods[0][0],d.fine); let all=0,off=0;
    for(const t of g.tris){ if(kind(g.corners[t[0]].m)!=='paint') continue;
      const [a,b,c]=t.map(k=>g.spots[g.corners[k].at]), u=b.map((v,i)=>v-a[i]), w=c.map((v,i)=>v-a[i]), n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]], area=Math.hypot(...n); if(!area) continue;
      const m=[0,1,2].map(i=>t.reduce((s,k)=>s+g.corners[k].n[i],0)), l=Math.hypot(...m)||1, dot=Math.abs(n.reduce((s,v,i)=>s+v*m[i],0))/area/l;
      all+=area; if(dot<.8) off+=area; }
    assert.ok(off/all<.08,`${name}: ${off/all}`);
  }
});
test('A model survives being opened and closed',()=>{
  const d=load('quatre'), a=open(d.lods[1][0],d.fine), q=close(a,d.fine), b=open(q,d.fine);
  assert.equal(q.t,a.tris.length); assert.equal(b.tris.length,a.tris.length);
});
