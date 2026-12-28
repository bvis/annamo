import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {storeys,bayOf} from '../src/buildings/footing.js';
import {standing,holds,pieceOf} from '../src/landmarks/hallWalls.js';
import {eaves,CHURCH} from '../src/buildings/places.js';

test('a ground floor starts at the pavement and leaves room for a door, on any slope',()=>{
  for(const top of [3,4.6,7.8,11,14.2,20.6,39.8]) for(let at=-9;at<=top-3.2;at+=.1) {
    const {base,floors}=storeys(top,at,3.2);
    assert.ok(base<=top+1e-9 && floors>=0);
    assert.ok(base-at>=2.6 && bayOf(base,at),`${top} at ${at.toFixed(1)}: ${base}`);
    assert.equal(floors>0,top-base>=1);
    const bay=bayOf(base,at); assert.ok(bay.y===at && bay.top<=base && bay.top-bay.y<=5.4+1e-9);
  }
});
test('on flat ground nothing changes',()=>{
  assert.deepEqual(storeys(17.4,.14,3.2),{base:4.6,floors:4});
  assert.deepEqual(storeys(4.6,.14,3.2),{base:4.6,floors:0});
});
test('a wall over a roof shows its windows whole or not at all',()=>{
  const cut={sill:.43,head:.84};
  assert.equal(pieceOf(7,12,cut),.43); assert.equal(pieceOf(10.5,12,cut),.875); assert.equal(pieceOf(3,12,cut),.25);
  assert.equal(pieceOf(4.8,10,{sill:.67,head:.93,low:true}),.67);
});

const dir=new URL('../public/world/',import.meta.url), json=f=>JSON.parse(readFileSync(new URL(f,dir)));
const run=(r,ox,oz)=>{ const o=[]; let x=ox*10,z=oz*10; for(let i=0;i<r.length;i+=2) o.push([(x+=r[i])/10,(z+=r[i+1])/10]); return o; };
test('no church or market has a hole in its walls',()=>{
  const places=json('places.json'); let halls=0,walls=0; const open=[];
  for(const f of readdirSync(dir).filter(f=>/^-?\d+_-?\d+\.json$/.test(f))) for(const [key,t] of Object.entries(json(f))) {
    const [ox,oz]=key.split('_').map(v=>v*400);
    for(const h of places[key]?.[2]??[]) {
      const units=(t.units??[]).filter(u=>u[2]===h[0]).map(([hi,,,,base,,rings,c])=>{
        const W=[]; let x=c[0],z=c[1]; for(let i=2;i<c.length;) { if(c[i]===9999) { x=c[i+1]; z=c[i+2]; i+=3; continue; } W.push([x/10+ox,z/10+oz,(x+c[i])/10+ox,(z+c[i+1])/10+oz,c[i+2]/10,c[i+3]]); x+=c[i]; z+=c[i+1]; i+=4; }
        const [ring,...holes]=rings.map(r=>run(r,ox,oz)); return {h:hi/10,base:base/10,ring,holes,walls:W}; });
      if(!units.length) continue; halls++;
      const area=u=>Math.abs(u.ring.reduce((a,p,i)=>{ const q=u.ring[(i+1)%u.ring.length]; return a+p[0]*q[1]-q[0]*p[1]; },0)/2);
      const main=units.reduce((a,u)=>area(u)>area(a)?u:a), E=eaves({kind:h[1],W:h[7]},main.h);
      const T=u=>h[1]===CHURCH ? u===main ? E : Math.min(Math.max(u.h,5),E) : Math.max(7.6,Math.min(u.h,12));
      for(const u of units) {
        const S=standing(u,units,T); walls+=S.length;
        if(T(u)<u.h+.3) continue; // as high as on the map, whose walls are checked by tools/restand.py
        for(const [i,a] of u.ring.entries()) {
          const b=u.ring[(i+1)%u.ring.length], l=Math.hypot(b[0]-a[0],b[1]-a[1]); if(l<2) continue;
          const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,nx=(b[1]-a[1])/l*.35,nz=-(b[0]-a[0])/l*.35, k=holds(u,x+nx,z+nz)?-1:1;
          if(units.some(v=>v!==u && holds(v,x+nx*k,z+nz*k) && T(v)+v.base>T(u)+u.base-.4)) continue;
          if(!S.some(([p,q,s,w])=>{ const m=Math.hypot(s-p,w-q),d=((x-p)*(s-p)+(z-q)*(w-q))/m; return d>-.2 && d<m+.2 && Math.abs((x-p)*(w-q)-(z-q)*(s-p))/m<.3; })) open.push(`${key} ${h[0]} at ${x.toFixed(1)},${z.toFixed(1)}`);
        }
      }
    }
  }
  assert.ok(halls>130 && walls>1000); assert.deepEqual(open,[]);
});
