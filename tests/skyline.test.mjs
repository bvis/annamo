import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {GONE,gone,GLORIES,ARTS,MAPFRE,FISH,JORDI,VELA} from '../cities/barcelona/drawings/skylinePlan.js';
import {unseen} from '../cities/barcelona/drawings/ridgePlan.js';

// The skyline is drawn once for the whole city. The map's own blocks must give way to it, up close and from afar.
const dir=new URL('../public/world/',import.meta.url), near=[], far=[];
const middle=(run,k,ox,oz)=>{ let x=0,z=0,a=0,b=0; const n=run.length/2; for(let i=0;i<run.length;i+=2) { x+=run[i]; z+=run[i+1]; a+=x; b+=z; } return [a*k/n+ox,b*k/n+oz]; };
for(const f of fs.readdirSync(dir)) {
  if(!/^(far-)?-?\d+_-?\d+\.json$/.test(f)) continue;
  for(const [key,t] of Object.entries(JSON.parse(fs.readFileSync(new URL(f,dir))))) {
    const [i,j]=key.split('_').map(v=>v*400);
    if(f.startsWith('far-')) for(const [h,run] of t) far.push([...middle(run,.5,i,j),h*.5]);
    else for(const u of t.units??[]) near.push([...middle(u[6][0],.1,i,j),u[0]/10,u[2]]);
  }
}
const spots=[GLORIES,ARTS,MAPFRE,FISH,JORDI,[(VELA.north[0][0]+VELA.south[1][0])/2,1500]];

test('Every drawn landmark replaces a block that the map still has',()=>{
  for(const [x,z,r,low,b] of GONE) assert.ok(near.some(u=>u[3]===b && u[2]>low && Math.hypot(u[0]-x,u[1]-z)<r),`${b} is missing`);
});

test('Nothing else is left out near or far',()=>{
  const ids=new Set(GONE.map(g=>g[4]));
  for(const [x,z,h,b] of near) if(gone(x,z,h) && !unseen(x,z)) assert.ok(ids.has(b),`${b} at ${x|0}, ${z|0} would vanish`);
});

test('No tall block stands in the place of a drawing seen from afar',()=>{
  for(const [x,z] of spots) for(const [X,Z,h] of [...near,...far]) if(h>60 && Math.hypot(X-x,Z-z)<40) assert.ok(gone(X,Z,h),`a block of ${h} m at ${X|0}, ${Z|0}`);
});
