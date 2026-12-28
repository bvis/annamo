// The operator's track is a guide through the street, sometimes running
// along the stops on the kerb. Correct only its lateral offset. Never jump
// onto a crossing street, or pull a bus across a junction to a road endpoint.
export function busLane(x,z,yaw,streets,raised,prefer=null) {
  const dx=-Math.sin(yaw), dz=-Math.cos(yaw);
  const clear=(u,v)=>!raised(u,v) && !raised(u-dz*1.25,v+dx*1.25) && !raised(u+dz*1.25,v-dx*1.25);
  const crossed=(a,b)=>{
    const span=Math.abs(b-a);
    if(span<1.1) return false;
    const n=Math.ceil(span/.75);
    for(let k=1;k<n;k++) {
      const o=a+(b-a)*k/n;
      if(raised(x-dz*o,z+dx*o)) return true;
    }
    return false;
  };
  const onRoute=clear(x,z) && (prefer===null || !crossed(prefer,0));
  let best=onRoute ? 5.5+(prefer===null?0:Math.abs(prefer)*.45) : Infinity;
  let offset=onRoute ? 0 : null;
  for(const e of streets) {
    if(Math.abs(x-e.cx)>e.r+16 || Math.abs(z-e.cz)>e.r+16) continue;
    for(let i=1;i<e.p.length;i++) {
      const [a,b]=e.p[i-1],[u,v]=e.p[i],l=Math.hypot(u-a,v-b);
      if(l<.01) continue;
      const ax=(u-a)/l,az=(v-b)/l, dot=dx*ax+dz*az;
      if(dot<.85) continue;
      const along=(x-a)*ax+(z-b)*az;
      if(along < -3 || along>l+3) continue;
      const cross=(z-b)*ax-(x-a)*az;
      for(const lane of e.lan) {
        const d=(lane-cross)/dot;
        if(Math.abs(d)>9) continue;
        if(prefer!==null && crossed(prefer,d)) continue;
        const cost=Math.abs(d)+(1-dot)*25+Math.max(0,-along,along-l)+(prefer===null?0:Math.abs(d-prefer)*.5);
        if(cost>=best || !clear(x-dz*d,z+dx*d)) continue;
        offset=d;
        best=cost;
      }
    }
  }
  if(offset!==null) return offset;
  if(prefer!==null && Math.abs(prefer)<=9 && clear(x-dz*prefer,z+dx*prefer)) return prefer;
  if(clear(x,z) && (prefer===null || !crossed(prefer,0))) return 0;
  // A narrow lane may have only a few centimetres of spare width. A whole
  // metre search step can skip it entirely, especially beside a stop.
  const centre=prefer??0;
  for(let i=1;i<10;i++) for(const side of [-1,1]){
    const d=centre+i*side*.1;
    if(Math.abs(d)<=9 && clear(x-dz*d,z+dx*d)) return d;
  }
  // Some transit-only lanes don't appear in the general traffic graph.
  for(let i=1;i<=9;i++) for(const side of [-1,1]) {
    const d=i*side,u=x-dz*d,v=z+dx*d;
    if(prefer!==null && crossed(prefer,d)) continue;
    if(clear(u,v) && clear(u+dx*4,v+dz*4) && clear(u-dx*4,v-dz*4)) return d;
  }
  return null;
}
