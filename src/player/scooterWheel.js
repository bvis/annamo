import {RETRO} from '../render/retro.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const radius=.218, frontZ=-.66, rearZ=.537;

// The imported mesh was visibility-culled with the wheels stationary. Build
// the entire circumference so hidden faces can rotate out from the fenders.
export function scooterWheel(level){
  const segments=RETRO ? 8 : [48,24,12][level], parts=[];
  function add(g,color,rough,metal){
    const c=new THREE.Color(color),n=g.attributes.position.count;
    const rgb=new Float32Array(3*n),mt=new Uint8Array(4*n);
    for(let i=0;i<n;i++){
      c.toArray(rgb,3*i);
      mt[4*i+1]=Math.round(rough*255);
      mt[4*i+2]=Math.round(metal*255);
    }
    g.deleteAttribute('uv');
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    g.setAttribute('mt',new THREE.BufferAttribute(mt,4,true));
    parts.push(g);
  }
  function ring(profile,color,rough,metal){
    const points=profile.map(([width,r])=>new THREE.Vector2(r,width));
    add(new THREE.LatheGeometry(points,segments).rotateZ(-Math.PI/2),color,rough,metal);
  }
  const half=RETRO?[[0,radius],[.05,.19],[.04,.133]]:level===2?[[0,radius],[.049,.193],[.04,.133]]:
    [[0,radius],[.029,.214],[.045,.198],[.051,.174],[.046,.147],[.038,.132]];
  ring([...half.slice(1).reverse().map(([x,r])=>[-x,r]),...half],'#212125',.86,0);
  ring([[-.041,.118],[-.041,.137],[.041,.137],[.041,.118]],'#a9afb2',.34,.62);
  const disc=(r,w,n)=>new THREE.CylinderGeometry(r,r,w,n).rotateZ(Math.PI/2);
  add(disc(.121,.034,segments),'#34373a',.6,.32);
  add(disc(.045,.1,RETRO?6:level===0?24:10),'#8f9394',.32,.68);
  for(let i=0;!RETRO&&i<5;i++){
    const a=2*Math.PI*i/5;
    add(new THREE.BoxGeometry(.066,.094,.022).translate(0,.08,0).rotateX(a),'#bec1c2',.35,.58);
    if(level===0) add(disc(.005,.103,8).translate(0,.031,0).rotateX(a),'#363a3c',.4,.42);
  }
  return mergeGeometries(parts);
}
