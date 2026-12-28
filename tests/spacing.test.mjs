import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { busGap, walkingPace } from '../src/traffic/spacing.js';

test('traffic yields to a bus ahead in the same lane only', () => {
  const car = {x:0,z:0,yaw:0};
  const gap = (x,z,yaw=0) => busGap(car,{x,z,yaw},4,1.8);
  assert.equal(gap(0,-20),10.2);
  assert.equal(gap(3,-20),Infinity);
  assert.equal(gap(0,20),Infinity);
  assert.equal(gap(0,-20,Math.PI),Infinity);
  assert.equal(gap(0,-20,Math.PI/2),Infinity);
  assert.ok(Math.abs(gap(3,-10,Math.PI/2)-5.55)<1e-6,'waits for a bus across its way');
  assert.equal(gap(9,-10,Math.PI/2),Infinity,'which has passed');
  car.yaw = Math.PI/2;
  assert.equal(gap(-20,0,Math.PI/2),10.2);
});

test('pedestrians shorten their stride for an approaching rider', () => {
  const walker = {x:0,z:0,v:1,yaw:0};
  const rider = {x:-3,z:-.5,v:6,yaw:Math.PI/2};
  assert.ok(walkingPace(walker,rider)<.5);
  assert.equal(walkingPace(walker,{...rider,x:3}),1);
  assert.equal(walkingPace(walker,{...rider,z:-4}),1);
});

test('corrected buildings have closed upper walls and unchanged street edges', () => {
  for (const [file,tile,id,floors,fronts] of [
    ['0_0','0_0',3870224,6,1],['0_-7','1_-13',3386920,6,5],['1_-3','2_-5',7178352,5,1]
  ]) {
    const data=JSON.parse(readFileSync(new URL('../public/world/'+file+'.json',import.meta.url)));
    const [h,n,,,,,rings,walls]=data[tile].units.find(u=>u[2]===id);
    assert.equal(n,floors);
    assert.equal(h,46+32*(n-1));
    let x=0,z=0;
    const ring=[];
    for(let i=0;i<rings[0].length;i+=2) ring.push([x+=rings[0][i],z+=rings[0][i+1]]);
    const sides=new Set(ring.map((p,i)=>[...ring[(i+1)%ring.length],...p].join()));
    [x,z]=walls;
    let count=0;
    for(let k=2;k<walls.length;) {
      if(walls[k]===9999) { x=walls[k+1]; z=walls[k+2]; k+=3; continue; }
      const [dx,dz,base,kind]=walls.slice(k,k+4);
      assert.ok(sides.delete([x,z,x+dx,z+dz].join()));
      if(kind===0) { count++; assert.equal(base,0); }
      else { assert.equal(kind,3); assert.equal(base,46); }
      x+=dx; z+=dz; k+=4;
    }
    assert.equal(count,fronts);
    assert.equal(sides.size,0);
  }
});
