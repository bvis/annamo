import test from 'node:test';
import assert from 'node:assert/strict';
import {heed,approach,ownSide,sight,foresee,makeRoom,mind,SHY,BESIDE} from '../src/traffic/courtesy.js';

// The car stands at the origin and looks north (yaw 0). x is its right, -z ahead.
const L=4.2, W=1.8, car=(v=10)=>({x:0,z:0,yaw:0,v,top:11}), rider=(right,ahead,v=0,yaw=0)=>({x:right,z:-ahead,v,yaw});
const see=(c,r)=>sight(c,r,1.9,.7);
const open={lights:false,queue:false,rem:100,room:[SHY,SHY],lanes:[false,false]};

test('The rider is seen in the frame of a car, whichever way it points',()=>{
  const a=see(car(),rider(2,10,5));
  assert.ok(Math.abs(a.ahead-10)<1e-9 && Math.abs(a.side-2)<1e-9 && Math.abs(a.va-5)<1e-9 && Math.abs(a.vs)<1e-9);
  // Heading west (yaw +90°): ahead is -x, its right is north.
  const b=sight({x:0,z:0,yaw:Math.PI/2,v:0},{x:-10,z:-2,yaw:-Math.PI/2,v:5},1.9,.7);
  assert.ok(Math.abs(b.ahead-10)<1e-9 && Math.abs(b.side-2)<1e-9 && Math.abs(b.va-5)<1e-9);
});

test('Drivers brake for who stands in the lane and for who is about to enter it',()=>{
  const still=foresee(see(car(),rider(0,15)),car(),L,W);
  assert.ok(still.now && still.gap>9 && still.gap<12);
  const crossing=foresee(see(car(8),rider(5,14,3.5,-Math.PI/2)),car(8),L,W); // from the right, across the front
  assert.ok(!crossing.now && crossing.gap<12);
  // Same place, riding along or away: nothing to brake for.
  assert.equal(foresee(see(car(8),rider(5,14,5,0)),car(8),L,W).gap,Infinity);
  assert.equal(foresee(see(car(8),rider(5,14,3.5,Math.PI/2)),car(8),L,W).gap,Infinity);
  // Behind, or so far that the car is long gone.
  assert.equal(foresee(see(car(),rider(0,-8,5)),car(),L,W).gap,Infinity);
  assert.equal(foresee(see(car(12),rider(9,3,4,-Math.PI/2)),car(12),L,W).gap,Infinity);
});

test('A car stops short of a standing rider',()=>{
  for(const v of [6,10,12.5]) {
    const c={...car(v),z:0,top:13}; let nearest=99, hardest=0;
    for(let i=0;i<900;i++) {
      const s=sight(c,rider(0,40),1.9,.7), go=mind(c,s,L,W,1/60,{...open,lights:true});
      const want=Math.min(c.top,approach(go.gap)), was=c.v;
      c.v+=Math.max(-8/60,Math.min(2.6/60,want-c.v)); c.z-=c.v/60; hardest=Math.max(hardest,(was-c.v)*60);
      nearest=Math.min(nearest,s.ahead-L/2-s.long);
    }
    assert.ok(nearest>.4 && nearest<2.5,`${v}: ${nearest}`);
    assert.ok(hardest<5,`${v} brakes with ${hardest}`);
  }
});

test('Cars move over for a rider at their side, away from them and within the room there is',()=>{
  assert.equal(makeRoom(see(car(),rider(1.9,5,5)),L,W,[SHY,SHY]),-SHY);
  assert.equal(makeRoom(see(car(),rider(-1.9,5,5)),L,W,[SHY,SHY]),SHY);
  const more=makeRoom(see(car(),rider(1.9,5,5)),L,W,[BESIDE,SHY]);
  assert.ok(more<-SHY && more>=-BESIDE);
  assert.equal(makeRoom(see(car(),rider(4,5,5)),L,W,[SHY,SHY]),0);   // plenty of air
  assert.equal(makeRoom(see(car(),rider(0,8,5)),L,W,[SHY,SHY]),0);   // straight ahead
  assert.equal(makeRoom(see(car(),rider(1.9,-9,5)),L,W,[SHY,SHY]),0); // passed already
});

