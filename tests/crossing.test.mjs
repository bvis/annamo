import test from 'node:test';
import assert from 'node:assert/strict';
import {cross} from '../src/shared/streets.js';
import {pieces,Cyclists} from '../src/traffic/cycling.js';

const path=()=>({x:0,z:0,dx:1,dz:0,L:14,start:16});
const walk=(p,from,to,riders=()=>[])=>{ const log=[]; for(let t=from;t<to;t+=1/30){ const w=cross(p,t,1/30,riders(t)); log.push([t,w.s,w.v]); } return log; };

test('People cross once per green and are off the road before cars go',()=>{
  const p=path(), log=walk(p,0,100);
  assert.ok(log.filter(([t])=>t<16.5).every(([,s])=>s===0));
  for(const edge of [34,68]) assert.ok(log.filter(([t])=>t>edge&&t<edge+15.9).every(([,s])=>s===0||s===p.L),'clear after '+edge);
  assert.equal(log.find(([t])=>t>33.9)[1],p.L);
  assert.equal(log.find(([t])=>t>67.9)[1],0);
});

test('Somebody at the curb lets a cyclist ride by, then crosses',()=>{
  const p=path(), rider=t=>[{x:1.8,z:-12+(t-15.5)*5,vx:0,vz:5}];
  const log=walk(p,10,33.5,rider), off=log.find(([,s])=>s>0)[0];
  assert.ok(off>17.6 && off<20,'left at '+off.toFixed(1));
  assert.equal(log.at(-1)[1],p.L);
});

test('A cyclist brakes for a person on the road and then rides on',()=>{
  const c=new Cyclists(0,1e6,()=>.5), all=pieces([[0,0,120,0]],0,0);
  c.lanes(all,1);
  c.list.push({p:all[0],s:5,x:5,z:.46,dx:1,dz:0,way:null,then:null,off:0,v:5,top:5,seed:.5,gone:0,yaw:-Math.PI/2});
  const r=c.list[0], far={x:1e4,z:0,yaw:0,v:0,h:0};
  let least=99;
  for(let i=0;i<30*30;i++){
    const w={x:30,z:Math.min(9,-4+i/30*1.1),vx:0,vz:1.1};
    c.update(1/30,far,[2,2],()=>false,w.z<9?[w]:[]);
    least=Math.min(least,Math.hypot(r.x-w.x,r.z-w.z));
  }
  assert.ok(least>1.1,'came within '+least.toFixed(2));
  assert.ok(r.x>50);
});

test('A cyclist rings once at a scooter in the way, and rides round it',()=>{
  const c=new Cyclists(0,1e6,()=>.5), all=pieces([[0,0,120,0]],0,0);
  c.lanes(all,1);
  c.list.push({p:all[0],s:5,x:5,z:.46,dx:1,dz:0,way:null,then:null,off:0,v:5,top:5,seed:.5,gone:0,yaw:-Math.PI/2});
  const r=c.list[0], me={x:40,z:.46,yaw:Math.PI/2,v:0,h:0};
  let rings=0, least=99;
  for(let i=0;i<30*15;i++){ c.update(1/30,me,[2,2]); least=Math.min(least,Math.hypot(r.x-me.x,r.z-me.z)); if(r.ring){ rings++; r.ring=false; } }
  assert.equal(rings,1);
  assert.ok(least>1.2,'came within '+least.toFixed(2));
  assert.ok(r.x>45 && Math.abs(r.off)<.1,'back in the lane at '+r.x.toFixed(1));
});
