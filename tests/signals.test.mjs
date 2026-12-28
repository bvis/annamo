import test from 'node:test';
import assert from 'node:assert/strict';
import {side,signals,beat,flash,BRAKE,LEFT,RIGHT} from '../src/traffic/signals.js';

test('Turn signals show the side a vehicle turns to',()=>{
  // North is -z. From north, east lies right and west lies left.
  assert.equal(side(0,-1,1,0),1);
  assert.equal(side(0,-1,-1,0),-1);
  assert.equal(side(1,0,0,1),1);
  assert.equal(side(0,-1,.1,-.99),0);
});

test('Brake lights follow slowing and standing without flicker',()=>{
  const c={v:8};
  assert.equal(signals(c,8,1/60),0);
  c.v=7.95; assert.equal(signals(c,8,1/60,1),BRAKE|RIGHT);
  assert.ok(signals(c,7.95,1/60)&BRAKE);
  for(let i=0;i<30;i++) signals(c,7.95,1/60);
  assert.equal(signals(c,7.95,1/60,-1),LEFT);
  c.v=0; assert.ok(signals(c,0,1/60)&BRAKE);
  assert.ok(signals(c,0,0)&BRAKE);
});

test('Indicators flash on and off',()=>{
  const seen=new Set();
  for(let t=0;t<2;t+=.05){ beat(t); seen.add(flash.value); }
  assert.deepEqual([...seen].sort(),[0,1]);
});
