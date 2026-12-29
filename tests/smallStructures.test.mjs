import test from 'node:test';
import assert from 'node:assert/strict';
import {postsUnder} from '../src/shared/posts.js';
import { placed, squares, square } from './support.mjs';
import { inside } from '../src/shared/ring.js';

test('houses show their walls to the street, not their backs',()=>{
  const back=[]; let seen=0;
  for(const [key,t] of squares()) for(const [,,b,,,,rings,c] of t.units??[]) {
      const R=rings.map(r=>placed(r)); let x=c[0],z=c[1],good=0,bad=0;
      for(let i=2;i<c.length;) {
        if(c[i]===9999) { x=c[i+1]; z=c[i+2]; i+=3; continue; }
        const dx=c[i],dz=c[i+1],l=Math.hypot(dx,dz); // decimetres; a drawn wall has the house on its inner side
        if(l>8) { const at=s=>R.every((r,k)=>inside(r,x+dx/2-dz/l*s,z+dz/2+dx/l*s)===!k); if(at(2)) good+=l; else if(at(-2)) bad+=l; }
        x+=dx; z+=dz; i+=4;
      }
      seen++; if(bad>200 && bad>good) back.push(`${key} ${b}`);
    }
  assert.ok(seen>200000); assert.deepEqual(back,[]);
});

test('the bare walls on La Rambla by Portal de Santa Madrona are gone',()=>{
  const {units}=square(3,1);
  assert.ok(!units.some(u=>u[2]===20001712));
});

test('posts stand under the roof, and none in its opening',()=>{
  const outer=[0,0,20,0,20,12,0,12], hole=[6,3,14,3,14,9,6,9], {spots}=postsUnder([outer,hole]);
  assert.ok(spots.length>=4);
  for(const [x,z] of spots) assert.ok(inside(outer,x,z) && !inside(hole,x,z));
  assert.ok(postsUnder([[0,4,4,0,12,0,16,4,12,8,4,8]]).spots.length>=3);
  assert.equal(postsUnder([[0,0,1.5,0,1.5,1.5,0,1.5]]).spots.length,1);
});
