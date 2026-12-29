import { nearestAlong } from '../shared/line.js';
// The opening flight. It swings in behind the rider, comes down along the
// street, and keeps clear of the ground and of every roof on the way.
const STEPS=180, CLEAR=6, SMOOTH=9;

function outside(ring,x,z) { // metres from a house, 0 within it
  let inside=false, best=Infinity;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,az]=ring[j],[bx,bz]=ring[i], dx=bx-ax, dz=bz-az;
    if((az>z)!==(bz>z) && x<ax+dx*(z-az)/dz) inside=!inside;
    const t=nearestAlong(x,z,ax,az,dx,dz);
    best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t));
  }
  return inside ? 0 : best;
}

/** from, to: [x,y,z]; yaw: the rider's heading; roofs: [{y,ring:[[x,z],...]}]; land(x,z): the terrain. */
export function arrival(from,to,yaw,roofs,land) {
  const back=Math.min(170,Math.hypot(from[0]-to[0],from[2]-to[2])*.3);
  const via=[to[0]-Math.sin(yaw)*back,to[2]+Math.cos(yaw)*back];
  // Nearly overhead a little early, which leaves time to come down gently.
  const flat=way=>{
    const k=1-(1-way)**1.8;
    const a=(1-k)*(1-k), b=2*k*(1-k), c=k*k;
    return [a*from[0]+b*via[0]+c*to[0],a*from[2]+b*via[1]+c*to[2]];
  };
  // Someone who starts close to a wall still comes down in front of it.
  const near=roofs.map(({y,ring})=>{
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(const [x,z] of ring) { x0=Math.min(x0,x); x1=Math.max(x1,x); z0=Math.min(z0,z); z1=Math.max(z1,z); }
    return {y,ring,x0,x1,z0,z1,gap:Math.min(CLEAR,outside(ring,to[0],to[2])*.8)};
  }).filter(r=>r.gap>.1);
  const need=[];
  for(let i=0;i<=STEPS;i++) {
    const [x,z]=flat(i/STEPS);
    let y=land(x,z)+1.2;
    for(const r of near) {
      if(r.y+CLEAR<=y || x<r.x0-r.gap || x>r.x1+r.gap || z<r.z0-r.gap || z>r.z1+r.gap) continue;
      if(outside(r.ring,x,z)<r.gap) y=r.y+CLEAR;
    }
    need.push(y);
  }
  // Round the skyline off, always upwards. The window closes towards the landing.
  const span=i=>Math.min(SMOOTH,STEPS-i);
  const wide=need.map((_,i)=>{ let y=-Infinity; for(let j=Math.max(0,i-SMOOTH);j<=Math.min(STEPS,i+span(i));j++) y=Math.max(y,need[j]); return y; });
  const floor=need.map((v,i)=>{ let sum=0,n=0; for(let j=Math.max(0,i-span(i));j<=i+span(i);j++) { sum+=wide[j]; n++; } return Math.max(v,sum/n); });
  floor[STEPS]=Math.min(floor[STEPS],to[1]);
  return k=>{
    const [x,z]=flat(k), at=k*STEPS, i=Math.min(STEPS-1,Math.floor(at)), f=at-i;
    const glide=from[1]+(to[1]-from[1])*(1-(1-k)**1.6)+Math.sin(k*Math.PI)*14;
    // Between two samples the higher one counts, except on the last stretch.
    const low=floor[i]+(floor[i+1]-floor[i])*f;
    return [x,Math.max(glide,low),z];
  };
}
