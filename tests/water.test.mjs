import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const {SWELL,fanGeometry,level,offshore,ripples,throwJet} = await import('../src/nature/water.js');

const W=new URL('../public/world/',import.meta.url), tiles={};
for(const f of readdirSync(W)) if(/^-?\d+_-?\d+\.json$/.test(f)) Object.assign(tiles,JSON.parse(readFileSync(new URL(f,W))));
const water=JSON.parse(readFileSync(new URL('water.json',W)));
const ring=r=>{ const o=[]; let x=0,z=0; for(let i=0;i<r.length;i+=2) o.push([x+=r[i],z+=r[i+1]]); return o; };
const inside=(R,x,z)=>{ let c=false; for(let i=0,j=R.length-1;i<R.length;j=i++) if((R[i][1]>z)!==(R[j][1]>z)&&x<(R[j][0]-R[i][0])*(z-R[i][1])/(R[j][1]-R[i][1])+R[i][0]) c=!c; return c; };

test('every pond has a kind, in the order of its tile',()=>{
  for(const [k,t] of Object.entries(tiles)) assert.equal(water[k]?.k?.length ?? 0,t.pond?.length ?? 0,`tile ${k}: run tools/water.py again`);
});
test('jets rise from water, and most basins of the city play',()=>{
  let jets=0,dry=0;
  for(const [k,e] of Object.entries(water)) for(const [x,z] of e.j ?? []) {
    jets++;
    const wet=tiles[k].pond?.some(([p])=>inside(ring(p[0]),x,z)) || e.b?.some(([a,b,r])=>Math.hypot(a-x,b-z)<r);
    if(!wet) dry++;
  }
  assert.ok(jets>1500,`${jets} jets`); assert.ok(dry<jets*.02,`${dry} of ${jets} jets stand on dry ground`);
});
test('no lawn lies over the lake of the Ciutadella',()=>{
  const t=tiles['5_-2'], [x,z]=[(2190-2000)*10,(-700+800)*10];
  assert.ok(t.pond.some(([p])=>inside(ring(p[0]),x,z)));
  assert.ok(!t.green.some(([,p])=>inside(ring(p[0]),x,z)&&!p.slice(1).some(h=>inside(ring(h),x,z))));
});
test('a basin stands level between its floor and its rim, or gives way to the slope',()=>{
  const r=[0,0,10,0,10,10,0,10], y=level(r,x=>5+x*.06);
  for(const x of [0,10]) assert.ok(y>5+x*.06-.3 && y<5+x*.06+.5);
  assert.equal(level(r,x=>x*.1),null);
});
test('a jet reaches its height and comes down where it should',()=>{
  const rows=[]; throwJet(rows,0,0,0,4,3,0,0,1,7);
  const drops=rows.filter(r=>r[2][0]===0); assert.ok(drops.length>50);
  const top=Math.max(...drops.map(([,b])=>b[1]**2/19.62)); assert.ok(top>3.6&&top<4.05);
  const x=drops.reduce((s,[,b])=>s+b[0]*b[3],0)/drops.length; assert.ok(Math.abs(x-3)<.5);
  for(const [,b] of drops) assert.ok(Math.abs(b[1]*b[3]-4.905*b[3]**2)<.6);
});
test('the fan of waves is fine near the eye, whole, and turned up',()=>{
  const g=fanGeometry(180,72,2.4,1.075), p=g.attributes.position, I=g.index.array;
  for(let i=0;i<I.length;i+=3){ const [a,b,c]=[I[i],I[i+1],I[i+2]], up=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a)); assert.ok(up>0); }
  assert.ok(I.length/3<10000,'light enough for a phone');
});
test('ripples are balanced, so that still water does not lean',()=>{
  const d=ripples(64).image.data; for(const k of [0,1,3]){ let s=0; for(let i=k;i<d.length;i+=4) s+=d[i]; assert.ok(Math.abs(s/(d.length/4)-127.5)<2); }
  assert.ok(SWELL.every(w=>w.x>0||w.z>0)); assert.equal(offshore(0,0,null),-15);
});
