import {rollingGeometry} from '../src/traffic/rolling.js';
import * as T from 'three';
import fs from 'node:fs';
for(const n of ['cityBus','bendy']) test(n+' rolls every tyre across LODs',()=>{
 const m=JSON.parse(fs.readFileSync('public/models/'+n+'.json'));
 for(const [i,[p]] of m.lods.entries()){
 const g=new T.BufferGeometry();
 const pts=Float32Array.from(new Int16Array(Uint8Array.from(Buffer.from(p.p,'base64')).buffer),x=>x/m.fine);
 g.setAttribute('position',new T.BufferAttribute(pts,3));
 if(n==='bendy') g.translate(0,0,3);
 g.setIndex(new T.BufferAttribute(new Uint16Array(Uint8Array.from(Buffer.from(p.i,'base64')).buffer),1));
 const a=rollingGeometry(g,n==='bendy'?n:'bus',i,12).attributes.axle;
 let k={}; for(let j=0;j<a.count;j++)if(a.getX(j)){let key=Math.sign(pts[3*j])*a.getY(j).toFixed(2);k[key]=Math.min(k[key]??10,pts[j*3+1]);}
 assert.equal(Object.keys(k).length,n==='bendy'?6:4);
 assert.ok(Math.max(...Object.values(k))<.03);
 for(let j=0;j<g.index.count;j+=3){
   const flags=[0,1,2].map(d=>a.getY(g.index.getX(j+d)));
   assert.ok(flags.every(v=>v===flags[0]));
 }
 }
});
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {followHitch,hinge,rearAxle,isLongBus} from '../src/traffic/articulation.js';

test('route selection, corner tracking, yaw wrap and re-entry',()=>{
  assert.ok(isLongBus({op:'tmb',number:'H12'}));
  assert.ok(!isLongBus({op:'other',number:'H12'}));
  const c={x:0,z:0,yaw:Math.PI-.01,v:4};
  followHitch(c,true);
  c.yaw=-Math.PI+.01;
  followHitch(c,false);
  assert.ok(c.bend<0 && c.bend>-.05);
  c.yaw=0;
  followHitch(c,false);
  assert.equal(Math.abs(c.bend),.82);
  assert.ok(Math.abs(Math.hypot(c.trailer.ax,c.trailer.az-hinge)-rearAxle)<1e-6);
  c.x=400;
  followHitch(c,true);
  assert.equal(c.bend,0);
  assert.equal(c.trailer.ax,400);
});

import {steer,cornering} from '../src/traffic/busDrive.js';
for(const m of ['bus','bendy']) test(m+' steers through a right turn and straightens out',()=>{
  const route=[[0,0,0],[80,0,80],[80,80,160]];
  const c={m,s:10};
  let peak=0,bend=0;
  while(c.s<140){
    c.v=Math.min(8,cornering(route,c.s));
    c.s+=c.v/30;
    assert.ok(steer(c,route,1/30,[],()=>false));
    peak=Math.max(peak,c.steering);
    bend=Math.max(bend,Math.abs(c.bend??0));
  }
  assert.ok(peak>.1 && peak<=.55);
  assert.ok(Math.abs(c.steering)<.01);
  if(m==='bendy'){
    assert.ok(bend>.1 && bend<=.82);
    assert.ok(Math.abs(c.bend)<.01);
  }else assert.equal(c.trailer,undefined);
});

test('AMB articulated assignments exclude airport and night services',()=>{
  for(const number of ['M12','M19']) assert.ok(isLongBus({op:'amb',number}));
  for(const number of ['A1','A2','N1','L94','H12']) assert.ok(!isLongBus({op:'amb',number}));
  assert.ok(!isLongBus({op:'tmb',number:'M12'}));
});
