import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {inflateRawSync} from 'node:zlib';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {bytes,unpackModel} from '../src/shared/packed.js';
import {hasMesh,pack} from '../tools/assets/models/pack.mjs';

const read=f=>readFileSync(new URL('../'+f,import.meta.url));
const list=dir=>readdirSync(new URL('../'+dir,import.meta.url)).filter(f=>f.endsWith('.json')).map(f=>dir+f);
const files=[...list('public/models/'),...list('cities/roma/public/monuments/'),...list('cities/roma/public/monuments/far/'),...list('public/monuments/far/'),...list('public/models/neighbours/').slice(0,3)].filter(f=>hasMesh(JSON.parse(read(f))));

/** Every triangle with all that its corners carry, whichever corner it starts from, in a fixed order. */
function triangles(q) {
  const n=bytes(q.p).length/6, wide=q.wide ?? (q.n===n && n>65535), ix=bytes(q.i,wide ? Uint32Array : Uint16Array);
  const lists=Object.keys(q).filter(k=>k!=='i' && typeof q[k]!=='number' && !Array.isArray(q[k]) && typeof q[k]!=='boolean').sort().map(k=>bytes(q[k]));
  const corner=Array.from({length:n},(_,c)=>lists.map(b=>{ const s=b.length/n; return Buffer.from(b.buffer,b.byteOffset+c*s,s).toString('latin1'); }).join(''));
  const out=[];
  for(let t=0;t<ix.length;t+=3) { const [a,b,c]=[0,1,2].map(k=>corner[ix[t+k]]); out.push([a+b+c,b+c+a,c+a+b].sort()[0]); }
  return out.sort();
}
function compare(was,now,at) {
  if(typeof was==='string' && now instanceof Uint8Array) return assert.ok(Buffer.from(was,'base64').equals(now),at);
  if(was===null || typeof was!=='object') return assert.equal(now,was,at);
  assert.deepEqual(Object.keys(now),Object.keys(was),at);
  if(typeof was.i==='string' && typeof was.p==='string') return assert.ok(triangles(was).every((t,k,all)=>t===compare.now[k] && all.length===compare.now.length,compare.now=triangles(now)),at);
  for(const k in was) compare(was[k],now[k],at+'.'+k);
}

test('packing changes nothing about a model but the order of its corners and triangles',async()=>{
  assert.ok(files.length>35,files.length+' models');
  await MeshoptDecoder.ready;
  for(const f of files) {
    const text=read(f), was=JSON.parse(text), file=await pack(was), now=unpackModel(new Uint8Array(inflateRawSync(file)));
    assert.ok(file.length<text.length/1.9,`${f}: ${text.length} -> ${file.length}`);
    compare(was,now,f);
  }
});
