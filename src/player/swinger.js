import * as THREE from 'three';
import {Gait,leaning} from './gait.js';
import {bend} from '../people/poses.js';

/* Aranya, drawn: a body on bones that hangs, flies, climbs and runs, in a suit of broken tiles after the benches of Park Güell;
   and the lines. A city can dress somebody else instead: SWINGER in its scenery.js. */
import { clamp, lerp, wrap } from '../shared/numbers.js';
const V=(...a)=>new THREE.Vector3(...a), ARM=[7,15], LEG=[10,18], MIDDLE=1.1;
const TILES=['#17807c','#e3a02f','#efe4cb','#6a9f4b','#c9643a'];

function suit() {
  const m=new THREE.MeshStandardMaterial({roughness:.42,side:THREE.DoubleSide});
  m.onBeforeCompile=q=>{
    q.uniforms.uTiles={value:TILES.map(c=>new THREE.Color(c))};
    q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;');
    q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vRest; uniform vec3 uTiles[5]; float shard;
      vec3 r3(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }`)
      .replace('#include <color_fragment>',`
      vec3 g=vRest*17., c=floor(g), own=vec3(0.); float d1=9., d2=9.;
      for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) for(int k=-1;k<2;k++){ vec3 o=vec3(i,j,k), h=r3(c+o); float d=length(o+h-fract(g)); if(d<d1){ d2=d1; d1=d; own=c+o; } else if(d<d2) d2=d; }
      vec3 pick=r3(own+7.); int n=int(pick.x*4.99); vec3 tile=n==0?uTiles[0]:n==1?uTiles[1]:n==2?uTiles[2]:n==3?uTiles[3]:uTiles[4];
      // A sash of tiles from the shoulder to the hip, cuffs and knees; the rest is plain dark cloth.
      float sash=1.-smoothstep(.12,.14,abs(vRest.x*.9+(vRest.y-1.2)*.75)), trunk=step(.92,vRest.y)*step(vRest.y,1.5)*step(abs(vRest.x),.24);
      float cuffs=step(.5,abs(vRest.x))+step(vRest.y,.56)*step(.36,vRest.y);
      shard=clamp(max(sash*trunk,cuffs),0.,1.)*smoothstep(.03,.09,d2-d1);
      vec3 cloth=vec3(.045,.05,.065);
      if(vRest.y>1.5) { cloth=uTiles[0]*.55; if(vRest.z<0. && abs(vRest.y-1.635)<.028) cloth=uTiles[1]*1.25; } // a hood and one bright band for the eyes
      diffuseColor.rgb=mix(cloth,tile*(.8+.4*pick.y),shard);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.85,.22,shard);');
  };
  return m;
}
/** A flat band that always turns its broad side to the eye. */
class Band {
  constructor(parent,n,color,width) {
    this.n=n; this.width=width; const g=this.geo=new THREE.BufferGeometry(), I=[]; g.setAttribute('position',this.at=new THREE.BufferAttribute(new Float32Array(n*6),3)); g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*6).map((_,i)=>i%3===1?1:0),3));
    for(let i=0;i<n-1;i++) I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2); g.setIndex(I);
    this.mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true}));
    this.mesh.frustumCulled=false; parent.add(this.mesh);
  }
  /** points: THREE.Vector3, in the world. The band grows with distance so that it never breaks into dots. */
  draw(points,eye) {
    const a=V(), b=V(), P=this.at.array;
    points.forEach((p,i)=>{ a.subVectors(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]); b.subVectors(eye,p); const w=Math.max(this.width,b.length()*.0011); b.cross(a).normalize().multiplyScalar(w);
      P.set([p.x+b.x,p.y+b.y,p.z+b.z,p.x-b.x,p.y-b.y,p.z-b.z],i*6); });
    this.at.needsUpdate=true;
  }
}
/** A turn that lays y along a bone and x along its hinge. */
const frame=(along,hinge)=>{ const y=along.clone().normalize(), x=hinge.clone().addScaledVector(y,-hinge.dot(y)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,x.clone().cross(y))); };
/** A foot that stands on its toes against the wall in front, as climbers do, turned a little out. */
const SOLES=[-1,1].map(side=>{ const z=V(side*.4,.4,-.82).normalize().negate(), x=V(0,1,0).cross(z).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,z.clone().cross(x),z)); });
/** A palm flat on the wall in front, fingers up. At rest the arms hang out to the sides and the palms look down and in. */
const PALMS=[-1,1].map(side=>frame(V(side*.2,.98,0),V(0,0,-1)).multiply(frame(V(side*.71,-.63,-.4),V(-side*.5,-.85,0)).invert()));
const MANTLE=.6;
const STRAIGHT=new THREE.Quaternion(), POINTED=new THREE.Quaternion().setFromAxisAngle(V(1,0,0),-.45), ANKLE=.85;
export class Swinger {
  /** crowd: the people and how they move, see crowd.js. look: who swings, if not Aranya in the suit above. */
  constructor(parent,crowd,look) {
    const person=look ? crowd.list.find(p=>p.name===look.body) : crowd.list[0]; this.person=person; this.gait=new Gait(crowd.clips,person.joints);
    this.root=new THREE.Group(); parent.add(this.root); this.g=new THREE.Group(); this.body=new THREE.Group(); this.body.matrixAutoUpdate=false; this.g.add(this.body); this.root.add(this.g);
    this.bones=this.gait.joints.map(()=>new THREE.Bone()); for(const b of this.bones) this.body.add(b);
    this.mesh=new THREE.SkinnedMesh(...look ? [look.geometry(person),look.material(crowd.map)] : [person.lods[0],suit()]); this.mesh.castShadow=this.mesh.receiveShadow=true; this.mesh.frustumCulled=false; this.body.add(this.mesh);
    this.mesh.bind(new THREE.Skeleton(this.bones,this.gait.joints.map(j=>new THREE.Matrix4().makeTranslation(-j.x,-j.y,-j.z))),new THREE.Matrix4());
    this.bands=[0,1].map(()=>new Band(this.root,12,'#f3efe2',.014)); this.loose=[0,1].map(()=>new Band(this.root,12,'#f3efe2',.014)); this.fallen=[]; this.was=[];
    this.turn=new THREE.Quaternion(); this.air=0; this.hang=0; this.climb=0; this.reach=0; this.phase=0; this.mantle=0; this.time=0; this.crouch=0; this.sink=0; this.last=null;
  }
  rest() { this.last=null; this.was=[]; this.fallen=[]; }
  /** Bends an arm or a leg so that its end comes to `end`, both in the body's own space. Bones only ever turn: every place follows from
      the turns, so nothing stretches. sole: how the foot or the palm is turned, else it follows the shin or the forearm. toe: the same for the toes. */
  limb(root,end,pole,w,sole,toe) {
    if(w<.01) return; const {turns,places,joints}=this.gait, leg=LEG.includes(root), a=places[root], l=joints[root].distanceTo(joints[root+1]), r=joints[root+1].distanceTo(joints[root+2]);
    const e=end.clone().sub(a).clampLength(Math.abs(l-r)+.02,l+r-.002).add(a), m=bend(a,e,pole.clone(),l,r), q=new THREE.Quaternion();
    // The knee is a hinge: thigh and shin turn about one axis, so nothing twists.
    const hinge=e.clone().sub(a).cross(m.clone().sub(a)); if(hinge.lengthSq()<1e-8) hinge.set(1,0,0);
    for(const [j,from,to] of [[root,a,m],[root+1,m,e]]) {
      const rest=joints[j+1].clone().sub(joints[j]), way=to.clone().sub(from);
      if(leg) q.copy(frame(way,hinge)).multiply(frame(rest,V(1,0,0)).invert()); else q.setFromUnitVectors(rest.normalize(),way.normalize());
      turns[j].slerp(q,w);
    }
    if(leg) {
      const bent=turns[root+3].clone().premultiply(turns[root+2].clone().invert()), shin=turns[root+1];
      q.copy(sole ?? shin.clone().multiply(POINTED)); turns[root+2].slerp(q,w);
      // An ankle gives only so much. The toes go with the foot, as one piece.
      const ankle=shin.clone().invert().multiply(turns[root+2]), angle=ankle.angleTo(STRAIGHT); if(!toe && angle>ANKLE) turns[root+2].copy(shin).multiply(STRAIGHT.clone().slerp(ankle,ANKLE/angle));
      if(toe) turns[root+3].slerp(toe,w); else turns[root+3].copy(turns[root+2]).multiply(bent.slerp(STRAIGHT,w));
    } else turns[root+2].slerp(sole ?? q,w);
    for(let j=root;j<root+(leg ? 3 : 2);j++) places[j+1].copy(joints[j+1]).sub(joints[j]).applyQuaternion(turns[j]).add(places[j]);
  }
  update(me,dt,s,eye,first) {
    if(!this.last) { this.gait.reset(); this.last=me.yaw; this.air=this.hang=this.climb=0; }
    const {gait}=this, k=n=>1-Math.exp(-dt*n), rate=dt>0 ? wrap(me.yaw-this.last)/dt : 0; this.last=me.yaw;
    const up=!s.ground, roped=s.lines.length>0, wall=!!s.wall, [vx,vy,vz]=s.v, sin=Math.sin(me.yaw), cos=Math.cos(me.yaw), ahead=vx*sin-vz*cos;
    if(this.was.up && !up) this.sink=clamp(this.was.vy/-16); this.sink*=1-k(5); this.crouch+=(this.sink-this.crouch)*k(18); this.was.up=up; this.was.vy=vy;
    const pace=Math.hypot(vx,vy,vz); this.fast=wall && pace>(this.fast ? 2.6 : 3.3); this.sprint=(this.sprint??0)+((this.fast ? 1 : 0)-(this.sprint??0))*k(9);
    gait.step(dt,{v:this.fast ? Math.min(pace,7) : up ? 0 : clamp(ahead,-9,9),rate:up ? 0 : rate,air:false}); gait.pose();
    this.air+=((up && !wall ? 1 : 0)-this.air)*k(10); this.hang+=((roped ? 1 : 0)-this.hang)*k(12); this.climb+=((wall ? 1 : 0)-this.climb)*k(12);
    // The hanging body lines up with its rope, the flying one with its way.
    const want=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),-me.yaw), away=V();
    if(roped) { for(const l of s.lines) { const a=l.pivot ?? l.at; away.add(V(a[0]-s.p[0],a[1]-s.p[1],a[2]-s.p[2]).normalize()); }; away.normalize(); away.y=Math.max(.25,away.y); want.premultiply(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),away.normalize())); }
    else if(up && !wall) want.multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),-clamp(-vy/16-.1,0,1.9)*clamp(ahead/6,.3)));
    let lift=MIDDLE;
    if(this.fast) { // running on the wall: feet on it, head out over the street
      const n=V(s.wall[0],0,s.wall[1]), f=V(vx,vy,vz).addScaledVector(n,-(vx*n.x+vz*n.z)).normalize(), r=f.clone().cross(n).normalize(); n.lerp(V(0,1,0),.3).addScaledVector(f,-n.dot(f)).normalize(); r.crossVectors(f,n).normalize(); lift=MIDDLE*(n.x*s.wall[0]+n.z*s.wall[1]);
      want.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r,n,f.negate()));
    }
    this.turn.slerp(want,k(wall ? 10 : up ? 7 : 16)); this.g.quaternion.copy(this.turn);
    const mid=V(...s.p).add(V(...s.shift)); if(wall) mid.addScaledVector(V(s.wall[0],0,s.wall[1]),lerp(.07,lift-.34,this.sprint));
    this.g.position.copy(mid).sub(V(0,MIDDLE,0).applyQuaternion(this.turn)); if(!up) this.g.position.set(me.x+s.shift[0],me.y+s.shift[1],me.z+s.shift[2]);
    const back=this.turn.clone().invert(), local=p=>p.sub(this.g.position).applyQuaternion(back), {places}=gait, base=1-this.climb;
    const thrust=clamp(s.thrust/.3)*this.air;
    const tuck=clamp(.5+vy/12), kick=clamp(vy/9,-1), fall=clamp(-vy/18);
    // Over the top of a wall: it was there a moment ago and the body goes on into where it was.
    if(this.was.wall && !wall && !s.ground && vx*this.was.wall[0]+vz*this.was.wall[1]<0) this.mantle=MANTLE;
    this.was.wall=s.wall; this.mantle=Math.max(0,this.mantle-dt); this.time+=dt;
    const over=Math.sin(Math.PI*this.mantle/MANTLE);
    const crawl=this.climb*(1-this.sprint), step=lerp(.13,.22,clamp(pace/3)), way=V(vx,vy,vz).applyQuaternion(back); way.z=0; way.normalize(); if(crawl>.01) this.phase+=Math.min(pace,3.5)*dt/(4*step); // two steps of 2 × step each
    // On a wall the weight goes from one side to the other with every hold, and the eyes go where the body is going.
    const at=places.map(p=>p.clone()), moving=clamp(pace/.6);
    if(crawl>.01) {
      const sway=Math.sin(this.phase*2*Math.PI)*.055*moving, rise=(Math.abs(Math.cos(this.phase*2*Math.PI))-.6)*.05*moving+Math.sin(this.time*1.9)*.008*(1-moving);
      for(const p of places) { p.x+=sway*crawl; p.y+=rise*crawl; }
      const look=new THREE.Quaternion().setFromEuler(new THREE.Euler((.2+way.y*.45*moving)*crawl,(-way.x*.7*moving+Math.sin(this.time*.55)*.8*(1-moving))*crawl,0,'YXZ'));
      gait.turns[5].premultiply(look); gait.turns[4].premultiply(new THREE.Quaternion().slerp(look,.5));
      places[5].copy(gait.joints[5]).sub(gait.joints[4]).applyQuaternion(gait.turns[4]).add(places[4]);
    }
    [-1,1].forEach((side,i)=>{
      const shoulder=places[ARM[i]].clone(), hip=places[LEG[i]].clone();
      // In the air: arms out, and closer to the body the faster it drops; legs drawn up when rising.
      this.limb(ARM[i],shoulder.clone().add(V(side*lerp(.46,.2,fall),lerp(.02,-.3,fall),lerp(-.16,.32,fall))),V(side*.4,-.2,.8),this.air*(1-this.hang));
      this.limb(LEG[i],hip.clone().add(V(side*.07,lerp(-.78,-.5,i ? tuck : tuck*.25),lerp(.22,-.28,i ? tuck : 0))),V(side*.12,.1,-1),this.air*(1-this.hang));
      // Pushing off the air: both arms have just pulled back past the hips.
      if(thrust>.01) this.limb(ARM[i],shoulder.clone().add(V(side*.22,-.38,.22)),V(side*.5,.1,.8),thrust*(1-this.hang));
      // On the ropes: legs swing forward on the way up and trail on the way down.
      this.limb(LEG[i],hip.clone().add(V(side*.06,-.66-.1*i,-.32*kick+(i ? -.12 : .1))),V(side*.12,.1,-1),this.hang);
      const line=roped && (s.lines.find(l=>l.side===side) ?? (s.lines.length===1 && s.lines[0]));
      if(line) { const to=local(V(...line.at)).sub(shoulder).normalize(); if(s.lines.length===1 && side!==line.side) to.multiplyScalar(.8); this.limb(ARM[i],to.multiplyScalar(.53).add(shoulder),V(side*.7,-.3,.4),this.hang); }
      // On the wall: hand over hand, a hand with the opposite foot. What holds stays where it is while the body moves on.
      if(crawl>.01) {
        const wave=q=>{ q-=Math.floor(q); return q<.5 ? [1-4*q,0] : [-Math.cos((q-.5)*2*Math.PI),Math.sin((q-.5)*2*Math.PI)]; };
        const [h,a]=wave(this.phase+(i ? .5 : 0)), [f,b]=wave(this.phase+(i ? 0 : .5));
        this.limb(ARM[i],at[ARM[i]].clone().add(V(side*.12+way.x*step*h,.27+way.y*step*h,-.37+a*.09)),V(side*.7,-.8,.45),crawl,PALMS[i]);
        this.limb(LEG[i],at[LEG[i]].clone().add(V(side*.13+way.x*step*f,-.56+way.y*step*f,-.2+b*.08)),V(side*.8,.25,.3),crawl,SOLES[i]);
      }
      // Topping out: both hands press down by the hips and one knee comes over the edge.
      if(over>.01) {
        this.limb(ARM[i],shoulder.clone().add(V(side*.2,-.47,-.2)),V(side*.8,.2,.7),over);
        this.limb(LEG[i],hip.clone().add(i ? V(side*.18,-.5,-.34) : V(side*.1,-.8,.12)),V(side*(i ? .5 : .1),.3,-1),over*.8);
      }
    });
    const m=leaning(gait,this.body.matrix); if(this.crouch>.02 && !up) { // the hips sink, the feet stay as they are
      const w=clamp(this.crouch/.2), feet=LEG.map(j=>[places[j+2].clone(),gait.turns[j+2].clone(),gait.turns[j+3].clone(),places[j+1].clone().multiplyScalar(2).sub(places[j]).sub(places[j+2]).add(V(0,0,-.08))]), d=this.crouch*.3; for(const p of places) p.y-=d;
      [-1,1].forEach((side,i)=>this.limb(LEG[i],feet[i][0],feet[i][3],w,feet[i][1],feet[i][2]));
    }
    this.body.matrixWorldNeedsUpdate=true;
    this.bones.forEach((b,i)=>{ b.position.copy(places[i]); b.quaternion.copy(gait.turns[i]); });
    this.g.visible=!first; this.g.updateMatrixWorld(true);
    this.ropes(me,dt,s,eye,first);
  }
  hand(i,s,first) { if(first) { const y=s.yaw; return V(s.p[0]+Math.sin(y)*.35+Math.cos(y)*(i ? .38 : -.38),s.p[1]+.35,s.p[2]-Math.cos(y)*.35+Math.sin(y)*(i ? .38 : -.38)); } return this.gait.places[ARM[i]+2].clone().applyMatrix4(this.body.matrixWorld); }
  ropes(me,dt,s,eye,first) {
    if(s.thrust>(this.pushed??0)) for(const i of [0,1]) { // two lines thrown ahead and pulled at: they hold nothing, and fall
      const c=Math.cos(s.yaw), n=Math.sin(s.yaw), from=this.hand(i,s,first), k=i ? 1 : -1; this.fallen[i]={at:from.clone().add(V(n*11+c*k*2.2,1.5,-c*11+n*k*2.2)),end:from,v:V(...s.v),age:.25};
    }
    this.pushed=s.thrust;
    const now=[null,null]; s.lines.forEach(l=>{ now[l.side<0 ? 0 : 1]=l; });
    this.bands.forEach((band,i)=>{
      const l=now[i]; if(this.was[i] && this.was[i]!==l) this.fallen[i]={at:V(...this.was[i].at),end:this.was[i].end,v:V(...s.v).multiplyScalar(.5),age:0};
      this.was[i]=l; band.mesh.visible=!!l; if(!l) return;
      const from=this.hand(i,s,first), to=V(...l.at), shot=clamp(l.age/.09), tip=from.clone().lerp(to,shot), slack=Math.max(0,l.long-from.distanceTo(to)-MIDDLE), P=[];
      for(let k=0;k<12;k++) { const t=k/11, p=from.clone().lerp(tip,t); p.y-=Math.min(3,Math.sqrt(slack*from.distanceTo(to))*.45)*4*t*(1-t)*shot; P.push(p); }
      l.end=from; band.draw(P,eye);
    });
    // What was let go falls against the wall and fades.
    this.loose.forEach((band,i)=>{ const f=this.fallen[i]; band.mesh.visible=!!f; if(!f) return; f.age+=dt; if(f.age>.9 || !f.end) { this.fallen[i]=null; band.mesh.visible=false; return; } f.v.y-=9.81*dt; f.end.addScaledVector(f.v,dt); const P=[]; for(let k=0;k<12;k++) { const t=k/11, p=f.end.clone().lerp(f.at,t); p.y-=Math.sin(t*Math.PI)*f.age*2; P.push(p); } band.mesh.material.opacity=1-f.age/.9; band.draw(P,eye); });
  }
}
