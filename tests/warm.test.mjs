import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { brings, brought, texturesOf, warm, weight } from '../src/warm.js';

const texture = (n=600) => { const t=new THREE.DataTexture(new Uint8Array(n*n*4),n,n); return t; };
function card() {
  const log=[]; let target='screen';
  return {log, initTexture:t=>log.push(t), getRenderTarget:()=>target, setRenderTarget:t=>{target=t;},
    render:s=>log.push(s.children.map(o=>[o.geometry,o.instanceMatrix,o.count])), get target(){return target;}};
}

test('A street goes up in pieces, once, and leaves the picture target alone',()=>{
  const root=new THREE.Group(), map=texture(), hidden=texture(), shared=new THREE.MeshBasicMaterial({map});
  brings(shared,hidden);
  const big=new THREE.PlaneGeometry(1,1,250,250);
  for(let i=0;i<4;i++) root.add(new THREE.Mesh(i<2 ? big : big.clone(),shared));
  const many=new THREE.InstancedMesh(new THREE.PlaneGeometry(),shared,50);
  root.add(many);
  root.children[0].visible=false;
  const gpu=card(), sent=new WeakSet(), pieces=[...warm(gpu,root,sent)];
  const textures=gpu.log.filter(v=>v.isTexture), draws=gpu.log.filter(Array.isArray);
  assert.deepEqual(new Set(textures),new Set([map,hidden]));
  assert.ok(weight(root.children[0])>1.5e6);
  assert.equal(draws.flat().filter(([g])=>g===big).length,1);
  assert.ok(draws.flat().some(([,m])=>m===many.instanceMatrix));
  assert.ok(draws.length>=4 && pieces.length>=6);
  assert.equal(gpu.target,'screen');
  assert.equal(many.parent,root);
  const before=gpu.log.length;
  [...warm(gpu,root,sent)];
  assert.equal(gpu.log.slice(before).filter(v=>v.isTexture).length,0);
});

test('Hidden textures stay with their own material only',()=>{
  const m=brings(new THREE.MeshBasicMaterial(),texture(4));
  assert.equal(brought(m).length,1);
  assert.equal(brought(m.clone()).length,0);
  assert.equal(texturesOf(new THREE.Group()).size,0);
});
