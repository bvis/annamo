import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Autopilot,CRUISE,path,wayRound} from '../src/player/autopilot.js';
import {travel,integrateMove,switchTravel} from '../src/player/travel.js';
const tours=JSON.parse(readFileSync(new URL('../public/world/tours.json',import.meta.url)));
// walls as line segments, pushed away from as in the game
const walls=(...S)=>({out(p,r){for(let k=0;k<2;k++) for(const [a,b,c,d] of S){const dx=c-a,dz=d-b,t=Math.min(1,Math.max(0,((p.x-a)*dx+(p.z-b)*dz)/(dx*dx+dz*dz||1))),ex=p.x-a-dx*t,ez=p.z-b-dz*t,l=Math.hypot(ex,ez);if(l<r&&l>1e-5){p.x+=ex/l*(r-l);p.z+=ez/l*(r-l);}}}});
const box=(x,z,w,l)=>[[x-w,z-l,x+w,z-l],[x+w,z-l,x+w,z+l],[x+w,z+l,x-w,z+l],[x-w,z+l,x-w,z-l]];
const rider=(id,x,z,yaw)=>{const me={x,z,yaw}; switchTravel(me,id); return me;};
const dt=1/30;
function ride(pilot,me,cars=[],most=20000,each=()=>{}){
  let n=0; while(n<most && !pilot.ended(me)){pilot.step(me,dt,{...travel[me.travel],cars}); integrateMove(me,dt); each(n*dt); n++;} return n*dt;
}
test('it rides every leg of every tour to its end and stays by the route',()=>{
  for(const id of Object.keys(CRUISE)) for(const t of tours) for(const l of id==='car'||t===tours[1]?t.legs:t.legs.slice(0,1)){
    const me=rider(id,l[0],l[1],Math.atan2(l[2]-l[0],l[1]-l[3])),p=new Autopilot(walls()); p.start(l,me);
    let off=0,L=0; for(let i=2;i<l.length;i+=2) L+=Math.hypot(l[i]-l[i-2],l[i+1]-l[i-1]);
    const time=ride(p,me,[],60000,()=>{const [x,z]=p.p[p.i]; off=Math.max(off,Math.hypot(x-me.x,z-me.z));});
    assert.ok(p.ended(me),`${id} ${t.name}`); assert.ok(off<4.5,`${id} ${t.name} strays ${off}`); assert.ok(L/time>CRUISE[id]*.3,`${id} ${t.name}: ${L/time} m/s`); assert.equal(p.ghost,0);
  }
});
test('it stops at a red light and goes on at green',()=>{
  let red=true; const me=rider('car',0,0,0),p=new Autopilot(walls(),(x,z)=>red&&z>-60?z+60:Infinity); p.start([0,0,0,-150],me);
  ride(p,me,[],600); assert.equal(me.v,0); assert.ok(me.z>-60 && me.z<-52,String(me.z)); red=false; ride(p,me,[],900); assert.ok(p.ended(me));
});
test('it follows a slower car without touching it, and goes round one that is left standing',()=>{
  const kind={l:4,w:1.8}; let least=99;
  const c={x:0,z:-20,yaw:0,v:4},me=rider('car',0,0,0),p=new Autopilot(walls()); p.start([0,0,0,-200],me);
  ride(p,me,[[c,kind]],1200,()=>{c.z-=c.v*dt; least=Math.min(least,me.z-c.z-kind.l/2-travel.car.length/2);}); assert.ok(least>.2,String(least));
  const s={x:0,z:-30,yaw:0,v:0},you=rider('car',0,0,0),q=new Autopilot(walls()); q.start([0,0,0,-90],you);
  const time=ride(q,you,[[s,kind]],1800); assert.ok(q.ended(you)); assert.ok(time<40,String(time));
});
test('it finds the way round a parked van and never needs to pass through walls',()=>{
  const S=walls(...box(0,-40,1,2.8),[-6,10,-6,-100],[6,10,6,-100]),me=rider('car',0,0,0),p=new Autopilot(S); p.start([0,0,0,-90],me); let near=99,ghost=0;
  ride(p,me,[],1500,()=>{const o={x:me.x,z:me.z}; S.out(o,.77); near=Math.min(near,.77-Math.hypot(o.x-me.x,o.z-me.z)); ghost=Math.max(ghost,p.ghost);});
  assert.ok(p.ended(me)); assert.equal(ghost,0); assert.ok(near>.5,String(near));
  assert.equal(wayRound([0,0],[0,-20],(x,z)=>Math.abs(z+10)>1,8),null);
});
test('it waits at a stop facing the sight, takes the next leg, and ends after the last',()=>{
  const me=rider('scooter',0,0,0),p=new Autopilot(walls()); p.start([0,0,0,-30],me); ride(p,me); p.arrive([0,-30,40,-30],{x:9,z:9});
  let t=0; while(p.hold>0){p.step(me,dt,travel.scooter); integrateMove(me,dt); t+=dt; if(t<5) assert.ok(p.view);} assert.ok(t>5 && t<6 && !p.view && p.on);
  ride(p,me); assert.ok(p.ended(me) && me.x>34); p.arrive(null,null); for(let i=0;i<200;i++) p.step(me,dt,travel.scooter); assert.equal(p.on,false); assert.equal(me.v,0);
});
test('corners are rounded but the ends stay where they are',()=>{
  const p=path([0,0,0,-20,20,-20]); assert.deepEqual(p[0],[0,0]); assert.deepEqual(p.at(-1),[20,-20]); assert.ok(Math.min(...p.map(([x,z])=>Math.hypot(x,z+20)))>.8);
});
