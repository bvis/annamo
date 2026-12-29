import {attribute,vec3,cross,atan,positionLocal,positionGeometry,smoothstep,uniform} from 'three/tsl';
/* The wind of breeze.js for WebGPU. Twigs turn before the trees are set in place, trunks and limbs bend after. Trees share one beat here,
   told apart by where they stand. */
export function foliage(m,{wind,wet,part,DIR,GUST}){
  const t=uniform(0).onRenderUpdate(()=>wind.value), gust=uniform(0).onRenderUpdate(()=>wet.uGust.value);
  const air=vec3(DIR[0],0,DIR[1]), side=vec3(-DIR[1],0,DIR[0]), up=vec3(0,1,0);
  const beat=(w,a)=>t.mul(w).add(a).sin(), hinge=part==='crown' ? attribute('aHinge','vec4') : null;
  const blow=()=>{ const p=positionLocal, a=t.mul(GUST.pace).sub(p.x.mul(DIR[0]).add(p.z.mul(DIR[1])).mul(GUST.along)); return a.sin().mul(.29).add(a.mul(2.7).sin().mul(.18)).add(.5).mul(gust.mul(GUST.storm).add(GUST.still)); };
  const setup=m.setupPosition;
  m.setupPosition=function(builder){
    if(hinge){
      const r=positionGeometry.sub(hinge.xyz), c=hinge.w, k=gust.mul(.5).add(.17);
      const turn=vec3(c.mul(3).sin(),c.mul(2).cos(),c.mul(5).sin()).mul(k.mul(.075).add(.012)).mul(beat(5.6,c).add(beat(9.1,c.mul(3)).mul(.45))).mul(c.greaterThan(0).select(1,0));
      const bent=cross(turn,r).toVar();
      positionLocal.assign(positionGeometry.add(bent).add(cross(turn,bent).mul(.5)));
    }
    return setup.call(this,builder);
  };
  if(part==='blade'){
    // positionLocal already stands in its place here, so the height is that of the blade itself
    const p=positionLocal, wave=p.x.mul(DIR[0]).add(p.z.mul(DIR[1])), own=p.x.mul(7.3).add(p.z.mul(11.1));
    const bend=beat(2.2,wave.mul(-.8)).mul(.7).add(beat(4.7,own).mul(.3)).add(1.1);
    m.positionNode=positionLocal.add(air.mul(bend).add(side.mul(beat(3.1,own)).mul(.35)).mul(blow()).mul(positionGeometry.y.max(0)));
    return;
  }
  const k=blow(), h=(hinge ? hinge.y : part==='palm' ? positionGeometry.y.min(7.6) : positionGeometry.y.max(0)).div(8);
  let go=air.mul(beat(2.1,0).mul(.05).add(.11)).add(side.mul(beat(1.73,1)).mul(.032)).mul(h.mul(h));
  if(hinge){
    const b=attribute('aBend','vec4');
    go=go.add(air.mul(beat(2.83,b.y).mul(.085).add(.06)).add(up.mul(beat(2.41,b.y.mul(2))).mul(.05)).add(side.mul(beat(2.17,b.y.mul(3))).mul(.05)).mul(b.x));
    go=go.add(air.mul(beat(4.3,b.w)).mul(.05).add(up.mul(beat(3.67,b.w.mul(2))).mul(.04)).add(side.mul(beat(4.9,b.w.mul(3))).mul(.035)).mul(b.z));
  } else if(part==='palm'){
    const r=positionGeometry.sub(vec3(.11,7.6,.79)), out=smoothstep(.35,3,r.xz.length()), q=atan(r.z,r.x), a=q.mul(3).sin().mul(2.2).add(q.mul(5).sin().mul(1.6)).add(r.y.mul(.7));
    go=go.add(air.mul(beat(2.3,a).mul(.12).add(.16)).add(up.mul(beat(2.9,a)).mul(.24)).add(side.mul(beat(3.4,a.mul(2))).mul(.13)).mul(out.mul(out)));
  }
  m.positionNode=positionLocal.add(go.mul(k));
}
