import test from 'node:test';
import assert from 'node:assert/strict';
import {overlap,Bodies,meets,clearway,insist,tramDanger} from '../src/traffic/solid.js';
import {setRails,walksRails} from '../src/transit/stands.js';

const car=(x,z,yaw=0)=>({x,z,y:0,yaw,half:2,w:1.8});

test('Boxes overlap by their own length and width, whichever way they face',()=>{
  assert.ok(!overlap(car(0,0),car(2,0)),'side by side');
  assert.ok(overlap(car(0,0),car(2,0,Math.PI/2)),'one across the flank of the other');
  assert.ok(!overlap(car(0,0),car(0,4.2)),'nose to tail');
  assert.ok(overlap(car(0,0),car(0,3.8)));
});

test('A vehicle stops short of what is in its way, and may draw away from what it touches',()=>{
  const now=car(0,0), ahead=car(0,-10);
  const free=clearway(now,d=>car(0,-d),[ahead],12);
  assert.ok(free>4 && free<6,'free for '+free);
  assert.equal(clearway(now,d=>car(0,-d),[car(5,-10)],12),Infinity);
  assert.ok(meets(car(0,0),car(0,-.5),car(0,-3)),'closer still');
  assert.ok(!meets(car(0,0),car(0,.5),car(0,-3)),'backing off');
});

test('Bodies are found near by, on the same level, and never their own',()=>{
  const all=new Bodies(), bus={}, front={...car(0,0),owner:bus}, rear={...car(0,5),owner:bus}, other=car(3,3), bridge={...car(1,1),y:8};
  [front,rear,other,bridge].forEach(b=>all.add(b));
  assert.deepEqual(all.near(0,0,0,20,bus),[other]);
});

test('A driver noses through only after a long wait',()=>{
  const c={x:0,z:0}, me={x:0,z:0};
  let waited=0;
  while(!insist(c,true,1,me)) waited++;
  assert.ok(waited>=29);
  assert.ok(insist(c,true,1,me),'and keeps going for a moment');
});

test('Nobody crosses in front of a tram',()=>{
  const tram=[{x:0,z:0,yaw:0,half:5,w:2.65,v:6}];
  assert.ok(tramDanger(tram,0,-15),'it is coming');
  assert.ok(!tramDanger(tram,0,15),'it has passed');
  assert.ok(!tramDanger(tram,5,0),'beside it');
});

test('Walks may cross the tracks but not follow them',()=>{
  setRails([[[-50,0],[50,0]]]);
  const along=[[-20,1],[20,1],[20,30],[-20,30]], across=[[0,-20],[4,-20],[4,20],[0,20]];
  assert.ok(walksRails(along));
  assert.ok(!walksRails(across));
  setRails([]);
});
