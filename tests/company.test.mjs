import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {ASIDE,beside,company,fade,follow,opposite,pause,reason,round} from '../src/people/company.js';
import {CHAT,PHONE,POSE_COUNT,SNAP,TALK,poseRow,shuffled,streetPoses,variants} from '../src/people/poses.js';
import {slab} from '../src/people/phones.js';

const chance=(seed=7)=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const dt=1/60, wide=()=>true;
/** The first of two walks along the z axis, the friend keeps up. */
function stroll(seconds,free,see=()=>{}) {
  const rnd=chance(), lead={x:0,z:0,yaw:0,vx:0,vz:-1.3}, q={x:.6,z:0,yaw:0,vx:0,vz:-1.3,ph:0};
  for(let t=0;t<seconds;t+=dt) {
    lead.z+=lead.vz*dt;
    const at=beside(q,lead,dt,free,rnd), was=[q.x,q.z];
    follow(q,at.x,at.z,dt,{ux:lead.vx,uz:lead.vz,yaw:0});
    see(q,lead,Math.hypot(q.x-was[0],q.z-was[1])/dt,t);
  }
  return {q,lead};
}
test('friends walk side by side and keep step with each other',()=>{
  stroll(20,wide,(q,o,v,t)=>{ if(t>3) { assert.ok(Math.abs(Math.hypot(q.x-o.x,q.z-o.z)-ASIDE)<.05); assert.ok(Math.abs(v-1.3)<.1); assert.ok(Math.abs(q.yaw)<.1); } });
});
test('where the pavement gets narrow one falls behind, and comes back beside the other',()=>{
  const narrow=(x,z)=>z>-10 || z<-22 || Math.abs(x)<.4;
  let file=0, out=0, fast=0;
  const {q,lead}=stroll(30,narrow,(q,o,v)=>{ if(q.z<-11 && q.z>-21) { file+=dt; if(Math.abs(q.x)>.45) out+=dt; } fast=Math.max(fast,v); });
  assert.ok(file>5 && out<.2,`${out.toFixed(2)} s beside the pavement`);
  assert.ok(Math.abs(Math.abs(q.x-lead.x)-ASIDE)<.06);
  assert.ok(fast<2.5);
});
test('one goes to a shop window that lies ahead, faces the glass and is not sent to one passed or taken',()=>{
  const rnd=chance(), pane={x:2,z:-1,nx:-1,nz:0}, q={x:0,z:0,yaw:0,ph:0};
  const stop=reason(q,[pane],wide,undefined,rnd);
  assert.equal(stop.kind,'window');
  assert.equal(reason(q,[{...pane,z:1}],wide),null);
  assert.equal(reason(q,[pane],()=>false),null);
  assert.equal(reason(q,[pane],wide,()=>true),null);
  assert.equal(reason(q,[{...pane,nx:1}],wide),null,'the back of a wall');
  let there=false; for(let t=0;t<6;t+=dt) there=follow(q,stop.x,stop.z,dt,{yaw:stop.yaw,most:1.2});
  assert.ok(there && Math.hypot(q.x-stop.x,q.z-stop.z)<.12);
  assert.ok(-Math.sin(q.yaw)>.99,'looks at the glass');
  const mate=company(stop,q,1,wide);
  assert.ok(Math.abs(Math.hypot(mate.x-stop.x,mate.z-stop.z)-.72)<.01 && Math.abs(mate.x-stop.x)<1e-9);
});
test('two who stop to talk face each other',()=>{
  const lead={x:0,z:0,yaw:0}, q={x:.64,z:0,yaw:0,ph:0}; lead.mate=q;
  assert.equal(pause(lead).kind,'chat'); assert.equal(pause({x:0,z:0,yaw:0}).kind,'phone');
  for(let t=0;t<4;t+=dt) { const at=opposite(lead,q,wide); follow(q,at.x,at.z,dt,{yaw:at.yaw}); }
  const d=Math.hypot(q.x,q.z); assert.ok(d>.85 && d<1.05);
  assert.ok((-Math.sin(q.yaw)*-q.x-Math.cos(q.yaw)*-q.z)/d>.99);
});
test('a change of pose fades within half a second',()=>{
  const q={}; assert.equal(fade(q,-1,.3,dt),null);
  const f=fade(q,TALK,.1,dt); assert.equal(f[0],-1); assert.equal(f[1],.3); assert.ok(f[2]>.9);
  let last=f[2]; for(let i=0;i<30;i++) { const g=fade(q,TALK,.1,dt); if(g) { assert.ok(g[2]<last); last=g[2]; } }
  assert.equal(fade(q,TALK,.1,dt),null);
});
test('talking hands and the phone are where a body can hold them',()=>{
  const d=JSON.parse(readFileSync('public/models/people.json')), F=d.frames;
  const table=new Float32Array(Uint8Array.from(Buffer.from(d.table,'base64')).buffer), {people,walk}=shuffled(d.people,table,F);
  assert.equal(people.length,d.people.length); assert.equal(new Set(people).size,people.length); assert.equal(people.at(-1),d.people.at(-1));
  people.forEach((p,i)=>{ const from=d.people.indexOf(p), n=F*264; assert.deepEqual(walk.slice(i*n,i*n+24),table.slice(from*n,from*n+24)); });
  assert.equal(people.slice(0,variants).filter(p=>/^Male/.test(p.name)).length,variants/2);
  const count=people.length-1, poses=streetPoses(new Float32Array(2*(count+1)*F*264),people,F);
  // A phone's texture may be no taller than 4096 on older devices.
  assert.ok((2*(count+1)+POSE_COUNT*variants+2*count)*F/2<=4096); // two moments a row
  const joint=(pose,w,f,j)=>{ const o=((poseRow(pose,w,count)*F+f)*22+j)*12, J=people[w].joints[j]; return new Vector3(...[0,4,8].map(r=>poses[o+r]*J[0]+poses[o+r+1]*J[1]+poses[o+r+2]*J[2]+poses[o+r+3])); };
  for(let w=0;w<variants;w++) {
    const J=people[w].joints.map(v=>new Vector3(...v)); let low=9, high=0, last=null;
    for(let f=0;f<F;f++) {
      for(const pose of [TALK,PHONE,SNAP,CHAT]) for(const a of [7,15,10,18]) for(const j of [a,a+1])
        assert.ok(Math.abs(joint(pose,w,f,j).distanceTo(joint(pose,w,f,j+1))-J[j].distanceTo(J[j+1]))<.004);
      const h=joint(TALK,w,f,17); low=Math.min(low,h.y); high=Math.max(high,h.y);
      if(last) assert.ok(h.distanceTo(last)<.13,`hand jumps ${h.distanceTo(last)}`); last=h;
      for(const j of [12,20]) assert.ok(joint(TALK,w,f,j).distanceTo(J[j])<.02,'feet stay');
    }
    assert.ok(high-low>.12,'hands move while talking');
    const m=slab(poses,w,poseRow(PHONE,w,count)*F,people[w].joints).elements, eyes=joint(PHONE,w,0,5);
    const away=eyes.distanceTo(new Vector3(m[12],m[13],m[14]));
    assert.ok(away>.25 && away<.6,`phone ${away.toFixed(2)} m from the head`);
    assert.ok(m[14]<-.15 && m[9]>.3,'in front of the body, face up');
    const s=slab(poses,w,poseRow(SNAP,w,count)*F,people[w].joints).elements, look=joint(SNAP,w,0,5);
    assert.ok(Math.abs(s[13]-look.y)<.2 && s[14]<-.2 && Math.abs(s[12])<.17,'held up before the eyes to take a picture');
  }
});
test('walkers go round someone who stands in the way, on the side with room',()=>{
  const who=[{x:.2,z:-1.5}];
  assert.ok(Math.abs(round(0,0,0,-1,who,wide)+.46)<1e-9);          // to the left, the shorter way
  assert.ok(round(0,0,0,-1,who,x=>x>0)>.8);                        // no room there: to the right
  assert.equal(round(0,0,0,-1,who,()=>false),0);
  assert.equal(round(0,0,0,1,who,wide),0,'behind');
  assert.equal(round(0,0,0,-1,[{x:.9,z:-1}],wide),0,'beside');
});
