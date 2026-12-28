import {hash} from '../shared/hash.js';
import {LEFT,RIGHT,BRAKE} from '../traffic/signals.js';

const lane=c=>c.lane%c.e.lan.length;
const centre=c=>c.e.lan[lane(c)]+(c.shift||0);
const ordinary=c=>!c.e.ys && c.e.pace<=1 && !(c.from>=0) && !c.e.free;

// Reserve a short stretch of existing parallel parking. Do this before
// creating static collision walls so there is no invisible parked car.
export function bays(edges,park,ox,oz){
  const keepClear=new Set();
  const slots=Object.entries(park).filter(([k])=>k!=='moto').flatMap(([,l])=>l);
  for(const row of slots){
    const [x,z,a]=row;
    if(hash(x*10,z*10,753)>.12 || keepClear.has(row)) continue;
    for(const e of edges){
      if(e.ys || e.L<66 || e.pace>1 || e.bay || !e.lan.length ||
        Math.abs(x+ox-e.cx)>e.r || Math.abs(z+oz-e.cz)>e.r) continue;
      const right=Math.max(...e.lan);
      if(e.lan[e.bus]===right) continue;
      for(let i=1;i<e.p.length;i++){
        const [X,Z,S]=e.p[i-1],[u,v,t]=e.p[i], length=t-S;
        if(length<20) continue;
        const dx=(u-X)/length,dz=(v-Z)/length;
        if(Math.abs(Math.sin(a)*dx+Math.cos(a)*dz)<.985) continue;
        const b=x+ox-X,c=z+oz-Z,d=b*dx+c*dz, offset=c*dx-b*dz-right;
        if(d<10 || length-d<10 || S+d<29 || e.L-S-d<Math.max(23,e.halt+11) ||
           offset<2.1 || offset>3.25) continue;
        if((park.moto??[]).some(([p,q])=>Math.hypot(p-x,q-z)<9)) continue;
        e.bay={s:S+d,offset};
        for(const other of slots) if(Math.hypot(other[0]-x,other[1]-z)<10) keepClear.add(other);
        break;
      }
      if(keepClear.has(row)) break;
    }
  }
  return keepClear;
}
export function kerbStop(c,queue,me,dt){
  const bay=c.e.bay;
  if(!bay || !ordinary(c) || c.k==='moto' || c.m==='ambulance' || c.m==='guardia') return;
  const delivery=c.k==='van' && ['van','highVan','chiller','service'].includes(c.m);
  const d=bay.s-c.s;
  if(!c.call && d>18 && d<29 && c.e.lan[lane(c)]===Math.max(...c.e.lan)
    && (delivery||c.k==='taxi'||hash(c.serial,c.e.cx,19)<.24)
    && !queue.some(o=>o.call)){
    c.call={time:0,stay:c.k==='taxi'?5:delivery?11:17,leaving:false};
  }
  const stop=c.call;
  if(!stop) return;
  if(d< -10){ c.call=null; return; }
  if(!stop.leaving && d<.24 && c.v<.43){
    stop.time+=dt;
    if(stop.time>=stop.stay && Math.hypot(me.x-c.x,me.z-c.z)>8 &&
      !queue.some(o=>o!==c && lane(o)===lane(c) && o.s-c.s<7 && c.s-o.s<5+o.v*2))
      stop.leaving=true;
  }
  const progress=Math.min(1,Math.max(0,1-Math.abs(d)/9));
  return {shift:bay.offset*progress*progress*(3-2*progress),
    gap:stop.leaving?99:d, limit:Math.abs(d)<10?3.1:12,
    turn:stop.leaving || stop.time>=stop.stay?-1:1,
    hazards:delivery && stop.time>0 && !stop.leaving};
}

// A scooter can pass a slow queue between two lanes only while both
// flanks are clear. Keep its lateral position until it can merge.
export function filterLane(c,queue,rem){
  if(c.k!=='moto' || !ordinary(c) || c.e.lan.length<2 || lane(c)===c.e.bus) return 0;
  const mine=c.e.lan[lane(c)], margin=o=>(c.w+o.w)/2+.14;
  const beside=queue.filter(o=>o!==c && Math.abs(o.s-c.s)<4.5);
  if(c.filter && beside.some(o=>Math.abs(centre(o)-mine)<margin(o))) return c.filter;
  if(c.v>5 || rem<21 || c.s<12 ||
    !queue.some(o=>o!==c && o.v<2 && lane(o)===lane(c) && o.s>c.s && o.s-c.s<13)) return 0;
  for(const [i,v] of c.e.lan.entries()){
    if(i===c.e.bus || Math.abs(v-mine)<2.9 || Math.abs(v-mine)>3.9) continue;
    const middle=(mine+v)/2;
    if(queue.some(o=>o!==c && o.s-c.s<16 && o.s-c.s> -8 &&
      (Math.abs(centre(o)-middle)<margin(o) || o.v>5 || o.from>=0 || o.filter))) continue;
    return middle-mine;
  }
  return 0;
}

// Distances are measured along the scheduled route. Stop only once,
// even when held by a light, and close both door leaves before departure.
export function boarding(c,step){
  const stops=c.run.dist;
  if(c.nextStop==null){
    c.nextStop=0;
    while(c.nextStop<stops.length && stops[c.nextStop]<c.s-1) c.nextStop++;
  }
  c.door=0;
  const end=c.terminal ?? stops.length-1;
  while(c.nextStop<end && stops[c.nextStop]<c.s-2) c.nextStop++;
  // A vehicle with a rider aboard also stops at the end of its way, and stays there.
  if(c.nextStop>=end && !c.ridden) return Infinity;
  const d=stops[c.nextStop]-c.s;
  if(d>.32 || c.v>.24) return Math.sqrt(4*Math.max(0,d));
  c.v=0;
  c.boardTime=(c.boardTime||0)+step;
  const dwell=c.dwell ?? 4.5;
  if(c.keepOpen || c.linger>0 || c.nextStop>=end) c.boardTime=Math.min(c.boardTime,dwell/2);
  c.door=Math.max(0,Math.min(1,c.boardTime*1.8,(dwell-c.boardTime)*1.8));
  if(c.boardTime>=dwell){ c.nextStop++; c.boardTime=0; }
  return 0;
}

export function stopSignals(c,stop){
  if(stop?.hazards) c.flags=BRAKE|LEFT|RIGHT;
  if(c.responding) c.flags|=8;
}
