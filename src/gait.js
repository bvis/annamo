import {Matrix4,Quaternion,Vector3} from 'three';
import {bend,UMBRELLA_ARM as ARM} from './poses.js';

/* How the player stands, walks and runs on foot. The recorded movements in models/playerClips.json (made by
   tools/models/player_clips.mjs) share one stride: at the same phase the same foot is down in all of them. So they can be
   mixed by speed, and the stride grows with the mix, which keeps the feet from sliding. */
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=(a,b,v)=>{ const t=clamp((v-a)/(b-a)); return t*t*(3-2*t); };
const PARENT=[-1,0,1,2,3,4,3,6,7,8,0,10,11,12,3,14,15,16,0,18,19,20];
const NAMES=['idle','walk','run','sprint'];
/** Knees up, both feet off the ground: the moment of the run held during a hop. */
const FLIGHT=.17;
/** Where one foot passes the other. A walk starts from here. */
const PASSING=.98;

/** Shares of the four clips at a speed in m/s. */
export function mix(speed) {
  const moving=ease(.05,.8,speed), run=ease(1.8,2.9,speed), sprint=ease(3.2,6.4,speed);
  return [1-moving,moving*(1-run),moving*run*(1-sprint),moving*run*sprint];
}

/** Metres covered by one stride of two steps. */
export function strideAt(speed,strides=[0,1.59,2.64,3.78]) {
  const w=mix(Math.max(.3,Math.abs(speed)));
  return w.reduce((sum,v,i)=>sum+v*strides[i],0);
}

export function readClips(data) {
  return {frames:data.frames,list:NAMES.map(name=>{
    const c=data.clips[name], raw=Uint8Array.from(atob(c.turns),x=>x.charCodeAt(0));
    return {name,stride:c.stride,time:c.time,hips:c.hips,turns:Float32Array.from(new Int16Array(raw.buffer),v=>v/32767)};
  })};
}

export class Gait {
  constructor(clips,joints) {
    this.clips=clips; this.joints=joints.map(j=>new Vector3(...j));
    this.offsets=this.joints.map((j,i)=>i ? j.clone().sub(this.joints[PARENT[i]]) : j.clone());
    this.turns=joints.map(()=>new Quaternion()); this.places=joints.map(()=>new Vector3());
    this.strides=clips.list.map(c=>c.stride);
    this.reset();
  }
  reset() {
    this.phase=PASSING; this.time=0; this.weights=[1,0,0,0];
    this.air=0; this.lean=0; this.tip=0; this.raised=0; this.pace=0; this.turning=0;
    this.sum=new Float32Array(22*4); this.hip=new Vector3();
  }
  /** v: speed, forwards or back; rate: how fast the body turns to the right, in radians a second. */
  step(dt,{v=0,rate=0,air=false,umbrella=false}) {
    if(dt<=0) return;
    const follow=k=>1-Math.exp(-dt*k), speed=Math.abs(v), before=this.pace;
    this.time+=dt;
    this.pace+=(v-this.pace)*follow(14);
    // Turning on the spot takes small steps.
    const spot=ease(.3,1.8,Math.abs(rate))*(1-ease(.1,.8,speed));
    this.turning+=(spot-this.turning)*follow(9);
    const wanted=mix(speed);
    const moving=1-this.weights[0];
    if(moving<.04 && this.turning<.04) this.phase=PASSING;
    for(let i=0;i<4;i++) this.weights[i]+=(wanted[i]-this.weights[i])*follow(11);
    if(speed<.05 && 1-this.weights[0]<.01) this.weights=[1,0,0,0];
    this.air+=((air?1:0)-this.air)*follow(air?14:11);
    if(!air) {
      const stride=this.weights.reduce((sum,w,i)=>sum+w*this.strides[i],0);
      this.phase+=v*dt/Math.max(.55,stride)+Math.abs(rate)*this.turning*dt*.34;
      this.phase-=Math.floor(this.phase);
    }
    this.lean+=(clamp(v*rate/9.81*.3,-.15,.15)-this.lean)*follow(6);
    this.tip+=(clamp((this.pace-before)/dt*.014,-.1,.1)-this.tip)*follow(7);
    this.raised+=((umbrella?1:0)-this.raised)*follow(8);
  }
  add(clip,phase,weight) {
    if(weight<.001) return;
    const F=this.clips.frames, f=(phase-Math.floor(phase))*F, a=Math.floor(f)%F, b=(a+1)%F, t=f-Math.floor(f), {turns,hips}=clip, sum=this.sum;
    this.hip.x+=(hips[a*3]*(1-t)+hips[b*3]*t)*weight;
    this.hip.y+=(hips[a*3+1]*(1-t)+hips[b*3+1]*t)*weight;
    this.hip.z+=(hips[a*3+2]*(1-t)+hips[b*3+2]*t)*weight;
    for(let j=0;j<22;j++) {
      const p=(a*22+j)*4, q=(b*22+j)*4, o=j*4;
      let near=0, side=0;
      for(let k=0;k<4;k++) near+=turns[p+k]*turns[q+k];
      const s=near<0 ? -t : t;
      for(let k=0;k<4;k++) side+=(turns[p+k]*(1-t)+turns[q+k]*s)*sum[o+k];
      const w=side<0 ? -weight : weight;
      for(let k=0;k<4;k++) sum[o+k]+=(turns[p+k]*(1-t)+turns[q+k]*s)*w;
    }
  }
  /** Works out where the bones are now: a turn and a place for each. grip: the umbrella's handle. */
  pose(grip) {
    const {turns,places,offsets,clips}=this, list=clips.list, air=this.air*.8, step=this.turning*.45;
    this.sum.fill(0); this.hip.set(0,0,0);
    const [idle,...rest]=this.weights;
    this.add(list[0],this.time/list[0].time,idle*(1-step)*(1-air));
    rest.forEach((w,i)=>this.add(list[i+1],this.phase,(w+(i===0?idle*step:0))*(1-air)));
    this.add(list[2],FLIGHT,air);
    for(let j=0;j<22;j++) {
      turns[j].fromArray(this.sum,j*4).normalize();
      if(j) places[j].copy(offsets[j]).applyQuaternion(turns[PARENT[j]]).add(places[PARENT[j]]);
      else places[0].copy(this.hip);
    }
    if(grip && this.raised>.01) this.hold(grip);
  }
  /** The right hand goes up to the umbrella. */
  hold(grip) {
    const {turns,places,joints}=this, shoulder=places[ARM], l=joints[ARM].distanceTo(joints[ARM+1]), r=joints[ARM+1].distanceTo(joints[ARM+2]);
    const hand=places[ARM+2].clone().lerp(grip,this.raised).sub(shoulder).clampLength(Math.abs(l-r)+.001,l+r-.001).add(shoulder);
    const elbow=bend(shoulder,hand,new Vector3(.6,-1,.25),l,r), q=new Quaternion();
    for(const [j,from,to] of [[ARM,shoulder,elbow],[ARM+1,elbow,hand]]) {
      q.setFromUnitVectors(joints[j+1].clone().sub(joints[j]).normalize(),to.clone().sub(from).normalize());
      turns[j].slerp(q,this.raised);
    }
    turns[ARM+2].slerp(q,this.raised);
    places[ARM+1].copy(elbow); places[ARM+2].copy(hand);
  }
}

/** The whole body leans about the feet: into a bend, and forwards when it speeds up. */
export const leaning=(gait,out=new Matrix4())=>{
  const a=new Matrix4().makeRotationZ(-gait.lean);
  return out.makeRotationX(-gait.tip).premultiply(a);
};