test('Whoever is cut off sounds the horn at once, and only once',()=>{
  const c=car(11), honks=[];
  for(let i=0;i<30;i++) {
    const r=i<5 ? rider(4,9,6) : rider(.3,8,3), go=mind(c,see(c,r),L,W,1/30,open);
    if(go.honk) honks.push([i,go.honk]);
  }
  assert.deepEqual(honks,[[5,'angry']]);
});

test('A blocked driver waits, then asks, ever less often; never at a red light or in a queue',()=>{
  const run=(around,seconds)=>{ const c=car(0); const out=[]; for(let t=0;t<seconds;t+=1/20) { const h=mind(c,see(c,rider(0,4.6)),L,W,1/20,around).honk; if(h) out.push([t,h]); } return out; };
  const loud=run(open,60);
  assert.ok(loud[0][0]>1.5 && loud[0][0]<5.2 && loud[0][1]==='short');
  assert.ok(loud.length>=3 && loud.length<=6);
  assert.ok(loud[2][0]-loud[1][0]>loud[1][0]-loud[0][0]);
  assert.equal(loud.at(-1)[1],'long');
  assert.deepEqual(run({...open,lights:true},30),[]);
  assert.deepEqual(run({...open,queue:true},30),[]);
});

test('Behind a slow rider a driver takes the free lane, never one that is taken',()=>{
  const turn=lanes=>{ const c=car(4); for(let t=0;t<5;t+=1/20) { const go=mind(c,see(c,rider(0,8,3)),L,W,1/20,{...open,lanes}); if(go.turn) return go.turn; } return 0; };
  assert.equal(turn([true,false]),-1);
  assert.equal(turn([false,true]),1);
  assert.equal(turn([false,false]),0);
  const c=car(4); let any=0;
  for(let t=0;t<5;t+=1/20) any||=mind(c,see(c,rider(0,8,3)),L,W,1/20,{...open,rem:20,lanes:[true,true]}).turn;
  assert.equal(any,0); // too close to the junction
});

test('On a two-way street everyone keeps to their own side',()=>{
  assert.deepEqual(ownSide([0],true,6),[1.5]);
  assert.deepEqual(ownSide([0],true,4),[1]);
  assert.deepEqual(ownSide([1.5,4.5],true,12),[1.5,4.5]);
  assert.deepEqual(ownSide([-1.6,1.6],false,7),[-1.6,1.6]);
});

// A car's way straight north, sampled as src/traffic/lane.js does; people cross from the right (+x) or the left.
const straight=Array.from({length:22},(_,i)=>({x:0,z:-(2.1+1.5*i),dx:0,dz:-1,at:2.1+1.5*i}));
test('A driver yields to whoever crosses the way ahead, not to who stands beside it or has passed',()=>{
  const gap=(p,v=6)=>heed(straight,L/2,W/2,v,[p]);
  assert.ok(gap({x:.4,z:-12,vx:-1.3,vz:0})<9);            // right in front
  assert.ok(gap({x:2.6,z:-12,vx:-1.3,vz:0})<9);           // a step away and coming
  assert.equal(gap({x:2.6,z:-12,vx:1.3,vz:0}),Infinity);  // walks off
  assert.equal(gap({x:2.6,z:-12,vx:0,vz:0}),Infinity);    // waits at the kerb
  assert.equal(gap({x:9,z:-7,vx:-1.3,vz:0}),Infinity);    // the car is through long before
  assert.equal(gap({x:1,z:6,vx:-1.3,vz:0}),Infinity);     // behind
  assert.equal(gap({x:-2.1,z:-9,vx:0,vz:-4}),Infinity);   // a cyclist along the lane next to it
});
test('A car stops for someone on a zebra and drives on once they are past',()=>{
  const c={v:7,z:0}; let x=5,least=99,stopped=false;
  for(let i=0;i<600;i++) {
    const way=straight.map(p=>({...p,z:p.z+c.z})), g=heed(way,L/2,W/2,c.v,[{x,z:-20,vx:-1.36,vz:0}]);
    c.v+=Math.max(-8/60,Math.min(2.6/60,Math.min(9,approach(g))-c.v)); c.z-=c.v/60; x-=1.36/60;
    if(Math.abs(x)<W/2+.3) least=Math.min(least,Math.abs(-20-c.z)-L/2);
    stopped||=c.v<2.5;
  }
  assert.ok(least>.6,'came within '+least); assert.ok(stopped); assert.ok(c.z<-30,'drove on');
});
