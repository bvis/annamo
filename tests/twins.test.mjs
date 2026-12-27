import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const dir=new URL('../public/world/',import.meta.url);
const tiles=readdirSync(dir).filter(f=>/^-?\d+_-?\d+\.json$/.test(f)).flatMap(f=>Object.entries(JSON.parse(readFileSync(new URL(f,dir)))));
const run=r=>{ let x=0,z=0; return r.map((v,i)=>i%2 ? z+=v : x+=v); };
const inside=(r,x,z)=>{ let c=false; for(let i=0,j=r.length-2;i<r.length;j=i,i+=2) if((r[i+1]>z)!==(r[j+1]>z) && x<(r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) c=!c; return c; };

test('no wall stands twice in the same place, which would flicker',()=>{
  // corner to corner, in decimetres of the whole city: two tiles may not both have it
  const seen=new Map(), twice=[]; let walls=0;
  for(const [key,t] of tiles) {
    const [ox,oz]=key.split('_').map(v=>v*4000);
    (t.units??[]).forEach(([h,,b,,base,,,c],n)=>{
      let x=c[0]+ox,z=c[1]+oz;
      for(let i=2;i<c.length;) {
        if(c[i]===9999) { x=c[i+1]+ox; z=c[i+2]+oz; i+=3; continue; }
        const X=x+c[i],Z=z+c[i+1],lo=base+c[i+2],id=[x,z,X,Z].join();
        if(Math.hypot(X-x,Z-z)>10) for(const [top,foot,who] of seen.get(id)??[]) if(Math.min(top,base+h)-Math.max(foot,lo)>5) twice.push(`${key} ${b} and ${who}`);
        if(!seen.has(id)) seen.set(id,[]);
        seen.get(id).push([base+h,lo,`${key} ${b} (${n})`]); walls++; x=X; z=Z; i+=4;
      }
    });
  }
  assert.ok(walls>1e6); assert.deepEqual(twice,[]);
});

test('a set-back top floor stands on its own house',()=>{
  let n=0;
  for(const [key,t] of tiles) for(const [i,[,...r]] of Object.entries(t.setbacks??{})) {
    const x=(r[0]+r[2]+r[4]+r[6])/4,z=(r[1]+r[3]+r[5]+r[7])/4;
    n++; assert.ok(t.units[i] && inside(run(t.units[i][6][0]),x,z),`${key} ${i}`);
  }
  assert.ok(n>100);
});
