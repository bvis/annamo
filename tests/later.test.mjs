import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Just enough of a browser for the pictures to arrive one by one.
const asked=[], answers=new Map();
Object.assign(globalThis,{
  document:{hidden:false,createElement:()=>({getContext:()=>({fillRect(){}})})},
  requestAnimationFrame:f=>setTimeout(f,0),
  createImageBitmap:async b=>({width:b.size,height:b.size,close(){ this.closed=true; }}),
  fetch:url=>{ asked.push(url); return new Promise(ok=>answers.set(url,good=>ok({ok:good,status:good?200:404,blob:async()=>({size:64})}))); }
});
const {later,begin,ride,settled,oneColor}=await import('../src/later.js');
const tick=()=>new Promise(ok=>setTimeout(ok,5));

test('late pictures wait for the start, come in order and take the place of their stand-ins',async()=>{
  const stand=oneColor(1,2,3), [c,a,b]=[['c',3],['a',0],['b',1]].map(([u,o])=>later(u,stand,o)), up=[];
  await tick(); assert.deepEqual(asked,[],'nothing competes with what the start needs');
  assert.equal(a.image,stand);
  begin(); assert.deepEqual(asked,['a','b'],'two at a time, the first in order first');
  const had=a.version; answers.get('a')(true); await tick();
  assert.equal(a.image.width,64); assert.ok(a.version>had); assert.equal(a.flipY,false); assert.equal(asked[2],'c');
  let done=false; settled().then(()=>{ done=true; });
  ride({initTexture:t=>{ up.push(t); t.onUpdate?.(); }});
  answers.get('b')(true); await tick(); assert.deepEqual(up,[b]); assert.ok(b.image.closed); assert.equal(done,false);
  answers.get('c')(true); await tick(); assert.deepEqual(up,[b,c]); assert.equal(done,true);
});

test('a small sheet of the whole aerial photograph is there for the start',()=>{
  for(const world of ['../public/world/','../cities/roma/public/world/']) {
    const read=f=>readFileSync(new URL(world+f,import.meta.url)), {ortho}=JSON.parse(read('city.json')), b=read('ortho-small.webp');
    assert.equal(b.toString('ascii',12,16),'VP8 ');
    assert.deepEqual([b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff],[ortho.nx*256,ortho.nz*256]);
    assert.ok(b.length<3e5,`${b.length} bytes`);
  }
});
