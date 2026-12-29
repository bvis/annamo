import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BlockMap,within} from '../src/buildings/blocks.js';
import {Swing,GRAVITY} from '../src/player/swing.js';

const box=(a,b,c,d)=>[[a,b,c,b,c,d,a,d]];
/** A street of the Eixample: 20 m from house to house, blocks of 113 m, 21 m high. Forward is towards -z. */
function street(){
  const m=new BlockMap();
  for(let i=-1;i<30;i++) for(const s of [-1,1]) for(let k=0;k<7;k++){
    const z=-i*133-k*16;
    m.add(box(s<0?-60:10,z-16,s<0?-10:60,z),-6,18+((i*7+k*3+s+9)%5)*1.5);
  }
  return {ground:()=>0,near:(...a)=>m.near(...a)};
}
const open={ground:()=>-1e5,near(){}};
const hang=(at,p,v=[0,0,0])=>{
  const s=new Swing(open); s.place(...p,0); s.ground=false; s.v=v; s.held=true;
  s.lines=at.map(a=>({at:a,side:1,age:0,long:Math.hypot(...a.map((q,i)=>q-s.p[i]))}));
  return s;
};

test('a free fall gains 9.81 m/s every second, less what the air takes',()=>{
  const s=new Swing(open); s.place(0,0,0,0); s.ground=false;
  for(let i=0;i<120;i++) s.tick(1/240,0,0,0,false,false);
  assert.ok(Math.abs(s.v[1]+GRAVITY*.5)<.06,String(s.v[1]));
  for(let i=0;i<240*30;i++) s.tick(1/240,0,0,0,false,false);
  assert.ok(s.speed>50 && s.speed<60,'terminal speed '+s.speed);
});

test('a small swing keeps the time of a pendulum',()=>{
  const L=15,a=.12, s=hang([[0,0,0]],[Math.sin(a)*L,-Math.cos(a)*L-1.1,0]); let cross=[],t=0,x=s.p[0];
  while(cross.length<3){ s.tick(1/240,0,0,0,false,false); t+=1/240; if(x*s.p[0]<=0 && x!==0) cross.push(t); x=s.p[0]; }
  const period=cross[2]-cross[0], want=2*Math.PI*Math.sqrt(L/GRAVITY);
  assert.ok(Math.abs(period-want)<want*.02,`${period} s, not ${want}`);
});

test('a line never stretches and never adds energy by itself',()=>{
  const s=hang([[0,0,0]],[14,-3-1.1,0]); s.air=0; const long=s.lines[0].long, first=s.energy; let most=-Infinity,fastest=0;
  for(let i=0;i<240*4;i++){ s.tick(1/240,0,0,0,false,false); most=Math.max(most,s.energy); fastest=Math.max(fastest,s.speed);
    assert.ok(Math.hypot(...s.p)<long+1e-6); }
  assert.ok(most<first+.5,`${most-first} J/kg too much`);
  const ideal=Math.sqrt(2*GRAVITY*(long-3)); // all the height turned to speed
  assert.ok(fastest>ideal*.95 && fastest<=ideal*1.01,`${fastest} m/s of ${ideal}`);
});

test('two lines hold the body on a circle down the middle of the street',()=>{
  const s=hang([[-10,20,0],[10,20,0]],[0,6,12]);
  for(let i=0;i<240*3;i++){ s.tick(1/240,0,0,0,false,false); assert.ok(Math.abs(s.p[0])<.05); }
});

test('letting go keeps speed and direction',()=>{
  const s=hang([[0,0,0]],[0,-15,1],[0,4,-15]), v=s.v.slice(); s.drop(); assert.deepEqual(s.v,v);
});

test('holding the button travels down a street without scraping it or flying off',()=>{
  const s=new Swing(street()); s.place(0,0,0,0);
  let low=Infinity,high=0,t=0,ground=0;
  for(;t<30;t+=1/60){ s.step(1/60,{go:1,hold:t>1}); if(t>5){ low=Math.min(low,s.feet); high=Math.max(high,s.feet); if(s.ground) ground+=1/60; } }
  const pace=-s.p[2]/30;
  if(process.env.SHOW) console.log({pace,low,high,ground});
  assert.ok(pace>9 && pace<28,`pace ${pace}`); assert.ok(ground<4,`${ground} s on the ground`); assert.ok(high<45,`high ${high}`); assert.ok(Math.abs(s.p[0])<10);
});

test('walls hold, are climbed, and lead onto the roof',()=>{
  const w=street(), s=new Swing(w); s.place(0,0,-8,Math.PI/2); let on=false;
  for(let t=0;t<9;t+=1/60){ s.step(1/60,{go:1}); on||=!!s.wall; if(s.ground && s.feet>10) break; }
  assert.ok(on,'never on the wall'); assert.ok(s.ground && s.feet>=18,`feet at ${s.feet}`);
});

test('nobody ends up inside a house, however wild the play',()=>{
  const w=street(), s=new Swing(w); s.place(0,0,0,0); let seed=5; const r=()=>(seed=(seed*16807)%2147483647)/2147483647; let q={};
  for(let i=0;i<60*240;i++){ if(i%20===0) q={go:r()<.8?1:0,turn:r()<.5?0:r()*2-1,hold:r()<.6,haul:r()<.2,zip:r()<.08,push:r()<.1,brake:r()<.05?1:0}; s.step(1/60,q); q.zip=q.push=false;
    assert.ok(s.p.every(Number.isFinite)); w.near(s.p[0],s.p[2],1,b=>assert.ok(!(within(b,s.p[0],s.p[2]) && s.feet<b.hi-.5),`inside at ${s.p} step ${i}`)); assert.ok(s.speed<60); }
});

