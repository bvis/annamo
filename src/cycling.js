import {lane} from './streets.js';
/* Cyclists ride on from one marked lane to the next. Each lane is held twice, once per direction, in world metres.
   Between two lanes they follow a curve; where nothing goes on, they turn round. */
const SIDE=.46, REACH=48;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

export function pieces(lines,ox,oz,stops=[]) {
  const out=[];
  lines.forEach(line=>{
    const l=lane(line,4);
    if(!l) return;
    const pts=[];
    for(let i=0;i<line.length;i+=2) pts.push([line[i]+ox,line[i+1]+oz]);
    const two=[pts,[...pts].reverse()].map(p=>{
      const piece=lane(p.flat(),4), a=piece.parts[0], b=piece.parts.at(-1);
      Object.assign(piece,{from:[a.x,a.z,a.dx,a.dz],to:[...p.at(-1),b.dx,b.dz]});
      // Short pieces lie in the middle of a junction: nobody waits there.
      piece.signal=piece.L>25 && stops.some(([x,z])=>Math.hypot(x+ox-piece.to[0],z+oz-piece.to[1])<15);
      return piece;
    });
    two[0].back=two[1]; two[1].back=two[0];
    out.push(...two);
  });
  return out;
}

const along=(p,u)=>{ const v=p.parts.find(v=>u<=v.end)??p.parts.at(-1); return [v.x+(u-v.end+v.l)*v.dx,v.z+(u-v.end+v.l)*v.dz]; };
/** Place and heading at s metres, on the right-hand side. */
export function spot(p,s,side=SIDE) {
  const [x,z]=along(p,s), a=along(p,Math.max(0,s-.85)), b=along(p,Math.min(p.L,s+.85));
  const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1, dx=(b[0]-a[0])/l, dz=(b[1]-a[1])/l;
  return [x-dz*side,z+dx*side,dx,dz];
}

/** A smooth way from the end of one lane to the start of another. */
export function curve(p,q) {
  const a=spot(p,p.L), b=spot(q,0), d=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const k=q===p.back ? SIDE*4/3 : d*.4, n=Math.max(6,Math.ceil(d/1.5)), pts=[];
  let L=0;
  for(let i=0;i<=n;i++){
    const t=i/n,u=1-t,f=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];
    const at=j=>f[0]*a[j]+f[1]*(a[j]+a[j+2]*k)+f[2]*(b[j]-b[j+2]*k)+f[3]*b[j];
    const x=at(0),z=at(1);
    if(i) L+=Math.hypot(x-pts[i-1][0],z-pts[i-1][1]);
    pts.push([x,z,L]);
  }
  return {pts,L};
}
const bent=(c,s)=>{
  let i=1; while(i<c.pts.length-1 && c.pts[i][2]<s) i++;
  const a=c.pts[i-1],b=c.pts[i],l=b[2]-a[2]||1,t=clamp((s-a[2])/l,0,1);
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/l,(b[1]-a[1])/l];
};

/** Where one can ride on to, best first: straight ahead and near. */
export function onward(p,all,raised=()=>false) {
  const [x,z,dx,dz]=p.to, found=[];
  for(const q of all){
    if(q===p || q===p.back) continue;
    const u=q.from[0]-x,v=q.from[1]-z,l=Math.hypot(u,v);
    if(l>REACH) continue;
    const turn=dx*q.from[2]+dz*q.from[3], ahead=l<1.5?1:(u*dx+v*dz)/l;
    if(turn<-.25 || ahead<.25) continue;
    found.push({q,cost:l+(1-turn)*20+(1-ahead)*20});
  }
  found.sort((a,b)=>a.cost-b.cost);
  const kerb=raised(x,z);
  return found.slice(0,4).filter(o=>{
    o.way=curve(p,o.q);
    if(o.way.L<.3){ o.way=null; return true; }
    // Never over the pavement to cut a corner.
    return kerb===raised(o.q.from[0],o.q.from[1]) && (o.way.L<14 || o.way.pts.every(([a,b])=>raised(a,b)===kerb));
  });
}

