import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {beside} from '../src/traffic/courtesy.js';

// Carrer de Sepúlveda between Villarroel and Urgell, as cities/barcelona/tools/sepulveda_street.py leaves it. s runs along the block, w across it.
const read=f=>JSON.parse(fs.readFileSync(new URL('../public/world/'+f,import.meta.url)));
const tile=read('-1_0.json')['-1_0'], R=Math.SQRT1_2, at=(x,z)=>[(z-(x-400))*R,(x-400+z)*R];
const here=([s,w])=>s>28&&s<101&&Math.abs(w)<8;
const start=e=>at(e[5][0]/10,e[5][1]/10);
const street=tile.edges.find(e=>e[4]==='Carrer de Sepúlveda'&&Math.abs(start(e)[0])<3);

test('The block has a bus lane on its odd side and ordinary cars know the lane beside it',()=>{
  assert.equal(street[6].length,3);
  assert.equal(street[7],2);
  assert.ok(street[6][2]>street[6][1]&&street[6][1]>street[6][0]);
  assert.equal(beside(2,3),1);
  assert.equal(beside(0,3),1);
  assert.equal(beside(0,1),0);
});

test('Nothing is parked in a lane of the block',()=>{
  const wide={hatch:1.9,suv:2,van:2.1,moto:1.9}; let n=0;
  for(const [k,rows] of Object.entries(tile.park)) for(const [x,z] of rows){
    const p=at(x/10,z/10); if(!here(p)) continue; n++;
    for(const o of street[6]) assert.ok(Math.abs(p[1]+o/10)>wide[k]/2+.9,`${k} at ${p.map(v=>v.toFixed(1))}`);
  }
  assert.ok(n>=6);
});

test('Its paint lies on the roadway',()=>{
  assert.ok(tile.paint.length>100);
  for(const [a,b,c,d,w,k] of tile.paint){
    assert.ok(w>0&&k>=0&&k<4);
    for(const [s,v] of [at(a/100,b/100),at(c/100,d/100)]) assert.ok(s>28&&s<101.5&&v>-5.25&&v<5,`${s.toFixed(1)}, ${v.toFixed(1)}`);
  }
  assert.equal(tile.dotted.length,20);
  assert.ok(tile.dotted.every(i=>i<tile.bars.length));
});

test('Every tree still has its species',()=>{
  const code=read('botany.json')['-1_0'];
  assert.equal(code.length,tile.trees.length);
  assert.ok([...code].filter(c=>c==='k').length>=11);
});
