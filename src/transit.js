import {CLOCK} from '#city/facts';

const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:CLOCK.timeZone,
  year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function local(now) {
  const [y,m,d,h,mi,s]=clock.format(now*1000).match(/\d+/g).map(Number);
  return [Date.UTC(y,m-1,d),now-(h*3600+mi*60+s+now%1)];
}
// The snapshot holds one weekday (1), one Saturday (2) and one Sunday (4).
// Public holidays run the Sunday service.
const holidays=new Set(CLOCK.holidays);
export function dayKind(ms) {
  const d=new Date(ms), weekday=d.getUTCDay();
  if(weekday===0 || holidays.has(d.getUTCMonth()+1+'-'+d.getUTCDate())) return 4;
  return weekday===6 ? 2 : 1;
}

function path(delta) {
  let x=0,z=0,d=0;
  const points=[];
  for(let i=0;i<delta.length;i+=2) {
    x+=delta[i]/10; z+=delta[i+1]/10;
    if(i) d+=Math.hypot(delta[i],delta[i+1])/10;
    points.push([x,z,d]);
  }
  return points;
}
export function point(points,d) {
  let a=0,b=points.length-1;
  while(b-a>1) {
    const i=(a+b)>>1;
    if(points[i][2]<d) a=i; else b=i;
  }
  const [x,z,s]=points[a],[u,v,t]=points[b];
  const f=Math.min(1,Math.max(0,(d-s)/(t-s||1)));
  return [x+(u-x)*f,z+(v-z)*f];
}

// Use the city's real clock, including yesterday's trips after midnight.
// The rider's light slider is independent of transit time.
export class Transit {
  constructor(data) {
    this.data=data;
    this.paths=data.paths.map(path);
    // Trips are sorted by departure. A refresh needs only those that overlap now.
    this.duration=data.times.reduce((m,t)=>Math.max(m,t.at(-1)),0);
    this.runs=[];
    this.checked=-Infinity;
  }
  refresh(now) {
    const {trips,times,patterns}=this.data;
    const [day,midnight]=local(now);
    this.runs=[];
    for(const offset of [0,-1]) {
      const kind=dayKind(day+offset*86400000), start=midnight+offset*86400;
      let lo=0,hi=trips.length;
      while(lo<hi) {
        const mid=(lo+hi)>>1;
        if(trips[mid][1]<now-start-this.duration) lo=mid+1;
        else hi=mid;
      }
      for(let i=lo;i<trips.length;i++) {
        const [days,begin,pattern,timing]=trips[i];
        if(begin+start>now+35) break;
        if(!(days&kind) || begin+start+times[timing].at(-1)<now) continue;
        const [op,number,index,dist,names]=patterns[pattern];
        this.runs.push({id:day/86400000+offset+'/'+i,pattern,op,number,to:names?.at(-1)??'',points:this.paths[index],dist,
          time:times[timing].map(v=>start+begin+v)});
      }
    }
    this.checked=now;
  }
  /** When the next vehicles are timed at stops: refs are [pattern, stop] pairs. Sorted, soonest first. */
  arrivals(now,refs,horizon=1800) {
    const {trips,times}=this.data;
    this.byPattern??=trips.reduce((m,t)=>(m.get(t[2])??m.set(t[2],[]).get(t[2])).push(t)&&m,new Map());
    const [day,midnight]=local(now), found=[];
    for(const offset of [1,0,-1]) {
      const kind=dayKind(day+offset*86400000), start=midnight+offset*86400;
      for(const [pattern,stop] of refs) for(const [days,begin,,timing] of this.byPattern.get(pattern)??[]) {
        const at=start+begin+times[timing][stop];
        // `before` is when it is timed at the stop before this one.
        if(days&kind && at>=now && at<=now+horizon) found.push({pattern,stop,at,before:stop ? start+begin+times[timing][stop-1] : null});
      }
    }
    return found.sort((a,b)=>a.at-b.at);
  }
  nearby(now,x,z,radius) {
    if(now-this.checked>15 || now<this.checked) this.refresh(now);
    const result=[];
    for(const r of this.runs) {
      const {time,dist,points}=r;
      if(now<time[0] || now>=time.at(-1)) continue;
      let j=1;
      while(time[j]<=now) j++;
      const span=time[j]-time[j-1], dwell=Math.min(7,span*.16);
      const speed=(dist[j]-dist[j-1])/(span-dwell);
      const s=dist[j-1]+Math.max(0,now-time[j-1]-dwell)*speed;
      const [a,b]=point(points,s);
      if((x-a)**2+(z-b)**2<radius**2) result.push({...r,s,speed:now<time[j-1]+dwell ? 0 : speed});
    }
    return result;
  }
}
