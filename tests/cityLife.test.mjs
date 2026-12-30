import {readFileSync} from 'node:fs';
import {pictureSchedule,ROOMS} from '../src/buildings/shopRooms.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {schedule,openness,kioskOpen} from '../src/buildings/business.js';
import {bays,kerbStop,filterLane,boarding,stopSignals} from '../src/street/kerb.js';
import {LEFT,RIGHT,BRAKE} from '../src/traffic/signals.js';
import {approach} from '../src/traffic/courtesy.js';

test('business hours cover breakfast, closing, overnight service and real vacancies',()=>{
  const bar=schedule(0,1,18), bakery=schedule(1,4,18);
  assert.equal(openness(bar,1),1);
  assert.equal(openness(bar,3),0);
  assert.equal(openness(bar,7),0);
  assert.equal(openness(bakery,7),1);
  assert.equal(openness(bakery,22),0);
  assert.equal(openness(schedule(5,0,8),3),1);
  assert.equal(openness(schedule(5,0,7),3),0);
  assert.equal(openness(schedule(26,0,8),13),0);
  assert.deepEqual([6,7,20,21].map(kioskOpen),[false,true,true,false]);
});

test('quarter-hour endpoints survive signed short storage and wrap at midnight',()=>{
  for(let type=0;type<26;type++) for(let seed=0;seed<16000;seed+=37){
    const code=schedule(type,seed%4,seed);
    assert.equal(Int16Array.of(code)[0],code);
    if(code===-2) continue;
    const packed=-code%16384, start=Math.floor(packed/128)/4,end=(packed%128)/4;
    assert.deepEqual([-.25,0,.25].map(d=>openness(code,start+d)),[0,.5,1]);
    assert.deepEqual([-.25,0,.25].map(d=>openness(code,(end+d)%24)),[1,.5,0]);
  }
});

const street=()=>({p:[[400,0,0],[500,0,100]],L:100,cx:450,cz:0,r:62,lan:[0],halt:18,pace:1,bus:-1});
test('bays use parallel mapped parking and keep clear of motorcycles and bus lanes',()=>{
  const hatch=Array.from({length:35},(_,i)=>[30+i,2.6,Math.PI/2]);
  const e=street(), clear=bays([e],{hatch},400,0);
  assert.ok(clear.size>0);
  assert.equal(e.bay.offset,2.6);
  assert.ok(hatch.every(r=>clear.has(r)===(Math.abs(r[0]-e.bay.s)<10)));
  assert.equal(bays([{...street(),bus:0}],{hatch},400,0).size,0);
  assert.equal(bays([street()],{hatch,moto:hatch},400,0).size,0);
  assert.equal(bays([street()],{hatch:hatch.map(([x,z])=>[x,z,0])},400,0).size,0);
});

test('a delivery stops, flashes both indicators and waits to rejoin until clear',()=>{
  const e={...street(),bay:{s:50,offset:2.6}}, me={x:100,z:0};
  const c={k:'van',m:'van',e,lane:0,x:0,z:0,s:25,v:9};
  const queue=[c];
  let stop;
  for(let i=0;i<140;i++){
    stop=kerbStop(c,queue,me,.05);
    c.v=Math.min(stop.limit,approach(stop.gap));
    c.s+=c.v*.05;
  }
  assert.ok(Math.abs(c.s-50)<.24);
  assert.ok(stop.shift>2.5);
  stopSignals(c,stop);
  assert.equal(c.flags,BRAKE|LEFT|RIGHT);
  const cab={k:'taxi',e,lane:0,s:26,v:3};
  assert.equal(kerbStop(cab,[c,cab],me,.05),undefined);
  cab.s=41;
  kerbStop(c,[c,cab],me,12);
  assert.equal(c.call.leaving,false);
  kerbStop(c,queue,c,.1);
  assert.equal(c.call.leaving,false);
  const exit=kerbStop(c,queue,me,.1);
  assert.equal(c.call.leaving,true);
  assert.equal(exit.turn,-1);
  assert.equal(exit.hazards,false);
  assert.equal(kerbStop({...c,m:'ambulance',call:null,s:25},[],me,.1),undefined);
});

