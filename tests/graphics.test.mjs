import test from 'node:test';
import assert from 'node:assert/strict';
import {graphicsURL,guardDevice,guardFrame} from '../src/render/graphics.js';

test('WebGPU opt-in and recovery preserve the route, hour, benchmark and hash',()=>{
  const base='https://simbarna.com/?at=50%2C75&t=22&bench=1#where';
  const native=graphicsURL(base,true);
  assert.equal(native.searchParams.get('webgpu'),'1');
  assert.equal(graphicsURL(native,false).href,base);
  assert.equal(graphicsURL(base,false).href,base);
});

test('one recovery navigation even if device loss follows a shader error',()=>{
  const device=new EventTarget(), renderer={backend:{device}}, seen=[];
  const fail=guardDevice(renderer,e=>seen.push(e));
  device.dispatchEvent(Object.assign(new Event('uncapturederror'),{error:'shader'}));
  renderer.onDeviceLost('lost');
  fail('again');
  assert.deepEqual(seen,['shader']);
});

test('a later render exception recovers once even if the device also fails',()=>{
  const renderer={backend:{device:new EventTarget()}}, seen=[], times=[];
  const fail=guardDevice(renderer,e=>seen.push(e));
  const error=new Error('render failed');
  const frame=guardFrame(now=>{
    times.push(now);
    if(now>10) throw error;
  },fail);
  frame(10);
  assert.deepEqual(seen,[]);
  frame(20);
  renderer.onDeviceLost('lost');
  assert.deepEqual(times,[10,20]);
  assert.deepEqual(seen,[error]);
});