/** One house of 12 m with a parapet, on flat ground. */
const lone=()=>{ const m=new BlockMap(); m.add(box(-6,-20,6,-8),-6,12); for(const e of [[-6,-8.16,6,-8],[-6,-20,6,-19.84],[-6,-20,-5.84,-8],[5.84,-20,6,-8]]) m.add(box(...e),11.6,13).small=true;
  m.add(box(-2,-8,2,-7.1),3.8,5).ledge=[0,1]; return {ground:()=>0,near:(...a)=>m.near(...a)}; };
test('at a walk one goes up a house, past its balcony, over the parapet, across the roof and down the far side',()=>{
  const s=new Swing(lone()); s.place(0,0,-5,0); let high=0, up=false, down=false, out=0;
  for(let t=0;t<60;t+=1/60){ s.step(1/60,{go:1,pace:0}); if(s.feet>4 && s.feet<4.8 && !s.over) out=Math.max(out,s.p[2]); up||=s.ground && Math.abs(s.feet-12)<.01; high=Math.max(high,s.feet); if(up && s.wall && s.over) down=true; if(down && s.ground) break; }
  assert.ok(up,'never stood on the roof'); assert.ok(out>-7,'went through the balcony'); assert.ok(high<14.5); assert.ok(down && s.ground && s.feet<.1 && s.p[2]<-20,`ended at ${s.p}`);
});
test('walking, running and crawling have their own speeds',()=>{
  for(const [pace,want] of [[0,1.6],[1,9]]){ const s=new Swing({ground:()=>0,near(){}}); s.place(0,0,0,0); for(let i=0;i<60;i++) s.step(1/60,{go:1,pace}); assert.ok(Math.abs(s.speed-want)<.1); }
});

test('a fence is climbed over, not back down on the same side',()=>{
  const m=new BlockMap(); m.add(box(-8,-10.1,8,-10),-1,4); const s=new Swing({ground:()=>0,near:(...a)=>m.near(...a)}); s.place(0,0,-8,0);
  for(let t=0;t<15;t+=1/60) s.step(1/60,{go:1,pace:0});
  assert.ok(s.ground && s.feet<.1 && s.p[2]<-10.5,`at ${s.p}`);
});

test('one line does not pull sideways: the way and the weight are kept',()=>{
  // houses on the right side only
  const m=new BlockMap(); for(let k=0;k<60;k++) m.add(box(9,-k*16-16,60,-k*16),-6,22);
  const s=new Swing({ground:()=>0,near:(...a)=>m.near(...a)}); s.place(0,16,0,0); s.ground=false; s.v=[0,0,-14]; let single=0;
  for(let t=0;t<12;t+=1/60){ s.step(1/60,{go:1,hold:true}); if(s.lines.length===1) single+=1/60; assert.ok(Math.abs(s.p[0])<.5,`pulled to ${s.p} at ${t}`); }
  assert.ok(single>1.5,`${single} s on one line`); assert.ok(-s.p[2]>120,`at ${s.p}`);
});

/** An avenue of trees with no houses, 12 m from row to row. */
const avenue=()=>({ground:()=>0,near(){},perches(x,z,r,f){ for(let i=0;i<200;i++) for(const s of [-6,6]) if(Math.hypot(s-x,-i*8-z)<r) f([s,6.5,-i*8,1.2]); }});
test('trees and lampposts carry a swing where there are no houses',()=>{
  const s=new Swing(avenue()); s.place(0,0,0,0); let lines=0, ground=0, worst=0;
  for(let t=0;t<20;t+=1/60){ s.step(1/60,{go:1,hold:t>1}); lines+=s.events.splice(0).filter(e=>e[0]==='line').length; if(t>2 && s.ground) ground+=1/60; worst=Math.max(worst,Math.abs(s.p[0])); }
  if(process.env.SHOW) console.log({lines,ground,worst,z:s.p[2],v:s.speed});
  assert.ok(lines>5,`${lines} lines`); assert.ok(-s.p[2]>140,`at ${s.p}`); assert.ok(worst<5,`${worst} m off the middle`); assert.ok(ground<5,`${ground} s on the ground`);
});

test('a push in mid-air carries one on, and gives less each time',()=>{
  const s=new Swing({ground:()=>0,near(){}}); s.place(0,40,0,0); s.ground=false; const gain=[], up=[];
  for(let n=0;n<4;n++){ const v=-s.v[2]; s.step(1/240,{push:true}); gain.push(-s.v[2]-v); up.push(s.v[1]); for(let t=0;t<.8;t+=1/60) s.step(1/60,{}); }
  assert.ok(gain[0]>8 && up[0]>5.5,`${gain} ${up}`); for(let i=1;i<4;i++) assert.ok(up[i]<up[i-1]); assert.ok(s.feet<40,'nobody flies for ever');
});
test('a floor overhead stops her head: she neither climbs through it nor hangs a line on it',()=>{
  const slab={rings:[[-60,-60,60,-60,60,60,-60,60]],lo:5,hi:6,open:false,field:null,floor:true}, world={ground:(x,z,y=0)=>y>5.5?6:0,near:(x,z,r,f)=>f(slab),perches(){}};
  for(const more of [{},{zip:true},{push:true}]){ const s=new Swing(world); s.place(0,0,0,0); for(let i=0;i<240;i++){ s.step(1/60,{go:1,hold:i%80<50,...(i%60?{}:more)}); assert.ok(s.feet<3.4,`at ${s.feet} in step ${i}`); } }
});
