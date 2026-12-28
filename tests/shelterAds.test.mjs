import test from 'node:test';
import assert from 'node:assert/strict';
import {shelterFaces} from '../src/street/shelterAds.js';
import {fittings} from '../src/buildings/signStyle.js';

test('shelter posters face outwards, differ on each side and stay tied to world coordinates',()=>{
  const campaigns=new Set();
  for(let i=0;i<400;i++) {
    const yaw=i*.3, row=[i,5,20,yaw,1];
    const pair=shelterFaces([row],-400,0);
    const same=shelterFaces([[i-400,5,20,yaw,1]],0,0);
    assert.deepEqual(pair.map(f=>f.slice(6)),same.map(f=>f.slice(6)));
    assert.notDeepEqual(pair[0].slice(6),pair[1].slice(6));
    for(const [x,y,z,angle,w,h,l,b,r,t] of pair) {
      assert.ok(Math.abs((x-i+1.83*Math.cos(yaw))*Math.sin(angle)+(z-20-1.83*Math.sin(yaw))*Math.cos(angle)-.062)<1e-8);
      assert.ok(l>0 && r<1 && b>0 && t<1 && l<r && b<t);
      campaigns.add([l,b].join());
    }
  }
  assert.equal(campaigns.size,30);
});
test('most sign fixtures light up, some project and none conflict with pharmacy crosses',()=>{
  const signs=Array.from({length:16000},(_,i)=>fittings(i%26,i));
  const lit=signs.filter(s=>s.lit).length/signs.length;
  assert.ok(lit>.6 && lit<.72);
  for(const kind of ['framed','rails','blade','cabinet']) assert.ok(signs.some(s=>s[kind]));
  assert.ok(signs.every((s,i)=>i%26!==5 || !s.blade));
});
