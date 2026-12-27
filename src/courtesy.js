// How a driver treats the player: brakes for them, leaves room, goes round,
// and says so with the horn. Works in the driver's frame: `ahead` is metres in
// front of the middle of the car, `side` metres to its right.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

const LOOK=2.2;     // seconds a driver thinks ahead
export const SHY=.45;      // room every lane has beside a car
export const BESIDE=1.15;  // and what the next lane lends when nobody is in it

/** Lanes to the right of the middle. Where the map had no width for a two-way street it put both directions on the middle line. */
/** The lane next to a bus lane, for whoever has no business in it. */
export const beside=(bus,lanes)=>bus>0 ? bus-1 : Math.min(1,lanes-1);
export const ownSide=(lanes,twoWay,width)=>twoWay ? lanes.map(v=>Math.max(v,Math.min(1.5,width/4))) : lanes;

/** The speed to close a gap with: an even 3.5 m/s² of braking that softens at the end. */
export const approach=gap=>gap>0 ? Math.sqrt(4.41+7*gap)-2.1 : 0;

/** Where the rider is and goes, seen from the car. */
export function sight(car,rider,length,width) {
  const s=Math.sin(car.yaw??0), c=Math.cos(car.yaw??0), x=rider.x-car.x, z=rider.z-car.z;
  const vx=Math.sin(rider.yaw)*rider.v, vz=-Math.cos(rider.yaw)*rider.v;
  const along=Math.abs(Math.cos(rider.yaw+(car.yaw??0))), across=Math.sqrt(Math.max(0,1-along*along));
  return {ahead:-x*s-z*c, side:x*c-z*s, va:-vx*s-vz*c, vs:vx*c-vz*s,
    long:(along*length+across*width)/2, wide:(across*length+along*width)/2};
}

/** The gap a driver keeps to the rider, and how soon the two would meet. Infinity if they never do. */
export function foresee(me,car,L,W,yielding=false) {
  const reach=W/2+me.wide+(yielding ? -.4 : .3), front=L/2+me.long;
  if(me.ahead<-front || me.ahead>45) return {gap:Infinity,now:false};
  // Already in the lane: follow, and count on them rolling on for a moment.
  if(Math.abs(me.side)<reach && me.ahead>0)
    return {gap:me.ahead-front-1+Math.max(0,me.va)*.5, now:true};
  if(yielding || Math.abs(me.vs)<.3) return {gap:Infinity,now:false};
  // About to cross or cut in: would both be in the same place?
  for(let t=.1;t<=LOOK;t+=.15) {
    const ahead=me.ahead+me.va*t;
    if(Math.abs(me.side+me.vs*t)>=reach) continue;
    if(ahead-car.v*t<-front) return {gap:Infinity,now:false}; // the car is through first
    if(ahead-car.v*t<front+1.5+car.v*.25) return {gap:Math.max(0,ahead-front-1),now:false,soon:t};
  }
  return {gap:Infinity,now:false};
}

/** How far to move over (+ is right) for a rider beside or half in the lane. `room` is [left, right]. */
export function makeRoom(me,L,W,room) {
  if(me.ahead<-L/2-1.5 || me.ahead>22) return 0;
  const free=Math.abs(me.side)-W/2-me.wide;
  // Straight ahead there is nothing to give: that is for following or going round.
  if(free>1.3 || Math.abs(me.side)<.45) return 0;
  return clamp(-Math.sign(me.side)*(1.3-free),-room[0],room[1]);
}

/** What a driver does this instant. Keeps its mood in c.mind.
    around: {lights, queue, rem, room:[left,right], lanes:[left,right]} */
export function mind(c,me,L,W,dt,around,yielding=false) {
  const m=c.mind ??= {wait:0, patience:1.6+3*Math.random(), horn:0, calm:0, slow:0, was:Infinity};
  m.horn=Math.max(0,m.horn-dt); m.calm=Math.max(0,m.calm-dt);
  const see=foresee(me,c,L,W,yielding), out={gap:see.gap, limit:Infinity, shift:0, turn:0, honk:''};
  const near=me.ahead>-L/2-1 && me.ahead<16;
  out.shift=makeRoom({...me,side:me.side+(c.shift??0)},L,W,around.room); // as seen from the middle of the lane
  // Pass a rider slowly when there is little air between them.
  const free=Math.abs(me.side+(c.shift??0)-out.shift)-W/2-me.wide;
  if(near && Math.abs(me.side)>.45 && free<1.4) out.limit=Math.max(2.2,me.va+2.5+3*Math.max(0,free));
  // Cut off: a hard stop that was not needed a moment ago.
  const need=see.gap<Infinity ? (c.v*c.v-Math.max(0,me.va)**2)/(2*Math.max(.4,see.gap)) : 0;
  if(need>5 && c.v>3.5 && m.was>c.v*1.3 && !m.horn) { out.honk='angry'; m.horn=4; m.calm=3; }
  m.was=see.gap;
  const held=see.now && see.gap<9 && !around.lights && !around.queue;
  // Behind someone much slower: go round, if the next lane is free.
  m.slow=held && me.va<(c.top??9)-3.5 ? m.slow+dt : 0;
  if(m.slow>1.1 && around.rem>32) {
    const [left,right]=around.lanes, side=left && (me.side>=0 || !right) ? -1 : right ? 1 : 0;
    if(side) { out.turn=side; m.slow=m.wait=0; }
  }
  // Nowhere to go: wait, then ask, then insist, less and less often.
  if(held && c.v<1.2 && me.va<1) {
    m.wait+=dt;
    if(m.wait>m.patience && !m.horn) { out.honk=m.asked>1 ? 'long' : 'short'; m.asked=(m.asked??0)+1; m.horn=4.5+2.5*m.asked; }
  } else if(!see.now || me.va>2) { m.wait=Math.max(0,m.wait-dt*2); if(!m.wait) m.asked=0; }
  return out;
}

const MARGIN=1.4;   // air left in front of someone on foot
/** The gap to whoever crosses the way of a car or bus: people on a zebra, cyclists on their lane.
    way: [{x,z,dx,dz,at}] is where its middle will be, `at` metres on; front and half are half its length and width.
    folk: {x,z,vx,vz}. One who is through before the car comes, or comes after it, needs no gap. */
export function heed(way,front,half,v,folk) {
  let gap=Infinity;
  const step=way.length>1 ? way[1].at-way[0].at : 1.5;
  for(const f of folk) for(const p of way) {
    const x=f.x-p.x, z=f.z-p.z, along=x*p.dx+z*p.dz;
    if(Math.abs(along)>step*.6) continue;
    const at=p.at+along, side=z*p.dx-x*p.dz;
    if(at<front || Math.abs(side)>14) continue;
    const across=f.vz*p.dx-f.vx*p.dz, reach=half+(f.wide??.5), away=Math.abs(side);
    const drive=Math.max(0,at-front)/Math.max(v,2.5);
    if(away<reach) {
      if(across*side>0 && (reach-away)/Math.abs(across)+.6<drive) continue; // off the lane in time
    } else {
      if(across*side>=0 || Math.abs(across)<.3) continue;                  // stands beside it, or walks off
      if((away-reach)/Math.abs(across)>drive+2*front/Math.max(v,3)+.8) continue;  // the car is through first
      if((away+reach)/Math.abs(across)+.6<drive) continue;
    }
    gap=Math.min(gap,at-front-MARGIN+Math.max(0,f.vx*p.dx+f.vz*p.dz)*.5);
    break;
  }
  return gap;
}
