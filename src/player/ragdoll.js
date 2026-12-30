import {Matrix4,Quaternion,Vector3} from 'three';
import {smoothstep as ease} from '../shared/numbers.js';

/* A thrown body: fifteen weights held together at the lengths of the bones, that fall, hit the street and the walls, come to
   rest and get up again. No drawing here, so it can be tested by itself. It reads and writes the 22 bones of the crowd. */
const PARENT=[-1,0,1,2,3,4,3,6,7,8,0,10,11,12,3,14,15,16,0,18,19,20];
const WEIGHTS=[0,3,5,7,8,9,10,11,12,15,16,17,18,19,20]; // pelvis, chest, head, then each arm and leg
const STEP=1/120, GRAVITY=9.81, LIE=1.1, LONGEST=3.2, UP=1.4;
const V=(...a)=>new Vector3(...a), X=V(1,0,0), Y=V(0,1,0);
const RADIUS={0:.13,3:.14,5:.11,7:.09,15:.09,8:.05,16:.05,9:.04,17:.04,10:.1,18:.1,11:.065,19:.065,12:.06,20:.06};
// pairs that keep their distance: the bones, and the braces that make chest and hips two blocks
const RIGID=[[0,10],[0,18],[10,18],[3,7],[3,15],[7,15],[0,3],[3,10],[3,18],[3,5],[7,8],[8,9],[15,16],[16,17],[10,11],[11,12],[18,19],[19,20]];
const SOFT=[[0,7],[0,15],[7,18],[15,10],[7,10],[15,18],[5,7],[5,15]];
// pairs that come no closer than this share of their length at rest: nothing folds up into itself
const APART=[[7,9,.45],[15,17,.45],[10,12,.5],[18,20,.5],[0,5,.8],[11,19,.7],[9,0,.3],[17,0,.3]];

/** A turn that lays x from hip to hip or shoulder to shoulder and y up the back. */
function frame(left,right,low,high) {
  const x=right.clone().sub(left).normalize(), y=high.clone().sub(low);
  y.addScaledVector(x,-y.dot(x)).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,x.clone().cross(y)));
}

