import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {ownSide} from '../src/traffic/courtesy.js';

// tools/clear_lanes.py keeps the lanes free. Here the middle of each object is held against the lines the cars follow, seams between squares included.
const dir=new URL('../public/world/',import.meta.url), T=400, CELL=10, HALF=.95;
const tiles=readdirSync(dir).filter(f=>/^-?\d+_-?\d+\.json$/.test(f)).flatMap(f=>Object.entries(JSON.parse(readFileSync(new URL(f,dir)))));
const cells=new Map(), key=(x,z)=>Math.floor(x/CELL)*65536+Math.floor(z/CELL);
for(const [name,t] of tiles){
  const [i,j]=name.split('_').map(Number);
  for(const [,,one,w,,p,offsets,,ys] of t.edges??[]){
    if(ys) continue; // the Rondas run on another level
    const own=ownSide(offsets.map(v=>v/10),!one,w/10);
    for(const o of one?own:own.flatMap(v=>[v,-v])){
      let x=i*T+p[0]/10,z=j*T+p[1]/10;
      for(let k=2;k<p.length;k+=2){
        const dx=p[k]/10,dz=p[k+1]/10,l=Math.hypot(dx,dz); if(l<.05) continue;
        const s=[x-dz/l*o,z+dx/l*o,dx,dz,l*l], seen=new Set();
        for(let q=0;q<=l+4;q+=4){ const f=Math.min(1,q/l),a=s[0]+dx*f,b=s[1]+dz*f; for(const u of [-2,2]) for(const v of [-2,2]) seen.add(key(a+u,b+v)); }
        for(const c of seen) cells.has(c)?cells.get(c).push(s):cells.set(c,[s]);
        x+=dx; z+=dz;
      }
    }
  }
}
const inLane=(x,z)=>(cells.get(key(x,z))??[]).some(([a,b,dx,dz,l2])=>{ const t=((x-a)*dx+(z-b)*dz)/l2; return t>=0 && t<=1 && Math.hypot(x-a-dx*t,z-b-dz*t)<HALF; });
test('nothing on the street stands in a lane that cars drive in',()=>{
  let all=0; const found={};
  for(const [name,t] of tiles){
    const [i,j]=name.split('_').map(Number), see=(kind,x,z)=>{ all++; if(inLane(i*T+x/10,j*T+z/10)) (found[kind]??=[]).push([Math.round(i*T+x/10),Math.round(j*T+z/10)]); };
    for(const kind of ['signal','bus','flag','bins','rack','bench','fount','basket','table']) for(const [x,z] of t.things?.[kind]??[]) see(kind,x,z);
    for(const [x,z,a,,n] of t.things?.dock??[]) for(let k=0;k<n;k++) for(const out of [0,8]){ const s=(k-n/2)*7.2; see('dock',x+Math.cos(a)*s-Math.sin(a)*out,z+Math.sin(a)*s+Math.cos(a)*out); }
    for(const [x,z] of t.trees??[]) see('tree',x,z);
    for(const [x,z,,wall] of t.lamps??[]) if(!wall) see('lamp',x,z);
    for(const [x,z,kind] of t.signs??[]) if(kind===1 || kind===5) see('sign',x,z);
  }
  assert.ok(all>450000,`${all} looked at`); assert.deepEqual(found,{});
});
