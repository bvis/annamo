import {radius,frontZ,rearZ} from '../player/scooterWheel.js';
import * as THREE from 'three';

// Front/rear [height, longitudinal position] measured on the shipped meshes.
// Some imports sit a few millimetres above ground or have asymmetric arches.
export const axes={
  vrx:[[.2949,-.73855],[.31525,.6348]],
  sedan:[[.342,-1.608],[.342,1.307]],
  quatre:[[.32,-1.199],[.32,.954]],
  alto:[[.298,-1.17],[.298,1.414]],
  fiat5:[[.257,-1.054],[.257,.918]],
  deux:[[.31,-1.223],[.313,1.184]],
  q3:[[.379,-1.25],[.379,1.237]],
  tesla:[[.363,-1.208],[.363,1.093]],
  kombi:[[.353,-1.121],[.353,1.274]],
  bus:[[.48,-3.333],[.48,3.01]],
  bendy:[[.46,-3.29],[.47,1.81],[.47,8.58]],
  van:[[.344,-1.52],[.344,1.52]],
  highVan:[[.4,-1.914],[.4,1.747]], estate:[[.352,-1.444],[.315,1.349]], coupe:[[.377,-1.54],[.377,1.319]],
  roadster:[[0.29,-0.747],[0.308,0.679]],
  city:[[.31,-1.25],[.31,1.3]], saloon:[[.325,-1.38],[.325,1.34]], wagon:[[.325,-1.4],[.325,1.36]], mpv:[[.325,-1.36],[.325,1.38]],
  moto:[[radius,frontZ],[radius,rearZ]]
};

/** Local road plane sampled at the wheel contacts. */
export function wheelGrade(sample, x, z, yaw, model, width) {
  const bike = model === 'moto' || model === 'vrx' || model === 'roadster';
  const halfTrack = bike ? 0 : width * .4;
  const [[, front], [, rear]] = axes[model];
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const height = (side, axle) => sample(x + cos * side + sin * axle, z - sin * side + cos * axle);
  const fl = height(-halfTrack, front), rl = height(-halfTrack, rear);
  const fr = bike ? fl : height(halfTrack, front), rr = bike ? rl : height(halfTrack, rear);
  const a = (fl + fr) / 2, b = (rl + rr) / 2;
  const pitch = Math.atan2(a - b, rear - front);
  const roll = bike ? 0 : Math.atan2((fr + rr - fl - rl) / 2 * Math.cos(pitch), 2 * halfTrack);
  return { y: a - front * (b - a) / (rear - front), pitch, roll };
}

const rearRadius=axes.vrx[1][0];
export function advance(car,dt,radius){
  // Use simulated travel, never a world-position jump on respawn or streaming.
  if(car.m==='vrx'||car.m==='adventure') car.rearAngle=((car.rearAngle??0)-Math.max(0,car.v)*dt/rearRadius)%(2*Math.PI);
  car.angle=((car.angle??0)-Math.max(0,car.v)*dt/radius)%(2*Math.PI);
  return car.angle;
}

// Classify entire connected components so a rotating face never stretches
// a neighbouring fender. Motorcycles supply separate wheel meshes.
export function rollingGeometry(source,model,lod,length,wheelCounts){
  const g=new THREE.BufferGeometry();
  for(const [key,value] of Object.entries(source.attributes)) g.setAttribute(key,value);
  g.setIndex(source.index);
  const p=g.attributes.position, count=p.count, pivot=new Float32Array(count*3); // height and place along of the axle, and how far out the wheel stands
  const far=lod===3;
  const axle=far && model!=='bus' && model!=='bendy' ? (model==='moto'||model==='vrx'||model==='roadster') ? [[.27,-.62],[.27,.58]] :
    [[.32,.82-length/2],[.32,length/2-.78]] : axes[model];
  if((model==='moto'||model==='vrx'||model==='roadster') && !far){
    for(let i=0;i<wheelCounts[0]+wheelCounts[1];i++) pivot.set(axle[+(i>=wheelCounts[0])],3*i);
  }else{
    const roots=Int32Array.from({length:count},(_,i)=>i);
    const root=i=>{
      while(i!==roots[i]) i=roots[i]=roots[roots[i]];
      return i;
    };
    const ix=g.index.array;
    for(let i=0;i<ix.length;i+=3){
      const a=root(ix[i]);
      roots[root(ix[i+1])]=a;
      roots[root(ix[i+2])]=a;
    }
    const group=new Int8Array(count);
    for(let i=0;i<count;i++){
      const a=root(i), y=p.getY(i),z=p.getZ(i),k=model==='bendy' && z>5 ? 2 : +(z>0);
      if(group[a]<0) continue;
      const [h,l]=axle[k], r=model==='fiat5'&&!far ? .257 : h;
      const inside=(y-h)**2+(z-l)**2<=(r+.016)**2;
      group[a]=inside && (!group[a] || group[a]===k+1) ? k+1 : -1;
    }
    // A wheel turns about its own middle, so find how far out the front pair stands.
    const wide=[Infinity,-Infinity];
    for(let i=0;i<count;i++) if(group[root(i)]===1){
      const x=Math.abs(p.getX(i));
      wide[0]=Math.min(wide[0],x);wide[1]=Math.max(wide[1],x);
    }
    const out=wide[1]>0?(Math.max(wide[0],wide[1]-.26)+wide[1])/2:0;
    for(let i=0;i<count;i++){
      const k=group[root(i)];
      if(k>0) pivot.set([...axle[k-1],k===1?Math.sign(p.getX(i))*out:0],3*i);
    }
  }
  g.setAttribute('axle',new THREE.BufferAttribute(pivot,3));
  return g;
}

export const radiusOf=model=>model==='vrx' ? .2914 : model==='moto' ? radius : model==='fiat5' ? .257 : axes[model][0][0];

// Each batch shares its original buffers with the parked fleet. Only the
// moving batch owns axle positions and per-instance sine/cosine pairs.
export function spinShader(q,flex=false){
  // The articulated batch uses the second rotation pair for the joint.
  const hinge=flex ? `
mat2 joint(){
  vec2 a=normalize(mix(vec2(1.,0.),spin.zw,clamp((position.z-2.76)/1.55,0.,1.)));
  return mat2(a.x,-a.y,a.y,a.x);
}` : '';
  q.vertexShader=`attribute vec3 axle;
attribute vec4 spin;
attribute vec2 lock;
${hinge}
mat2 roll(){vec2 a=${flex?'spin.xy':'axle.y>0.?spin.zw:spin.xy'}; return mat2(a.x,a.y,-a.y,a.x);}
mat2 steered(){return mat2(lock.x,lock.y,-lock.y,lock.x);}
`+q.vertexShader
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      if(axle.x>0.){ objectNormal.yz=roll()*objectNormal.yz; if(axle.y<0.) objectNormal.xz=steered()*objectNormal.xz; }
      ${flex?'objectNormal.xz=joint()*objectNormal.xz;':''}`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      if(axle.x>0.){
        transformed.yz=axle.xy+roll()*(transformed.yz-axle.xy);
        if(axle.y<0.) transformed.xz=axle.zy+steered()*(transformed.xz-axle.zy);
      }
      ${flex?'transformed.xz=vec2(0.,3.535)+joint()*(transformed.xz-vec2(0.,3.535));':''}`);
}
export const rollingDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
rollingDepth.onBeforeCompile=q=>spinShader(q);
export const flexDepth=rollingDepth.clone();
flexDepth.onBeforeCompile=q=>spinShader(q,true);