export class Ragdoll {
  /** joints: the body at rest. places, turns: how it is now, in the world. v: how fast it goes, in m/s. */
  constructor(joints,places,turns,v) {
    this.joints=joints.map(j=>V(...(Array.isArray(j) ? j : j.toArray())));
    this.offsets=this.joints.map((j,i)=>i ? j.clone().sub(this.joints[PARENT[i]]) : j.clone());
    this.places=places.map(p=>p.clone()); this.turns=turns.map(q=>q.clone());
    const low=places[0].y;
    this.p=[]; this.was=[];
    for(const j of WEIGHTS) {
      const p=places[j].clone(); this.p[j]=p;
      // The vehicle stops and the body does not: what is high up goes on faster, and so it turns over.
      const throwing=1+(p.y-low)*.45, up=2.2+(p.y-low)*1.2;
      this.was[j]=p.clone().sub(V(v[0]*throwing,v[1]+up,v[2]*throwing).multiplyScalar(STEP));
    }
    const long=(a,b)=>places[a].distanceTo(places[b]), rest=(a,b)=>this.joints[a].distanceTo(this.joints[b]);
    this.links=[...RIGID.map(([a,b])=>[a,b,rest(a,b),1]),...SOFT.map(([a,b])=>[a,b,long(a,b),.12])];
    this.apart=APART.map(([a,b,share])=>[a,b,rest(a,b)*share]);
    this.age=0; this.still=0; this.left=0; this.up=null; this.done=false; this.hit=0;
  }
  /** Where the hips are. */
  get at() { return this.places[0]; }
  /** floor(x, z, y): how high one can stand there. walls(point, radius, floor): pushes a point out of what is solid and says so.
      yaw: which way to face when up again. */
  step(dt,{floor,walls=()=>null,yaw=0}) {
    if(this.done || dt<=0) return;
    this.age+=dt;
    if(this.up) return this.rise(dt);
    for(this.left+=Math.min(dt,.05);this.left>=STEP;this.left-=STEP) this.tick(floor,walls);
    this.solve();
    let fast=0;
    for(const j of WEIGHTS) fast=Math.max(fast,this.p[j].distanceTo(this.was[j])/STEP);
    this.still=fast<.7 ? this.still+dt : 0;
    if(this.age>LIE && this.still>.45 || this.age>LONGEST) this.getUp(floor,yaw);
  }
  tick(floor,walls) {
    const {p,was}=this;
    for(const j of WEIGHTS) {
      const now=p[j], x=now.x, y=now.y, z=now.z;
      now.x+=(x-was[j].x)*.999; now.y+=(y-was[j].y)*.999-GRAVITY*STEP*STEP; now.z+=(z-was[j].z)*.999;
      was[j].set(x,y,z);
    }
    for(let n=0;n<6;n++) {
      for(const [a,b,long,stiff] of this.links) this.hold(p[a],p[b],long,stiff);
      for(const [a,b,near] of this.apart) if(p[a].distanceTo(p[b])<near) this.hold(p[a],p[b],near,1);
    }
    this.hinges();
    for(const j of WEIGHTS) {
      const now=p[j], r=RADIUS[j], under=floor(now.x,now.z,was[j].y)+r;
      if(now.y<under) {
        const down=(was[j].y-now.y)/STEP;
        if(down>this.hit) this.hit=down;
        now.y=under;
        // no bounce to speak of, and the ground grips
        was[j].set(now.x-(now.x-was[j].x)*.94,now.y+(now.y-was[j].y)*.15,now.z-(now.z-was[j].z)*.94);
      }
      const point={x:now.x,z:now.z};
      if(walls(point,r,under-r)) {
        now.x=point.x; now.z=point.z;
        was[j].x=now.x-(now.x-was[j].x)*.4; was[j].z=now.z-(now.z-was[j].z)*.4;
      }
    }
  }
  hold(a,b,long,stiff) {
    const x=b.x-a.x, y=b.y-a.y, z=b.z-a.z, d=Math.hypot(x,y,z) || 1, k=(d-long)/d*.5*stiff;
    a.x+=x*k; a.y+=y*k; a.z+=z*k; b.x-=x*k; b.y-=y*k; b.z-=z*k;
  }
  /** Knees bend backwards only, elbows forwards only. */
  hinges() {
    const {p}=this, front=p[3].clone().sub(p[0]).cross(p[18].clone().sub(p[10])).normalize(); // up × right = ahead
    for(const [a,m,b,sign] of [[10,11,12,1],[18,19,20,1],[7,8,9,-1],[15,16,17,-1]]) {
      const line=p[b].clone().sub(p[a]), t=Math.max(0,Math.min(1,p[m].clone().sub(p[a]).dot(line)/line.lengthSq()));
      const out=p[m].clone().sub(p[a]).addScaledVector(line,-t), wrong=-out.dot(front)*sign;
      if(wrong<=0) continue;
      p[m].addScaledVector(front,wrong*sign*.5);
      p[a].addScaledVector(front,-wrong*sign*.25); p[b].addScaledVector(front,-wrong*sign*.25);
    }
  }
  /** From the weights to the turns of the bones. Bones only turn, so nothing stretches. */
  solve() {
    const {p,turns,places,offsets,joints}=this;
    const hips=frame(p[10],p[18],p[0],p[3]), chest=frame(p[7],p[15],p[0],p[3]);
    turns[0].copy(hips); turns[1].copy(hips).slerp(chest,.33); turns[2].copy(hips).slerp(chest,.67);
    for(const j of [3,6,14]) turns[j].copy(chest);
    const aim=(j,to,parent,out=turns[j])=>{
      const rest=joints[to].clone().sub(joints[j]).normalize().applyQuaternion(parent);
      return out.setFromUnitVectors(rest,p[to].clone().sub(p[j]).normalize()).multiply(parent);
    };
    const head=joints[5].clone().sub(joints[3]).normalize().applyQuaternion(chest);
    turns[5].setFromUnitVectors(head,p[5].clone().sub(p[3]).normalize()).multiply(chest);
    turns[4].copy(chest).slerp(turns[5],.5);
    for(const arm of [7,15]) { aim(arm,arm+1,chest); aim(arm+1,arm+2,turns[arm]); turns[arm+2].copy(turns[arm+1]); }
    for(const leg of [10,18]) { aim(leg,leg+1,hips); aim(leg+1,leg+2,turns[leg]); turns[leg+2].copy(turns[leg+1]); turns[leg+3].copy(turns[leg+1]); }
    this.spread(p[0]);
  }
  spread(hip) {
    const {turns,places,offsets}=this;
    places[0].copy(hip);
    for(let j=1;j<22;j++) places[j].copy(offsets[j]).applyQuaternion(turns[PARENT[j]]).add(places[PARENT[j]]);
  }
  /** Up in two moves: onto the feet in a crouch, then straight. */
  getUp(floor,yaw) {
    const face=new Quaternion().setFromAxisAngle(Y,-yaw), rx=a=>face.clone().multiply(new Quaternion().setFromAxisAngle(X,a));
    const crouch=Array.from({length:22},()=>face.clone());
    for(const [j,a] of [[0,-.3],[1,-.45],[2,-.55],[3,-.65],[4,-.4],[5,-.2],[6,-.65],[14,-.65]]) crouch[j]=rx(a);
    for(const arm of [7,15]) { crouch[arm]=rx(.25); crouch[arm+1]=crouch[arm+2]=rx(.9); }
    for(const leg of [10,18]) { crouch[leg]=rx(1.25); crouch[leg+1]=rx(-.8); crouch[leg+2]=crouch[leg+3]=face.clone(); }
    const x=this.places[0].x, z=this.places[0].z, y=floor(x,z,this.places[0].y);
    const stand=Array.from({length:22},()=>face.clone());
    // at rest the arms stick out to the sides: standing, they hang
    for(const [arm,side] of [[7,-1],[15,1]]) {
      const down=new Quaternion().setFromUnitVectors(this.joints[arm+2].clone().sub(this.joints[arm]).normalize(),V(side*.12,-1,0).normalize());
      for(let j=arm;j<arm+3;j++) stand[j].copy(face).multiply(down);
    }
    this.up={t:0, x, y, z, from:this.turns.map(q=>q.clone()), hip:this.places[0].clone(), crouch, stand};
  }
  rise(dt) {
    const up=this.up, {turns,places,joints}=this;
    up.t+=dt;
    const a=ease(0,UP*.55,up.t), b=ease(UP*.55,UP,up.t);
    for(let j=0;j<22;j++) turns[j].copy(up.from[j]).slerp(up.crouch[j],a).slerp(up.stand[j],b);
    this.spread(V());
    // the feet find the ground: the hips go as high as the legs, as they are turned, ask
    const feet=joints[12].y, onFeet=feet-Math.min(places[12].y,places[20].y);
    const hip=V(up.x,up.y+onFeet,up.z), lying=up.hip.y;
    hip.y=lying+(hip.y-lying)*ease(0,UP*.4,up.t);
    this.spread(hip);
    // nothing goes through the street on the way up
    const sunk=up.y+.04-Math.min(...places.map(p=>p.y));
    if(sunk>0) for(const p of places) p.y+=sunk;
    if(up.t>=UP) this.done=true;
  }
}
