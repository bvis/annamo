import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compose,dress,PERSIANAS,CANVAS,runsOf} from '../src/buildings/fronts.js';
import {calm,setSeen,styleOf} from '../src/buildings/quarters.js';
import {agesSeen,setAges} from '../src/buildings/ages.js';

const looks=[];
for(const open of 'daowWgsDGARPU') for(const balc of 'icsSrmn') for(const trib of [0,1,3]) for(const stuff of [0,1,2])
  looks.push({open,balc,trib,stuff,old:'daoDGA'.includes(open)});
const each=f=>{ for(let b=1;b<60;b++) for(const L of looks) { const bays=1+b%9, floors=1+b%7, period=b%8-1; f(compose(b*97,L,bays,floors,period),L,bays,floors,period,b*97); } };

test('the openings of a front cover every bay of every floor once',()=>each((o,L,bays,floors)=>{
  const seen=Array(bays*floors).fill(0);
  for(const [a,e,f,g,open] of o.rects) { assert.match(open,/^[daowWgsDGARPU]$/); for(let j=a;j<e;j++) for(let k=f;k<g;k++) seen[k*bays+j]++; }
  assert.ok(seen.every(n=>n===1));
}));

test('balconies stay on the front, apart from each other and clear of glazed bays',()=>each((o,L,bays,floors)=>{
  assert.equal(o.balconies.length,floors); const tall=L.trib>1?Math.min(L.trib,floors):Math.max(1,floors-1);
  o.balconies.forEach((l,f)=>{ let end=0; for(const [a,e,k,deep] of l) { assert.ok(a>=end&&e>a&&e<=bays); end=e; assert.match(k,/^[icsSrmu]$/); assert.ok(deep>0&&deep<=1);
    if(f<tall) for(const j of o.glazed) assert.ok(j<a||j>=e); } });
  if(L.balc==='n') assert.ok(o.balconies.every(l=>!l.length));
}));

test('fronts are symmetrical',()=>each((o,L,bays)=>{
  if(L.trib||'m'.includes(L.balc)) return;
  for(const l of o.balconies) assert.deepEqual(l.map(q=>[q[0],q[1]]),l.map(q=>[bays-q[1],bays-q[0]]).reverse());
}));

test('a house read from a photograph keeps its openings and balconies',()=>each((_,L,bays,floors,period,b)=>{
  const o=compose(b,{...L,known:true},bays,floors,period);
  assert.deepEqual(o.rects,[[0,bays,0,floors,L.open]]);
  if('cSr'.includes(L.balc)&&!L.trib) assert.ok(o.balconies.every(l=>l.length===1&&l[0][0]===0&&l[0][1]===bays));
  if(L.balc==='i'&&!L.trib) assert.ok(o.balconies.every(l=>l.length===bays&&l.every(q=>q[2]==='i'&&q[3]===1)));
}));

test('one house is always composed alike, and has one color of awning at most',()=>each((o,L,bays,floors,period,b)=>{
  assert.deepEqual(o,compose(b,L,bays,floors,period)); assert.ok(o.canvas===null||CANVAS.includes(o.canvas)); if(L.old) assert.equal(o.canvas,null);
}));

test('neighbours of one look differ in their composition',()=>{
  const kinds=new Set(); for(let b=1;b<200;b++) kinds.add(JSON.stringify(compose(b,{open:'d',balc:'i',trib:0,stuff:0,old:true},5,6,1)));
  assert.ok(kinds.size>30,String(kinds.size)); assert.deepEqual(runsOf([1,1,0,1]),[[0,2,1],[2,3,0],[3,4,1]]);
});

test('away from the photographs a house takes the calmed color of a photographed one',()=>{
  const read=n=>JSON.parse(fs.readFileSync(new URL('../public/world/'+n+'.json',import.meta.url))), seen=read('facades'); setAges(read('ages')); setSeen(seen,agesSeen(seen));
  const real=new Set(Object.values(seen).map(s=>calm(s[5]))); let hit=0; for(let b=1;b<=400;b++) if(real.has(styleOf(b,-9e3,9e3,6,'la Dreta de l’Eixample',1905)[0][5])) hit++;
  setSeen({}); setAges({}); assert.equal(hit,400); assert.equal(calm('#b5b996'),null); assert.equal(calm('#808080'),'#808080');
});

test("a city's own rules cover every bay once, step out through doors and stay symmetrical",async()=>{
  const {readdirSync}=fs;
  for(const id of readdirSync(new URL('../cities',import.meta.url))) {
    const {FRONTS}=await import(`../cities/${id}/facts.js`); if(!FRONTS) continue; let middle=0;
    for(let b=1;b<200;b++) for(const L of looks) { if(!L.old||L.trib) continue; const bays=1+b%9, floors=1+b%7, o=compose(b*97,L,bays,floors,1,FRONTS), at={};
      for(const [a,e,f,g,k] of o.rects) for(let j=a;j<e;j++) for(let i=f;i<g;i++) { assert.ok(!at[i+','+j]); assert.match(k,/^[daowWgsDGARPU]$/); at[i+','+j]=k; }
      assert.equal(Object.keys(at).length,bays*floors); assert.equal(o.balconies.length,floors);
      if(FRONTS.floors[L.open]) o.balconies.forEach((l,f)=>l.forEach(([a,e])=>{ for(let j=a;j<e;j++) assert.ok('dD'.includes(at[f+','+j])); }));
      if(L.balc==='n') { for(const l of o.balconies) assert.deepEqual(l.map(q=>[q[0],q[1]]),l.map(q=>[bays-q[1],bays-q[0]]).reverse()); middle+=o.balconies[0].length; } }
    assert.ok(middle>20);
  }
});

test('what a house adds to its front is its own, and a photographed house adds nothing',()=>{
  const rates={surround:.38,sgraffito:.2,persiana:.4}, look={old:true,stuff:0}, seen={surround:0,sgraffito:0,persiana:0};
  for(let b=1;b<1000;b++) { const o=dress(b,look,1,rates); assert.deepEqual(o,dress(b,look,1,rates)); assert.ok(o.persiana===null||PERSIANAS.includes(o.persiana));
    for(const k in seen) seen[k]+=o[k]?1:0;
    assert.deepEqual(dress(b,{...look,known:true},1,rates),{surround:false,sgraffito:false,persiana:null});
    assert.equal(dress(b,{old:false,stuff:0},5,rates).persiana,null); assert.equal(dress(b,{old:true,stuff:1},1,rates).sgraffito,false); }
  for(const k in seen) assert.ok(seen[k]>100&&seen[k]<600,k+' '+seen[k]);
});
