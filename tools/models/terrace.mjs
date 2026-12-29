import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import draco from 'draco3dgltf';
import {NodeIO} from '@gltf-transform/core';
import {MeshoptSimplifier as s} from 'meshoptimizer';
import fs from 'node:fs';
await s.ready;
const out={};
const [, , bin, cafe]=process.argv;
if(!bin || !cafe) throw Error('Expected bin.glb and cafe.glb');
for(const file of [bin,cafe]){
 const d=await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule()}).read(file);
 for(const n of d.getRoot().listNodes()){
  if(!n.getMesh()||n.getName().endsWith('01_chair_01'))continue;
  const name=file===bin?'bin':n.getName().endsWith('table')?'table':'chair';
  let m=n.getWorldMatrix(),p=[],ix=[],unique=new Map();
  for(const part of n.getMesh().listPrimitives()){
   const pos=part.getAttribute('POSITION');
   for(const i of part.getIndices().getArray()){
    const a=pos.getElement(i,[]);
    const v=[0,1,2].map(j=>Math.round((m[j]*a[0]+m[4+j]*a[1]+m[8+j]*a[2]+m[12+j])*1000));
    if(!unique.has(v.join()))unique.set(v.join(),p.push(v)-1);
    ix.push(unique.get(v.join()));
   }
  }
  const [tri,e]=s.simplify(Uint32Array.from(ix),Float32Array.from(p.flat()),3,({chair:240,table:210,bin:280})[name]*3,.07,['Prune']);
  const [remap,count]=s.compactMesh(tri),pts=new Array(count);
  p.forEach((v,k)=>{if(remap[k]<count)pts[remap[k]]=v});
  console.log(name,ix.length/3,tri.length/3,e);
  out[name]=[pts.flat(),Array.from(tri)];
 }
}
if(!out.bin || !out.table || !out.chair) throw Error('Missing street prop');
fs.writeFileSync('src/street/terrace.json',JSON.stringify(out)+'\n');
