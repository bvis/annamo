import {vec2,vec3,uniform,texture,positionGeometry,positionWorld,smoothstep,mix,transformNormalToView} from 'three/tsl';
import {U,SWELL} from '../nature/water.js';
import {wet} from '../sky/weather.js';
import {SEA} from '../nature/beach.js';

// The wave fan is authored around (0,0). WebGL places it in onBeforeCompile,
// which the native renderer never calls. Use the same snapped origin and yaw.
export function sea(m,fan){
  const read=u=>uniform(u.value).onRenderUpdate(()=>u.value);
  const time=read(wet.uTime), gust=read(wet.uGust);
  const rect=read(U.uShoreR);
  const shore=p=>texture(U.uShore.value,p.sub(rect.xy).mul(rect.zw)).level(0);
  const distance=s=>s.r.mul(255).sub(30).mul(.5);
  if(fan){
    const turn=read(U.uTurn), c=turn.cos(), s=turn.sin(), p=positionGeometry.xz;
    const world=read(U.uEye).xz.add(vec2(p.x.mul(c).sub(p.y.mul(s)),p.x.mul(s).add(p.y.mul(c))));
    const sample=shore(world), d=distance(sample);
    const fade=smoothstep(.55,.95,p.length().div(read(U.uReach))).oneMinus();
    const cycle=2*Math.PI/600;
    const waves=SWELL.map(({x,z,a,w})=>{
      const phase=world.dot(vec2(x,z)).add(time.mul(Math.round(w/cycle)*cycle));
      return phase.sin().sub(1).exp().mul(a);
    });
    const swell=waves.reduce((a,b)=>a.add(b)).mul(gust.mul(1.3).add(1))
      .mul(mix(.12,1,smoothstep(0,22,d))).mul(sample.b).mul(fade);
    const y=swell.add(SEA+.004).add(smoothstep(2,14,d).mul(.031)).sub(d.lessThan(-11).select(60,0));
    m.positionNode=vec3(world.x,y,world.y);
  }
  // Shade both meshes alike where the fan meets the flat sea.
  const p=positionWorld.xz, sample=shore(p);
  const shallow=sample.g.mul(distance(sample).max(0).mul(-.045).exp());
  const ripple=texture(U.uRip.value,p.mul(.105).add(time.mul(vec2(.055,.035))));
  const slope=ripple.xy.sub(.502).mul(.36).mul(gust.add(1));
  m.normalNode=transformNormalToView(vec3(slope.x.negate(),1,slope.y.negate()).normalize());
  m.colorNode=mix(vec3(.010,.074,.118),vec3(.034,.205,.225),shallow.mul(.8));
  m.roughnessNode=read(wet.uRain).mul(.1).add(.18);
}
