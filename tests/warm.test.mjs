import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { brings, brought, rehearse, texturesOf, unmade, warm, weight } from '../src/render/warm.js';
import { PHONE, halved, spent } from '../src/shared/spent.js';

const texture = (n=600) => { const t=new THREE.DataTexture(new Uint8Array(n*n*4),n,n); return t; };
function card() {
  const log=[]; let target='screen';
  return {log, initTexture:t=>log.push(t), getRenderTarget:()=>target, setRenderTarget:t=>{target=t;},
    render:s=>log.push(s.children.map(o=>[o.geometry,o.geometry.attributes.places])), get target(){return target;}};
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
  assert.ok(draws.flat().some(([g])=>g===many.geometry));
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

test('A street asks once for each make of shader, and waits for them',()=>{
  const root=new THREE.Group(), m=new THREE.MeshStandardMaterial(), g=new THREE.PlaneGeometry(), bare=g.clone().deleteAttribute('uv');
  root.add(new THREE.Mesh(g,m),new THREE.Mesh(g.clone(),m),new THREE.Mesh(bare,m),new THREE.InstancedMesh(g,m,2));
  const asked=[], gen=warm(card(),root,new WeakSet(),o=>{ asked.push(o); return Promise.resolve(); });
  for(const _ of gen) if(asked.length===3) break;
  assert.deepEqual(asked.map(o=>root.children.indexOf(o)),[0,2,3]);
  assert.equal(unmade(root).length,0);
});

test('What is rehearsed casts a shadow, cannot be seen, and goes again',()=>{
  const scene=new THREE.Scene(), o=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial(),1), away=rehearse(scene,[o]), at=new THREE.Matrix4();
  o.getMatrixAt(0,at);
  assert.equal(at.getMaxScaleOnAxis(),0);
  assert.ok(o.castShadow && !o.frustumCulled && o.parent.parent===scene);
  away();
  assert.equal(scene.children.length,0);
});

test('Letting go of an instanced mesh lets go of what sent its places and colors up',()=>{
  const many=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial(),5), root=new THREE.Group();
  many.setColorAt(0,new THREE.Color());
  root.add(many);
  const gpu=card(), gone=[], kept=[];
  gpu.render=s=>{ for(const {geometry:g} of s.children) g.addEventListener('dispose',()=>(g===many.geometry ? kept : gone).push(g.attributes.places,g.attributes.colors)); };
  [...warm(gpu,root,new WeakSet())];
  assert.equal(gone.length,0);
  many.dispose();
  assert.deepEqual(gone,[many.instanceMatrix,many.instanceColor]);
  assert.equal(kept.length,0);
});

test('A picture the game made is let go once it is on the card, on a phone only',()=>{
  const kept=spent(new THREE.DataTexture(new Uint8Array(4),1,1));
  assert.equal(kept.onUpdate,null);
  PHONE.spare=true;
  const made=spent(new THREE.Texture({width:1024,height:512})), bytes=spent(new THREE.DataArrayTexture(new Uint8Array(32),2,2,2));
  PHONE.spare=false;
  made.onUpdate(); bytes.onUpdate();
  assert.deepEqual([made.image.width,made.image.height],[1,1]);
  assert.deepEqual([bytes.image.data,bytes.image.depth],[null,2]);
});

test('A stack of sheets is halved sheet by sheet, channel by channel',()=>{
  const s=4, d=new Uint8Array(s*s*4*2);
  for(let i=0;i<s*s*2;i++) d.set([i%s<2 ? 10 : 30, i<s*s ? 0 : 200, i%2 ? 8 : 4, 255],i*4);
  const o=halved(d,s);
  assert.equal(o.length,2*2*4*2);
  assert.deepEqual([...o.slice(0,8)],[10,0,6,255,30,0,6,255]);
  assert.deepEqual([...o.slice(16,20)],[10,200,6,255]);
});
