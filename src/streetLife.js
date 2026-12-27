import {kioskOpen,openness} from './business.js';
import { stands, onRails } from './stands.js';
import {wet} from './weather.js';
import {TILE} from './land.js';
import {THREE,hash,box,rod,merge} from './util.js';
import {SIT,CYCLE,WAIT,TALK,PHONE,SNAP,CHAT,UMBRELLA,WAIT_UMBRELLA,variants} from './poses.js';
import {fade} from './company.js';
import {grip} from './umbrella.js';
import {CROWD} from './crowd.js';
import {guests,serve,waiters} from './terraceLife.js';
import {customers} from './kioskPlaces.js';
import {SIGHTS,STATUES} from '#city/facts';
import {seen,shot,visitors} from './sights.js';
import {benchSitters,plazaPairs} from './plaza.js';
import {bikeMat,ridingBike} from './bike.js';
import {cross} from './streets.js';
import {Cyclists} from './cycling.js';
import {waiting} from './stopPlaces.js';

// What a waiter carries on the raised hand, and what the living statues stand on.
const tray=()=>merge([rod([0,.03,0],[0,.045,0],.19,'#b9bdbd',.2,14),
  ...[[-.07,.05,'#e9dfc9'],[.08,.06,'#d9a441'],[.02,-.09,'#7a2f22']].map(([x,z,c])=>rod([x,.045,z],[x,.15,z],.03,c,.034,7))]);
const plinth=()=>merge([box(.72,.42,.72,0,.21,0,'#8f7a4b'),box(.8,.05,.8,0,.44,0,'#b89a58')]);

