import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {KINDS,VACANT,POST,unknown} from '../src/buildings/trades.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const rows=JSON.parse(read('public/world/trades.json'));

test('every recorded business has a window of its kind',()=>{
  const seen=new Map();
  for(const [,,kind] of rows) seen.set(kind,(seen.get(kind)??0)+1);
  for(const kind of seen.keys()) assert.ok(kind===-1 || KINDS[kind],'no window for '+kind);
  assert.equal(KINDS.length-1,POST); // no row of the census: other cities list post offices
  for(let k=0;k<VACANT;k++) assert.ok(seen.get(k)>100,`kind ${k} is hardly used`);
  // Most of the census used to end up in the neutral window.
  assert.ok(seen.get(6)<rows.length*.05);
});

test('the census script and the game count the kinds alike',()=>{
  const script=[...read('cities/barcelona/tools/trades.py').matchAll(/^ {4}\((-?\d+), \(/gm)].map(m=>+m[1]);
  assert.deepEqual([...new Set([...script,6])].sort((a,b)=>a-b),[-1,...Array(VACANT).keys()]);
});

test('rooms exist, and unrecorded doors name no trade',()=>{
  for(const {room,awning} of KINDS) { assert.ok(room>=0 && room<24 && room!==8 && room!==9); assert.ok(awning>=0 && awning<1); }
  const lettered=new Set([0,1,3,4,5,7,8,9,10,11,12,15,16,17,18,19,20,22,23,24,VACANT,POST]);
  for(let s=0;s<16000;s++) assert.ok(!lettered.has(unknown(s)),'a window with lettering at an unknown address');
});
