import test from 'node:test';
import assert from 'node:assert/strict';
import { START, BENCH } from '#city/facts';
import { summary, verdict, report, routeFor } from '../src/render/bench.js';

test('Steady frames give their own rate, and stutters are counted by cause',()=>{
  const frames=Array(3600).fill(1000/60), busy=frames.map(()=>false);
  const even=summary(frames,busy);
  assert.ok(Math.abs(even.fps-60)<.01 && Math.abs(even.low-60)<.01 && even.stutters===0);
  frames[100]=frames[900]=120; busy[900]=true;
  const r=summary(frames,busy);
  assert.equal(r.stutters,2);
  assert.equal(r.building,1);
  assert.equal(r.worst,120);
  assert.ok(r.low<60 && r.p95<17);
  assert.equal(summary([]),null);
});

test('The report names the picture, the graphics card and the version',()=>{
  const r=summary(Array(600).fill(20));
  const text=report(r,{version:'abc1234',quality:'Full',width:1280,height:720,gpu:'Test GPU',memory:'300 MB',ready:9000});
  for(const part of ['abc1234','50.0 FPS','Full, 1280 x 720','Test GPU','9.0 s']) assert.ok(text.includes(part),part);
  assert.doesNotMatch(text,/smooth edges/); assert.match(report(r,{edges:true,ready:1}),/, smooth edges/);
  assert.equal(verdict({fps:60,low:45}),'Smooth, with room to spare.');
  assert.equal(verdict({fps:12,low:5}),'Too slow for this picture setting.');
});

test('the stationary test stays at the city start and leaves the riding route alone',()=>{
  assert.deepEqual(routeFor('start'),{...START, speed:0, seconds:BENCH.seconds});
  assert.equal(routeFor(''),BENCH);
  assert.equal(routeFor(null),BENCH);
  const text=report(summary([20]),{stationary:true,ready:1000});
  assert.match(text,/Stationary at the starting point/);
});
