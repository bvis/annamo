import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PARK,BEDS,FENCES} from '../cities/barcelona/drawings/gloriesPlan.js';

// The Parc de les Glòries is paths and beds with one great lawn, not one lawn with paths missing.
const read=n=>JSON.parse(fs.readFileSync(new URL(`../public/world/${n}.json`,import.meta.url)));
const tiles={...read('2_-3'),...read('2_-4')};
const ground=[];
for(const [key,t] of Object.entries(tiles)) {
  const [i,j]=key.split('_').map(v=>v*400);
  for(const [kind,rings] of t.green??[]) ground.push([kind,rings.map(run=>{ let x=0,z=0; const o=[]; for(let k=0;k<run.length;k+=2) { x+=run[k]; z+=run[k+1]; o.push([x/10+i,z/10+j]); } return o; })]);
}
const inside=(r,x,z)=>{ let c=false; for(let i=0,j=r.length-1;i<r.length;j=i++) if((r[i][1]>z)!==(r[j][1]>z) && x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0]) c=!c; return c; };
const at=(x,z)=>ground.filter(([,r])=>r.reduce((c,q)=>inside(q,x,z)?!c:c,false)).map(([k])=>k);

test('Each part of the park has the ground it has in the city',()=>{
  assert.deepEqual(at(2073,-2452),['grass']);           // the great lawn
  assert.ok(at(2167,-2373).includes('pavers'));         // the promenade of the Diagonal
  assert.deepEqual(at(2122,-2385),['earth']);           // under the canopy
  assert.deepEqual(at(2139,-2420),['bed']);             // a grove
  assert.ok(at(2232,-2421).includes('playground'));
  assert.ok(at(2128,-2529).includes('sand'));           // where dogs run
});

test('The ground knows every kind the park asks for',()=>{
  const src=fs.readFileSync(new URL('../src/street/ground.js',import.meta.url),'utf8');
  for(const k of ['pavers','smooth','band','bed','earth','gravel','rubberred','rubbergreen']) {
    assert.ok(ground.some(g=>g[0]===k),`no ${k} in the tiles`);
    assert.match(src,new RegExp(`KIND = .*\\b${k}: '${k}'.*LIFT = .*\\b${k}: \\.`));
  }
});

test('Every fenced lawn can be walked into, and beds stay in the park',()=>{
  const near=(x,z)=>FENCES.filter(f=>f[0]!=='low').some(([,l])=>{ for(let i=0;i+3<l.length;i+=2) { const [a,b,c,d]=l.slice(i,i+4), t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2||1))); if(Math.hypot(a+(c-a)*t-x,b+(d-b)*t-z)<1.2) return true; } return false; });
  for(const [x,z] of [[2039,-2476],[2031,-2406],[2053,-2387],[2092,-2404],[2120,-2468],[2079,-2519]]) assert.ok(!near(x,z),`the gate at ${x}, ${z} is shut`);
  const X=PARK.filter((_,i)=>i%2===0), Z=PARK.filter((_,i)=>i%2);
  for(const [,l] of BEDS) for(let i=0;i<l.length;i+=2) assert.ok(l[i]>Math.min(...X)-12 && l[i]<Math.max(...X)+12 && l[i+1]>Math.min(...Z)-12 && l[i+1]<Math.max(...Z)+12);
});