test('filter only between slow, sufficiently separated traffic lanes',()=>{
  const e={...street(),lan:[0,3.3]}, m={k:'moto',lane:0,w:.8,s:20,v:2,e};
  const car={lane:0,w:1.9,s:27,v:1,e}, q=[m,car];
  assert.equal(filterLane(m,q,60),1.65);
  assert.equal(filterLane(m,q,15),0);
  assert.equal(filterLane(m,[...q,{...car,lane:1,v:7}],60),0);
  assert.equal(filterLane(m,[...q,{...car,lane:1,shift:-.5}],60),0);
  e.bus=1;
  assert.equal(filterLane(m,q,60),0);
});

test('bus doors open once at rest and shut before the next departure',()=>{
  const c={run:{dist:[0,80,170,290]},s:55,v:7};
  assert.equal(boarding(c,.05),10);
  assert.equal(c.door,0);
  c.s=80;
  assert.equal(boarding(c,.05),0);
  assert.equal(c.door,0);
  c.v=.1;
  for(let i=0;i<4;i++) assert.equal(boarding(c,.25),0);
  assert.equal(c.v,0);
  assert.equal(c.door,1);
  for(let i=0;i<14;i++) assert.equal(boarding(c,.25),0);
  assert.equal(c.door,0);
  assert.equal(c.nextStop,2);
  assert.ok(boarding(c,.05)>0);
  c.s=220;
  assert.equal(boarding(c,.1),Infinity);
});

test('photographic and landmark panes infer hours even without a business record',()=>{
  for(let i=0;i<ROOMS.length;i++) assert.ok(pictureSchedule(i)<0);
  for(const bar of [1,33]) assert.equal(openness(pictureSchedule(bar),1),1);
  for(const bakery of [4,36]) assert.equal(openness(pictureSchedule(bakery),7),1);
});

test('taxi pickups are short, and blue lights preserve the ambulance brake flag',()=>{
  const e={...street(),bay:{s:50,offset:2.6}};
  const cab={k:'taxi',e,lane:0,s:25,v:5,x:25,z:0};
  const me={x:100,z:0};
  kerbStop(cab,[cab],me,.1);
  cab.s=50; cab.v=0;
  assert.equal(kerbStop(cab,[cab],me,4).hazards,false);
  assert.equal(cab.call.leaving,false);
  kerbStop(cab,[cab],me,1.1);
  assert.equal(cab.call.leaving,true);
  const c={responding:true,flags:BRAKE};
  stopSignals(c);
  assert.equal(c.flags,8|BRAKE);
});

// Exercise the longitudinal controller in isolation. The longest express
// legs can run for many minutes without platforms or other traffic.
test('every scheduled bus pattern can brake and board once per nonterminal stop',()=>{
  const {patterns}=JSON.parse(readFileSync(new URL('../public/world/buses.json',import.meta.url)));
  const dt=.1;
  for(const [,line,,dist] of patterns){
    const c={s:dist[0],v:0,run:{dist}};
    for(let i=0;i<dist.length-1;i++){
      const budget=Math.ceil((20+(dist[i]-c.s)/12)/dt);
      let openings=0;
      for(let j=0;j<budget;j++){
        const wasOpen=c.door>0;
        const desired=Math.min(13,boarding(c,dt));
        if(c.door>0){
          if(!wasOpen) openings++;
          assert.equal(c.v,0);
        }
        c.v+=Math.max(-2.8*dt,Math.min(1.3*dt,desired-c.v));
        c.s+=c.v*dt;
        if(c.nextStop>i) break;
      }
      assert.equal(c.nextStop,i+1,line+' stop '+i);
      assert.equal(openings,1,line+' stop '+i);
    }
  }
});
