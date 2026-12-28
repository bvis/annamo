import {test} from 'node:test';
import assert from 'node:assert/strict';
const kit=await import('../src/street/streetFurniture.js');

test('street furniture is grounded, finite and within the instancing budget',()=>{
  for(const name of ['parkSeat','shelter','parasol','terminal','dock','fountain']){
    const g=kit[name]();
    g.computeBoundingBox();
    assert.ok(Math.abs(g.boundingBox.min.y)<.005,name);
    assert.ok(g.attributes.position.count/3<1500,name);
    for(const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite),name);
  }
  const p=kit.parkSeat().attributes.position;
  assert.ok(Array.from({length:p.count},(_,i)=>p.getY(i)).some(y=>Math.abs(y-.47)<.0001));
});
test('signal hoods stay above the lens centre and project forward',()=>{
  for(const y of [2.18,2.43,2.68,2.95,3.22]){
    const [g]=kit.visors([y]);
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y>=y-.001);
    assert.ok(g.boundingBox.max.z>.3);
  }
});
