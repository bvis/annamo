import {THREE} from '../shared/util.js';
import {cityHour,openness} from '../buildings/business.js';

// A rider-centred field crosses tile boundaries. R and G store warm and
// green diffuse pools, B and A their longer wet-pavement streaks.
const size=384, span=144, pixels=size/span;
const field=new Uint8Array(size*size*4);
const texture=new THREE.DataTexture(field,size,size);
texture.magFilter=texture.minFilter=THREE.LinearFilter;
texture.needsUpdate=true;
const origin=new THREE.Vector2(1e6,1e6);
const following=[];
const lamps=Array.from({length:3},()=>new THREE.Vector4(0,-100,0,0));
export const spillUniforms={uPools:{value:texture},uCorner:{value:origin},uBeams:{value:lamps}};
let revision=-1,hour=-1;
function pool({x,z,nx,nz,w,type,code}){
  const u=(x-origin.x)*pixels,v=(z-origin.y)*pixels;
  if(u< -24||u>size+24||v< -24||v>size+24) return;
  const power=code===undefined?.56:openness(code,hour);
  if(!power) return;
  const half=code===undefined?.65:Math.min(3,w*.42);
  for(let j=Math.max(0,Math.floor(v)-23);j<Math.min(size,v+23);j++)
    for(let i=Math.max(0,Math.floor(u)-23);i<Math.min(size,u+23);i++){
      const a=(i+.5-u)/pixels,b=(j+.5-v)/pixels;
      const d=a*nx+b*nz;
      if(d<0 || d>8) continue;
      const r=Math.abs(a*nz-b*nx), k=4*(j*size+i)+(type===5?1:0);
      const side=Math.min(1,Math.max(0,(half+.24+d*.17-r)/(.32+d*.17)));
      const glow=power*side*Math.max(0,1-d/4)**2;
      const streak=power*Math.max(0,1-r/half)*(1-d/8)**2;
      field[k]=Math.max(field[k],Math.round(255*glow));
      field[k+2]=Math.max(field[k+2],Math.round(255*streak));
    }
}
export function spill(tiles,at,cars,dark){
  if(dark<.001) return;
  const {x,z}=at;
  if(revision!==tiles.world.changed || hour!==cityHour.value ||
     Math.hypot(x-origin.x-span/2,z-origin.y-span/2)>14){
    origin.set(Math.floor(x*pixels-size/2)/pixels,Math.floor(z*pixels-size/2)/pixels);
    revision=tiles.world.changed;
    hour=cityHour.value;
    field.fill(0);
    for(const t of tiles.at.values()) if(t.ready){
      for(const p of t.panes) if(p.code!==undefined) pool(p);
      for(const p of t.entries??[]) pool(p);
    }
    texture.needsUpdate=true;
  }
  const near=cars.filter(c=>(c.board||c.e) && Number.isFinite(c.y) && Math.hypot(c.x-x,c.z-z)<35);
  // Favour the current three lights so passing cars do not swap priority every frame.
  const distance=c=>((c.x-x)**2+(c.z-z)**2)*(following.includes(c)?.77:1);
  near.sort((a,b)=>distance(a)-distance(b));
  lamps.forEach((v,i)=>{
    const c=following[i]=near[i];
    if(!c) return v.set(0,-100,0,0);
    const nose=c.half??2;
    v.set(c.x-Math.sin(c.yaw)*nose,c.y+.69,c.z-Math.cos(c.yaw)*nose,c.yaw);
  });
}
export const poolGLSL=`
uniform sampler2D uPools;
uniform vec2 uCorner;
vec3 windowSpill(vec2 pos,float wetness){
  vec2 uv=(pos-uCorner)/${span}.;
  float fade=1.-smoothstep(.31,.48,length(uv-.5));
  if(fade==0.) return vec3(0.);
  vec4 light=texture2D(uPools,uv);
  vec2 energy=light.rg+.82*wetness*light.ba;
  return fade*(vec3(1.,.55,.23)*energy.r+vec3(.11,.96,.43)*energy.g);
}`;
export const beamGLSL=`
uniform vec4 uBeams[3];
float headlights(vec3 p){
  float light=0.;
  for(int i=0;i<3;i++){
    vec4 car=uBeams[i];
    vec3 q=p-car.xyz;
    vec2 dir=-vec2(sin(car.w),cos(car.w));
    float d=dot(q.xz,dir);
    if(d<=0. || d>15.) continue;
    vec2 crossSection=vec2(dot(q.xz,vec2(dir.y,-dir.x)),q.y+.025*d);
    float r=length(crossSection/vec2(.95+.27*d,.25+.098*d));
    light+=smoothstep(0.,1.,d)*(1.-smoothstep(.32,1.,r))*(1.-d/15.);
  }
  return light;
}`;
