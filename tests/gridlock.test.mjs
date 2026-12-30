import test from 'node:test';
import assert from 'node:assert/strict';
import {ring,unlock,RING,GO} from '../src/traffic/gridlock.js';
import {waitedFor} from '../src/traffic/busDrive.js';

test('Waiting that comes back to its start is a ring, waiting that ends somewhere is not',()=>{
  const a={},b={},c={},tail={by:a};
  a.by=b; b.by=c;
  assert.equal(ring(tail),null,'c waits for no vehicle: the light, say');
  c.by=a;
  assert.deepEqual(ring(tail),[a,b,c]);
});

test('A ring that lasts lets one go, the one that another body holds rather than the queue',()=>{
  const a={},b={touching:true},tail={by:a};
  a.by=b; b.by=a;
  const all=[tail,a,b];
  unlock(all,RING/2);
  assert.ok(!b.unlock,'not at once');
  unlock(all,RING/2);
  assert.equal(b.unlock,GO);
  assert.ok(!a.unlock && !tail.unlock,'one is enough');
  unlock(all,1);
  assert.equal(b.unlock,GO-1);
  assert.ok(!a.unlock);
});

test('A bus sees who waits behind it',()=>{
  const bus={x:0,z:0,yaw:0,v:0}, car={x:0,z:12,yaw:0,v:0};
  assert.ok(waitedFor(bus,[bus,car]));
  assert.ok(!waitedFor(bus,[{...car,v:6}]),'rolling');
  assert.ok(!waitedFor(bus,[{...car,z:-12}]),'ahead');
  assert.ok(!waitedFor(bus,[{...car,x:3.5}]),'in the next lane');
});