export function streetLife(scene,ground,tiles,hi){
  const limit=hi?12:7, reach=hi?125:88, cap=hi?150:95, seats=hi?230:100;
  const meshes=ridingBike().map((g,i)=>{
    const m=new THREE.InstancedMesh(g,bikeMat,i===1?2*limit:limit);
    m.frustumCulled=false; m.count=0; m.receiveShadow=true; scene.add(m);
    return m;
  });
  const [frames,wheels,bags]=meshes;
  const few=(g,n)=>{ const m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.2}),n); m.frustumCulled=false; m.count=0; m.castShadow=m.receiveShadow=true; scene.add(m); meshes.push(m); return m; };
  const cigarettes=few(merge([box(.008,.008,.072,0,0,-.036,'#eae5da'),
    box(.009,.009,.009,0,0,-.075,'#f66022')]),12);
  const trays=few(tray(),24), plinths=few(plinth(),STATUES.length);
  /* Those who sit at the tables near by: the nearest first, looked up again only when the rider has moved on or the hour has changed. */
  let sat=[], where={x:1e9,z:0,changed:-1,hour:-1,rain:-1};
  function seated(me,rain){
    const {hour=16.8,changed}=tiles.world, wetter=Math.round(rain*8);
    if(Math.hypot(me.x-where.x,me.z-where.z)<7 && where.changed===changed && where.hour===hour && where.rain===wetter) return sat;
    where={x:me.x,z:me.z,changed,hour,rain:wetter};
    const near=[];
    for(const t of tiles.ready){
      const x=me.x-t.ox, z=me.z-t.oz;
      for(const q of t.tables){ const d=Math.hypot(q[0]-x,q[2]-z); if(d<reach+7) near.push([d,q,t]); }
    }
    near.sort((a,b)=>a[0]-b[0]);
    sat=[];
    for(const [,q,t] of near){
      if(sat.length>=seats) break;
      for(const p of guests(q,t.ox,t.oz,hour,rain)) sat.push({...p,y:q[1]});
    }
    return sat;
  }
  /** Visitors stand where the city around a sight is built already. */
  const crowds=new Map();
  function around(s){
    const now=tiles.world.changed, was=crowds.get(s);
    if(was?.changed===now) return was.list;
    const {solid}=tiles.world, free=(x,z)=>ground.raised(x,z) && !onRails(x,z) && !solid.out({x,z},.4);
    const list=visitors(s,free,(x,z,X,Z)=>solid.ray(x,z,X,Z),hi?9:6);
    crowds.set(s,{changed:now,list});
    return list;
  }
  const M=new THREE.Matrix4(),W=new THREE.Matrix4(),T=new THREE.Matrix4();
  const cyclists=tiles.world.cyclists=new Cyclists(limit,reach);
  let before=0, onRoad=[];
  tiles.world.traffic.cyclists=cyclists.list;
  return function update(me,crowd,feet,quiet,also){
    for(const m of meshes) m.count=0;
    const time=tiles.world.traffic.clock??0, dt=Math.min(.1,Math.max(0,time-before));
    before=time;
    if(quiet){ cyclists.list.length=0; tiles.world.traffic.walkers=[]; return; }
    cyclists.lanes(tiles.ready.flatMap(t=>t.rides),tiles.world.changed);
    cyclists.update(dt,me,tiles.world.traffic.phase,ground.raised,onRoad);
    const riders=cyclists.list.map(c=>({x:c.x,z:c.z,vx:c.dx*c.v,vz:c.dz*c.v}));
    if(!(me.h>1)) riders.push({x:me.x,z:me.z,vx:Math.sin(me.yaw)*me.v,vz:-Math.cos(me.yaw)*me.v});
    onRoad=[];
    const cars=tiles.world.traffic.cars.filter(c=>c.v>1 && Math.abs(c.x-me.x)<reach+30 && Math.abs(c.z-me.z)<reach+30)
      .map(c=>({x:c.x,z:c.z,vx:-Math.sin(c.yaw)*c.v,vz:-Math.cos(c.yaw)*c.v}));
    // Who waits for a bus or a tram may well be reading.
    const idle=seed=>seed*7.3%1<.45 ? PHONE : WAIT;
    let count=0;
    function person(x,z,yaw,pose,seed,phase=time*.17+seed,y,lean=0,{tone=.89+.22*seed,from=null,extra=false}={}){
      const d=Math.hypot(x-me.x,z-me.z);
      if(d>reach || !extra && count>=cap) return false;
      y??=ground.height(x,z);
      M.makeRotationY(yaw);
      if(lean) M.multiply(T.makeRotationZ(lean));
      M.setPosition(x,y,z);
      crowd.put(Math.floor(seed*variants),d,M.elements,phase,tone,pose,from);
      feet.put(x,y,z,yaw,.54,pose===CYCLE?1.86:.82,d);
      if(!extra) count++;
      return true;
    }
    // Short, local exchanges use the same bodies and walk cycles as
    // pedestrians. Only show boarding where the pavement reaches the door.
    for(const c of tiles.world.traffic.cars){
      const bus=c.door>.7, taxi=c.k==='taxi' && c.call?.time>0 && !c.call.leaving;
      if(!(bus||taxi) || Math.hypot(me.x-c.x,me.z-c.z)>45) continue;
      const sn=Math.sin(c.yaw),cs=Math.cos(c.yaw);
      const along=taxi?.65:c.m==='bendy'?-4.88:-5;
      const x=c.x+sn*along,z=c.z+cs*along;
      const age=taxi?c.call.time:c.boardTime, seed=hash(c.serial??c.nextStop,54);
      const distance=taxi?1.7:2.6, edge=taxi?c.w*.5:1.32;
      const progress=Math.max(0,age-.55)*1.12;
      if(progress>distance || !ground.raised(x+cs*(edge+distance),z-sn*(edge+distance))) continue;
      const out=edge+distance-progress;
      person(x+cs*out,z-sn*out,c.yaw+Math.PI/2,progress>0?-1:WAIT,seed,progress/1.45);
    }
    for(const c of cyclists.list){
      if(!person(c.x,c.z,c.yaw,CYCLE,c.seed,c.gone/5.5,undefined,c.lean)) continue;
      frames.setMatrixAt(frames.count++,M);
      for(const offset of [.5,-.56]){
        W.makeRotationX(-c.gone/.34).setPosition(0,.34,offset).premultiply(M);
        wheels.setMatrixAt(wheels.count++,W);
      }
      if(c.seed<.28) bags.setMatrixAt(bags.count++,M);
    }
    const rain=wet.uRain.value;
    for(const t of tiles.at.values()){
      if(!t.ready) continue;
      const {ox,oz}=t;
      if(Math.abs(ox+TILE/2-me.x)>TILE/2+reach || Math.abs(oz+TILE/2-me.z)>TILE/2+reach) continue;
      for(const p of t.crossings){
        if(Math.hypot(ox+p.x-me.x,oz+p.z-me.z)>reach+20) continue;
        const seed=hash(t.seed,p.x), w=cross(p,time,dt,riders,ox,oz,cars), still=w.v<.15;
        const x=ox+p.x+p.dx*w.s, z=oz+p.z+p.dz*w.s;
        if(w.s>0 && w.s<p.L) onRoad.push({x,z,vx:p.dx*w.dir*w.v,vz:p.dz*w.dir*w.v});
        person(x,z,Math.atan2(-w.dir*p.dx,-w.dir*p.dz),still?WAIT:-1,seed,still?undefined:w.walked/1.5);
      }
      for(const [x,z,a,side] of t.W.things.bus){
        const yaw=-a+(side>0?Math.PI:0);
        person(ox+x+1.35*Math.cos(yaw),oz+z-1.35*Math.sin(yaw),yaw+Math.PI,idle(hash(x,z)),hash(x,z));
      }
      for(const stop of t.W.things.flag){
        const {x,z,yaw}=waiting(stop);
        person(ox+x,oz+z,yaw,idle(hash(x,z)),hash(x,z));
      }
    }
    tiles.world.traffic.walkers=onRoad; // drivers look out for them
    for(const stand of stands) for(const {x,z,yaw,l} of stand.sheds){
      if(Math.hypot(x-me.x,z-me.z)>reach) continue;
      for(const k of l>9 ? [-5.1,2.3] : [.9]){ // on the platform, looking at the track
        const X=x+k*Math.cos(yaw)+.45*Math.sin(yaw), Z=z-k*Math.sin(yaw)+.45*Math.cos(yaw);
        person(X,Z,yaw+Math.PI,idle(hash(x,k)),hash(x,k));
      }
    }
    for(const t of tiles.at.values()){
      if(!t.ready) continue;
      const {ox,oz}=t;
      if(Math.abs(ox+TILE/2-me.x)>TILE/2+reach || Math.abs(oz+TILE/2-me.z)>TILE/2+reach) continue;
      const hour=tiles.world.hour??17;
      for(const p of t.panes){
        if(p.door==null || Math.abs(p.x-me.x)+Math.abs(p.z-me.z)>48 || openness(p.code,hour)<.95) continue;
        const seed=hash(p.seed,387), age=(time+seed*119)%79;
        const smoking=p.room===1 && rain<.15 && seed<.5;
        const wait=smoking?23:3.2;
        if(age>wait+4) continue;
        const travel=Math.min(age,wait+4-age,1.65), back=age>wait+2;
        const out=travel*1.14-.32, side=p.door*p.w;
        const X=p.x+p.nz*side,Z=p.z-p.nx*side;
        const x=X+p.nx*out,z=Z+p.nz*out;
        if(!ground.raised(X+p.nx*1.55,Z+p.nz*1.55) || (out>.5 && tiles.world.solid.out({x,z},.28))) continue;
        const yaw=Math.atan2(-p.nx,-p.nz)+Math.PI*Math.max(0,Math.min(1,(age-wait-1.65)/.7));
        const pose=travel<1.65?-1:smoking?WAIT:PHONE;
        const phase=pose===-1?(back?4-travel:travel)*.78:time*.14;
        if(!person(x,z,yaw,pose,seed,phase) || !smoking || pose!==WAIT || cigarettes.count>=12) continue;
        const v=Math.floor(seed*variants), head=CROWD.list[v].joints[5];
        const turn=.32*Math.sin(phase*Math.PI*2);
        W.copy(M).multiply(T.makeTranslation(head[0],head[1]+.045,head[2]));
        W.multiply(T.makeRotationY(turn)).multiply(T.makeTranslation(.024,0,-.095));
        cigarettes.setMatrixAt(cigarettes.count++,W);
      }
      if(rain<.2 && (tiles.world.hour??17)>7) for(const w of t.waiters??=waiters(t.tables,(x,z)=>ground.raised(x+ox,z+oz) && !tiles.world.solid.out({x:x+ox,z:z+oz},.25))){
        const d=Math.hypot(ox+w.x-me.x,oz+w.z-me.z);
        if(d>reach) continue;
        const v=Math.floor(w.seed*variants), stands=serve(w,dt,CROWD.list[v].stride), pose=stands?WAIT_UMBRELLA:UMBRELLA, phase=stands?time*.13+w.seed:w.ph;
        if(w.yaw===null || !person(ox+w.x,oz+w.z,w.yaw,pose,w.seed,phase,undefined,0,{from:fade(w,pose,phase,dt),extra:true}) || d>60 || trays.count>=24) continue;
        const g=grip(CROWD.list[v].joints);
        trays.setMatrixAt(trays.count++,W.copy(M).multiply(T.makeTranslation(g.x,g.y+.03,g.z-.03)));
      }
      if(kioskOpen(tiles.world.hour??17)) for(const k of t.W.things.kiosk??[]){
        if(Math.hypot(ox+k[0]-me.x,oz+k[1]-me.z)>reach) continue;
        for(const p of customers(k)) if(p.role==='seller' || rain<.3+p.seed*.4)
          person(ox+p.x,oz+p.z,p.yaw,p.role==='talks'?TALK:p.role==='seller'&&p.seed<.6?TALK:WAIT,p.seed,time*.13+p.seed);
      }
      for(const b of t.W.things.bench??[]){
        if(Math.hypot(ox+b[0]-me.x,oz+b[1]-me.z)>reach) continue;
        for(const s of benchSitters(b,ox,oz,rain)) person(s.x,s.z,s.yaw,SIT,s.seed);
      }
      for(const p of (t.plazaChat ??= plazaPairs(t))){
        if(rain>.45+p.seed*.45) continue;
        if(Math.hypot(ox+p.cx-me.x,oz+p.cz-me.z)>reach) continue;
        if(onRails(ox+p.a.x,oz+p.a.z) || onRails(ox+p.b.x,oz+p.b.z)) continue; // nobody chats on the tracks
        const turn=time*.13+p.seed; // they talk by turns
        person(ox+p.a.x,oz+p.a.z,p.a.yaw,TALK,p.a.seed,turn);
        person(ox+p.b.x,oz+p.b.z,p.b.yaw,TALK,p.b.seed,turn+.5);
      }
    }
    for(const p of seated(me,rain)) person(p.x,p.z,p.yaw,p.talks?CHAT:SIT,p.seed,p.talks?time*.12+p.seed*.2+p.turn:undefined,p.y,0,{extra:true});
    if(rain<.3) for(const s of SIGHTS) if(seen(s,me,reach)) for(const p of around(s)){
      const does=shot(p,time), pose=does==='takes'?SNAP:does==='checks'?PHONE:does==='poses'?TALK:WAIT, phase=time*.13+p.seed;
      person(p.x,p.z,p.yaw,pose,p.seed,phase,undefined,0,{from:fade(p,pose,phase,dt)});
    }
    if(rain<.2) STATUES.forEach(([x,z],i)=>{
      const h=tiles.world.hour??17;
      if(h<10 || h>21.5 || Math.hypot(x-me.x,z-me.z)>reach || !ground.raised(x,z)) return;
      const y=ground.height(x,z), yaw=[2.7,-.4,2.4,-.6][i];
      plinths.setMatrixAt(plinths.count++,W.makeTranslation(x,y,z));
      // never moves: the phase stands still
      person(x,z,yaw,[TALK,WAIT_UMBRELLA,SNAP,TALK][i],(i*2+.5)/variants,[.17,.3,.1,.31][i],y+.465,0,{tone:2.5,extra:true});
      for(let k=0;k<3;k++){ // and a few who look on
        const a=yaw+(k-1)*.62+.1*i, X=x-2.9*Math.sin(a), Z=z-2.9*Math.cos(a), seed=hash(i,k,5);
        if(ground.raised(X,Z)) person(X,Z,a+Math.PI,k===i%3?SNAP:k===1?TALK:WAIT,seed,time*.13+seed);
      }
    });
    also?.(person);
    for(const m of meshes) m.instanceMatrix.needsUpdate=true;
  };
}
