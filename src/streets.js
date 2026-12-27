// Stripe endpoints run across the direction of travel. Group their midpoints.
export function crossings(bars,signals){
  const paths=[];
  let row=[];
  function finish(){
    if(row.length<4 || row.length>19) return;
    const [x,z]=row[0], [X,Z]=row.at(-1), L=Math.hypot(X-x,Z-z);
    if(L<3) return;
    const head=signals.find(([a,b,angle,flags])=>(flags&2) &&
      Math.min(Math.hypot(a-x,b-z),Math.hypot(a-X,b-Z))<6);
    if(!head) return;
    const dx=(X-x)/L,dz=(Z-z)/L;
    paths.push({x:x-1.4*dx,z:z-1.4*dz,dx,dz,L:L+2.8,
      start:Math.sin(head[2])*Math.cos(head[2])>0?16:33});
  }
  for(const [a,b,c,d] of bars){
    const x=(a+c)/2,z=(b+d)/2;
    if(row.length){
      const [u,v]=row.at(-1), dist=Math.hypot(x-u,z-v);
      if(dist<.7 || dist>1.3 || Math.abs((x-u)*(c-a)+(z-v)*(d-b))>.35*Math.hypot(c-a,d-b)){
        finish(); row=[];
      }
    }
    row.push([x,z]);
  }
  finish();
  return paths;
}
export function progress(time,start,L){
  const t=(time-start+68)%68;
  const u=Math.min(1,Math.max(0,(t%34-.6)*1.36/L));
  return t<34?u:1-u;
}
export function lane(line,least=36){
  const parts=[];
  let L=0;
  for(let i=2;i<line.length;i+=2){
    const x=line[i-2],z=line[i-1],dx=line[i]-x,dz=line[i+1]-z,l=Math.hypot(dx,dz);
    if(l>.01) parts.push({x,z,dx:dx/l,dz:dz/l,l,end:L+=l});
  }
  return L>=least?{parts,L}:null;
}
const PACE=1.36, WINDOW=17.4;
/** Whether a rider passes within reach of a spot in the next moments. riders: {x, z, vx, vz}. */
export function threatened(x,z,vx,vz,riders,horizon,reach=1.15){
  for(const r of riders){
    const a=r.x-x,b=r.z-z,u=r.vx-vx,v=r.vz-vz, speed=u*u+v*v;
    if(r.vx*r.vx+r.vz*r.vz<.5 || a*a+b*b>900) continue;
    const t=-(a*u+b*v)/(speed||1);
    if(t>0 && t<horizon && Math.hypot(a+u*t,b+v*t)<reach) return true;
  }
  return false;
}
/** One person going to and fro over a zebra: at green, once per green, and only when nobody is about to ride by.
    s is the distance from the first curb; ox, oz the tile's corner. cars stop for whoever is on the zebra,
    so they only matter before the first step. */
export function cross(p,time,dt,riders,ox=0,oz=0,cars=[]){
  const w=p.who??={seen:-99}, cycle=Math.floor((time-p.start+68)/34), t=(time-p.start+68)%34;
  if(time-w.seen>1 || time<w.seen){
    const u=progress(time,p.start,p.L), back=(time-p.start+68)%68>=34;
    Object.assign(w,{s:u*p.L,dir:u===1||(u>0&&back)?-1:1,v:0,done:t>.6?cycle:cycle-1,walked:0});
    if(u===0) w.dir=1;
  }
  w.seen=time;
  const waiting=w.s<=0 || w.s>=p.L, x=ox+p.x+p.dx*w.s, z=oz+p.z+p.dz*w.s;
  let pace=0;
  if(waiting){
    if(w.done!==cycle && t>=.6 && t+p.L/PACE<=WINDOW &&
      !threatened(x+p.dx*w.dir*1.8,z+p.dz*w.dir*1.8,p.dx*w.dir*PACE*.6,p.dz*w.dir*PACE*.6,riders,2.6,1.7) &&
      !threatened(x+p.dx*w.dir*2.4,z+p.dz*w.dir*2.4,0,0,cars,1.8,1.5)){ w.done=cycle; pace=PACE; }
  } else {
    // Late, or held up on the way: walk faster.
    const left=w.dir>0?p.L-w.s:w.s;
    pace=t+left/PACE>WINDOW ? 2 : PACE;
    // Hold back only if the next step leads in front of somebody, never while standing in their way.
    if(threatened(x,z,p.dx*w.dir*pace,p.dz*w.dir*pace,riders,1.6) && !threatened(x,z,0,0,riders,1.6,.95)) pace=0;
  }
  w.v+=Math.min(3*dt,Math.max(-5*dt,pace-w.v));
  if(waiting && !pace) w.v=0;
  const before=w.s;
  w.s=Math.min(p.L,Math.max(0,w.s+w.dir*w.v*dt));
  w.walked+=Math.abs(w.s-before);
  if(!waiting && (w.s<=0 || w.s>=p.L)) { w.dir=-w.dir; w.v=0; }
  return w;
}
