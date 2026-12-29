import test from 'node:test';
import assert from 'node:assert/strict';
import { crown, farCrown } from '../src/nature/crown.js';
import { blow, sway } from '../src/sky/breeze.js';
import { MeshStandardMaterial } from 'three';

const KINDS=['round','wide','spire','oval','umbrella','aleppo','column','cone','bottle','olive','ginkgo','magnolia','mulberry','orange','willow','pepper'];
const rows=(g,k)=>{ const a=g.attributes[k], out=[]; for(let i=0;i<a.count;i++) out.push(Array.from(a.array.subarray(i*a.itemSize,(i+1)*a.itemSize))); return out; };

test('crowns are complete, and light enough for an avenue full of them',()=>{
  for(const kind of KINDS) for(const [g,most] of [[crown(kind,true,true),2000],[crown(kind,false,false),1100],[farCrown(kind,true),40]]){
    for(const a of Object.values(g.attributes)){ assert.equal(a.count,g.attributes.position.count); assert.ok(a.array.every(Number.isFinite)); }
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    // an orange tree carries its fruit besides its leaves
    assert.ok(g.index.count/3<most+(kind==='orange' && most===2000 ? 600 : 0),`${kind}: ${g.index.count/3} triangles`);
  }
});

test('every twig grows from the end of a branch and follows it exactly',()=>{
  for(const kind of KINDS){
    const g=crown(kind,true,true), hinge=rows(g,'aHinge'), bend=rows(g,'aBend');
    const ends=hinge.map((h,i)=>[h,bend[i]]).filter(([h,b])=>h[3]<0 && b[2]===1);
    const twigs=new Map(hinge.flatMap((h,i)=>h[3]>0 ? [[h.join(),[h,bend[i]]]] : []));
    assert.ok(twigs.size>100);
    for(const [h,b] of twigs.values())
      assert.ok(ends.some(([e,c])=>Math.hypot(e[0]-h[0],e[1]-h[1],e[2]-h[2])<.13 && c.every((v,i)=>v===b[i])),kind);
  }
});

test('one twig is one piece: its corners never get different orders',()=>{
  const g=crown('round',false,true), hinge=rows(g,'aHinge'), bend=rows(g,'aBend'), ix=g.index.array;
  for(let i=0;i<ix.length;i+=3){
    const three=[ix[i],ix[i+1],ix[i+2]];
    if(hinge[three[0]][3]<0) continue;
    assert.equal(new Set(three.map(k=>hinge[k].join()+bend[k].join())).size,1);
  }
});

test('a stronger wind never changes the beat of a tree, which would make it race',()=>{
  for(const part of ['stem','crown','palm']){
    const q={uniforms:{},vertexShader:'#include <begin_vertex>'}; blow(q,part);
    assert.ok(q.uniforms.uW && q.uniforms.uG);
    // Whatever time is multiplied by must not contain the wind.
    for(const [,by] of q.vertexShader.matchAll(/uW\*(\((?:[^()]|\([^()]*\))*\)|[\w.]+)/g)) assert.doesNotMatch(by,/uG|\bk\b/);
  }
  assert.ok(sway(new MeshStandardMaterial(),'stem').shade.isMeshDepthMaterial);
});