export class Cyclists {
  list=[]; all=[]; seen=-1; next=new Map();
  constructor(n,reach,chance=Math.random){ Object.assign(this,{n,reach,chance}); }
  lanes(all,version){ if(version===this.seen) return; this.seen=version; this.all=all; this.next.clear(); this.long=all.filter(p=>p.L>=20); this.at=null; }
  start(me,fresh) {
    const {chance,reach}=this;
    // Only lanes within reach are worth a try; they change little from one street to the next.
    if(!this.at || Math.hypot(this.at.x-me.x,this.at.z-me.z)>20){
      this.at={x:me.x,z:me.z};
      this.close=this.long.filter(p=>p.parts.some(v=>{ const t=clamp((me.x-v.x)*v.dx+(me.z-v.z)*v.dz,0,v.l); return Math.hypot(v.x+v.dx*t-me.x,v.z+v.dz*t-me.z)<reach+16; }));
    }
    for(let i=0;i<12 && this.close.length;i++){
      const p=this.close[chance()*this.close.length|0], s=2+chance()*(p.L-6), [x,z,dx,dz]=spot(p,s);
      const d=Math.hypot(x-me.x,z-me.z);
      if(d>reach-4 || d<(fresh?9:reach*.72) || this.list.some(c=>Math.hypot(c.x-x,c.z-z)<5)) continue;
      return {p,s,x,z,dx,dz,way:null,then:null,off:0,v:3,top:3.7+chance()*1.8,seed:chance(),gone:chance()*9,yaw:Math.atan2(-dx,-dz)};
    }
  }
  choose(p,raised) {
    let o=this.next.get(p);
    if(!o) this.next.set(p,o=onward(p,this.all,raised));
    if(!o.length) return {q:p.back,way:curve(p,p.back)};
    const near=o.filter(v=>v.cost<o[0].cost+16);
    return near[this.chance()<.7 ? 0 : this.chance()*near.length|0];
  }
  /** walkers: people on the road, {x, z, vx, vz} */
  update(dt,me,phase,raised=()=>false,walkers=[]) {
    const {list}=this, fresh=!list.length;
    for(let i=list.length;i--;) if(Math.hypot(list[i].x-me.x,list[i].z-me.z)>this.reach+6) list.splice(i,1);
    // Looking for a free, unseen place is retried a few times a second, not every frame.
    this.rest=(this.rest??0)-dt;
    if(fresh || (list.length<this.n && this.rest<0)){
      this.rest=.3;
      for(let i=list.length;i<this.n;i++){ const c=this.start(me,fresh); if(c) list.push(c); else break; }
    }
    const mx=Math.sin(me.yaw)*me.v, mz=-Math.cos(me.yaw)*me.v;
    for(const c of list){
      let want=c.top, gap=Infinity, aside=0;
      if(c.way) want=Math.min(want,c.then===c.p.back ? 1.3 : 3.6);
      else {
        const left=c.p.L-c.s;
        c.link??=this.choose(c.p,raised);
        if(c.link.q===c.p.back) want=Math.min(want,1.3+left*.5);
        const ax=c.p.to[2]*c.p.to[3]>0?0:1;
        if(c.p.signal && phase && c.link.q!==c.p.back && phase[ax]!==2 && left>.4) gap=left-.7;
      }
      for(const o of list){
        if(o===c) continue;
        const x=o.x-c.x,z=o.z-c.z,f=x*c.dx+z*c.dz;
        if(f>0 && f<9 && Math.abs(x*c.dz-z*c.dx)<.55 && o.dx*c.dx+o.dz*c.dz>.2) gap=Math.min(gap,f-2.1);
      }
      // Whoever is on the crossing goes first.
      for(const w of walkers){
        const x=w.x-c.x,z=w.z-c.z,f=x*c.dx+z*c.dz;
        if(f<.3 || f>13) continue;
        const t=Math.min(3,f/Math.max(1.5,c.v)), across=z*c.dx-x*c.dz, then=across+(w.vz*c.dx-w.vx*c.dz)*t;
        // Between here and there: in the way now, or on the way across.
        if(Math.min(Math.abs(across),Math.abs(then))<1.15 || across*then<0) gap=Math.min(gap,f-1.9);
      }
      if(me.h===undefined || me.h<1){
        const x=me.x-c.x,z=me.z-c.z,f=x*c.dx+z*c.dz, across=z*c.dx-x*c.dz;
        // How soon the two would meet decides how early to move over.
        const closing=c.v-(mx*c.dx+mz*c.dz);
        if(f>-1.2 && f<Math.max(5,Math.min(16,closing*3)) && Math.abs(across+c.off)<1.5 && closing>-.5){
          const way=across+c.off>0?-1:1, room=1.45-Math.abs(across+c.off)*.35;
          const [bx,bz]=[c.x-c.dz*(way*room-c.off),c.z+c.dx*(way*room-c.off)];
          aside=raised(bx,bz)===raised(c.x,c.z) ? way*room : 0;
          want=Math.min(want,2.7);
          if(f>0 && Math.abs(across)<.75) gap=Math.min(gap,f-1.9);
          c.quiet=(c.quiet??0)-dt;
          if(f>1 && f<9 && c.v>1.5 && Math.abs(across)<1 && c.quiet<0){ c.ring=true; c.quiet=5; }
        }
      }
      want=Math.min(want,Math.max(0,gap*.9));
      c.v+=clamp(want-c.v,-4.5*dt,1.3*dt);
      if(c.v<.04 && want<.04) c.v=0;
      const step=c.v*dt;
      c.gone+=step; c.s+=step;
      c.off+=clamp(aside-c.off,-1.1*dt*Math.min(1,c.v+.25),1.1*dt*Math.min(1,c.v+.25));
      for(let i=0;i<4;i++){
        if(c.way){ if(c.s<c.way.L) break; c.s-=c.way.L; c.way=null; c.p=c.then; c.then=c.link=null; }
        else { if(c.s<c.p.L) break; c.link??=this.choose(c.p,raised); c.s-=c.p.L; c.then=c.link.q; c.way=c.link.way; if(!c.way){ c.p=c.then; c.then=c.link=null; } }
      }
      const [x,z,dx,dz]=c.way ? bent(c.way,c.s) : spot(c.p,c.s);
      c.dx=dx; c.dz=dz;
      c.x=x-dz*c.off; c.z=z+dx*c.off;
      const yaw=Math.atan2(-dx,-dz), turn=Math.atan2(Math.sin(yaw-c.yaw),Math.cos(yaw-c.yaw));
      c.yaw+=turn*Math.min(1,dt*7);
      c.lean=(c.lean??0)+(clamp(turn*c.v*.35,-.3,.3)-(c.lean??0))*Math.min(1,dt*5);
      c.still=c.v<.3;
    }
  }
}
