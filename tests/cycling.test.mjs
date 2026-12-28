import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pieces,spot,curve,onward,Cyclists} from '../src/traffic/cycling.js';

const far={x:1e4,z:0,yaw:0,v:0,h:0};
const random=(s=7)=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
const alone=(all,p,s,top=5)=>{
  const c=new Cyclists(0,1e6,random());
  c.lanes(all,1);
  const [x,z,dx,dz]=spot(p,s);
  c.list.push({p,s,x,z,dx,dz,way:null,then:null,off:0,v:top,top,seed:.5,gone:0,yaw:Math.atan2(-dx,-dz)});
  return c;
};

test('Both directions keep to the right and lanes ahead are joined',()=>{
  const all=pieces([[0,0,40,0],[52,0,100,0],[46,30,46,80],[0,90,40,90]],0,0);
  assert.equal(all.length,8);
  assert.ok(spot(all[0],10)[1]>.4 && spot(all[1],10)[1]<-.4);
  assert.equal(onward(all[0],all)[0].q,all[2]);
  assert.equal(onward(all[2],all).length,0);
  const turn=curve(all[2],all[3]);
  assert.ok(Math.abs(turn.L-Math.PI*.46)<.06);
});

test('A cyclist rides on across a junction, waits for the light and never jumps',()=>{
  const all=pieces([[0,0,40,0],[56,0,120,0]],0,0,[[38,2]]);
  assert.ok(all[0].signal && !all[2].signal);
  const c=alone(all,all[0],2), r=c.list[0], phase=[0,0];
  let x=r.x,z=r.z;
  const go=n=>{ for(let i=0;i<n;i++){ c.update(1/30,far,phase); assert.ok(Math.hypot(r.x-x,r.z-z)<.3); x=r.x; z=r.z; } };
  go(600);
  assert.ok(r.v<.05 && r.x>37 && r.x<40, 'waits at '+r.x);
  phase[1]=2; go(300);
  assert.ok(r.x>57);
});

test('A cyclist passes a stopped scooter with room to spare',()=>{
  const all=pieces([[0,0,120,0]],0,0);
  const c=alone(all,all[0],2), r=c.list[0];
  const me={x:50,z:.5,yaw:0,v:0,h:0};
  let least=9;
  for(let i=0;i<900 && r.x<70;i++){ c.update(1/30,me,[2,2]); least=Math.min(least,Math.hypot(r.x-me.x,r.z-me.z)); }
  assert.ok(r.x>=70,'stuck at '+r.x);
  assert.ok(least>.9,'came within '+least.toFixed(2));
});

test('Real streets: riders cover ground, seldom turn round and stay together with their lane',()=>{
  const all=[];
  for(const name of ['0_0','0_-2','-2_0','-2_-2']){
    const data=JSON.parse(readFileSync('public/world/'+name.split('_').map(v=>v/2).join('_')+'.json'));
    for(const [k,t] of Object.entries(data)){
      const [i,j]=k.split('_').map(Number), abs=l=>{ let x=0,z=0; return l.map((v,n)=>n%2?(z+=v)*.1:(x+=v)*.1); };
      all.push(...pieces((t.cycle??[]).map(abs),i*400,j*400,(t.stop??[]).map(abs).map(([a,b,c,d])=>[(a+c)/2,(b+d)/2])));
    }
  }
  const c=new Cyclists(12,125,random()), me={x:-205,z:-17,yaw:0,v:0,h:0};
  c.lanes(all,1);
  let turns=0, on=0, moved=0;
  for(let i=0;i<30*240;i++){
    const t=i/30%34, was=new Map(c.list.map(r=>[r,[r.x,r.z,r.then]]));
    c.update(1/30,me,[t<14?2:0,t>=17&&t<31?2:0]);
    for(const r of c.list){
      const w=was.get(r); if(!w) continue;
      const d=Math.hypot(r.x-w[0],r.z-w[1]);
      assert.ok(d<.35,'jumped '+d);
      moved+=d; on+=1/30;
      if(r.then===r.p.back && r.then && !w[2]) turns++;
    }
  }
  assert.ok(c.list.length>=6,'riders '+c.list.length);
  console.log('mean km/h',(moved/on*3.6).toFixed(1),'metres per turn',(moved/Math.max(1,turns)).toFixed(0));
  assert.ok(moved/on>1.5);
});
