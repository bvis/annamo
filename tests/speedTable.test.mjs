import test from 'node:test';
import assert from 'node:assert/strict';
import {LINES,compare,table} from '../tools/checks/speed_table.mjs';

const run=(more={})=>({...Object.fromEntries(LINES.map(l=>[l.key,10])),...more});

test('Only a clear difference counts: large enough, and no run among those of the other side',()=>{
  assert.equal(compare([12,12.5,13],[10,10.2,10.4],.1),1);
  assert.equal(compare([8,8.1,8.2],[10,10.2,10.4],.1),-1);
  assert.equal(compare([10.5,10.6,10.7],[10,10.2,10.4],.1),0,'too small');
  assert.equal(compare([10.3,13,14],[10,10.2,10.4],.1),0,'one run lies among the others');
  assert.equal(compare([3,3],[0,0],.02),1,'from nothing to something');
  assert.equal(compare([0,0],[0,0],.02),0);
});

test('The table names what got heavier and what got lighter',()=>{
  const text=table('Test',[run({draws:15,late:0}),run({draws:15,late:0})],[run(),run()]);
  assert.match(text,/### Test: 1 heavier, 1 lighter/);
  assert.match(text,/\| Draw calls per frame \| 10 \| 15 \| 🔺 \+50% \|/);
  assert.match(text,/\| Shaders built while riding \| 10 \| 0 \| 🟢 −100% \|/);
  assert.match(table('Test',[run()],[run()]),/no clear difference/);
  assert.match(table('Test',[run({late:3})],[run({late:0})]),/🔺 \+3 \|/);
  assert.doesNotMatch(table('Test',[run()]),/Change/);
});
