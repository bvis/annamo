import test from 'node:test';
import assert from 'node:assert/strict';
import { hipRoof } from '../src/buildings/hip.js';
import { CityBlocks, within } from '../src/buildings/blocks.js';

function home(r = [0,0, 12,0, 12,8, 0,8]) {
  const walls = [];
  for (let i=0; i<r.length; i+=2) walls.push([r[i], r[i+1], r[(i+2)%r.length], r[(i+3)%r.length], 0, 1]);
  return { n:1, h:4.6, ar:96, cx:6, cz:4, rings:[r], u:{walls} };
}

test('the ridge runs along the long axis in either winding', () => {
  for (const r of [undefined, [0,8, 12,8, 12,0, 0,0]]) {
    const {faces} = hipRoof(home(r));
    assert.equal(faces.length,4);
    for (const {ring,normal,height} of faces) {
      assert.ok(normal[1] > 0 && Math.abs(Math.hypot(...normal)-1)<1e-8);
      for (let i=0; i<ring.length; i+=2) {
        const x=ring[i], z=ring[i+1], y=height([x,z]);
        assert.ok(Math.abs(y-.42*Math.min(x,12-x,z,8-z))<1e-8);
        if (y>.01) assert.ok(z===4 && (x===4 || x===8));
      }
    }
  }
});

test('leave shared, incomplete, concave and special buildings alone', () => {
  for (const extra of [{pub:1},{use:0},{mark:[]},{n:3},{ar:300},{ar:32},{h:12},{rings:[...home().rings,[]]}])
    assert.equal(hipRoof({...home(),...extra}),undefined);
  for (const change of [u=>u.walls.pop(),u=>u.walls[0][5]=2,u=>u.walls[0][4]=1,u=>u.setback=[1]]) {
    const a=home(); change(a.u); assert.equal(hipRoof(a),undefined);
  }
  assert.equal(hipRoof(home([0,0, 12,0, 12,8, 7,6, 0,8])),undefined);
});

test('blocks rise towards the ridge in world coordinates', () => {
  const a=home(), u={rings:a.rings,base:20,top:5.5,roofSteps:hipRoof(a).steps};
  const blocks=new CityBlocks().of({W:{units:[u]},ox:400,oz:-400});
  for (const x of [.01,1,2,3,6]) {
    let y=-Infinity;
    blocks.near(x+400,-396,.1,b=>{if(within(b,x+400,-396)) y=Math.max(y,b.hi);});
    assert.ok(Math.abs(y-(25.5+.42*Math.min(x,4)))<.11);
  }
});
