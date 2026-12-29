import {TRAM} from '#city/facts';
import {wgslFn,normalGeometry,positionWorld,cameraPosition,normalWorld,positionGeometry,attribute,vec3,step,mix,texture,vec2,smoothstep,diffuseColor} from 'three/tsl';

// Convert the world ray to the pane's frame with screen derivatives. This
// also follows the hinge of a turning bus without another instance buffer.
const passengers=wgslFn(`
fn cabin(p:vec3f,n:vec3f,world:vec3f,outside:vec3f,eye:vec3f,pane:f32,section:f32)->vec3f{
  let axis=normalize(cross(vec3f(0.,1.,0.),n)+.00001);
  let ray=normalize(world-eye);
  let dist=length(world-eye);
  let face=max(.01,-dot(ray,outside));
  let du=vec2f(dot(dpdx(p),axis),dot(dpdy(p),axis));
  let dv=vec2f(dpdx(p.y),dpdy(p.y));
  let side=normalize(dpdx(world)*dv.y-dpdy(world)*dv.x+.00001)*sign(du.x*dv.y-du.y*dv.x);
  if(pane<.5 || dist>60.){return vec3f(0.);}
  let d=normalize(axis*dot(side,ray)+vec3f(0.,ray.y,0.)-n*face);
  let forward=normalize(d.xz+.00001);
  let across=vec2f(forward.y,-forward.x);
  var nearest=3.0;
  let far=p+d*2.35;
  let pole=abs(fract(far.z*.67)-.5);
  var col=mix(vec3f(.092,.15,.18),vec3f(.4,.42,.4),smoothstep(1.63,2.4,far.y));
  if(far.y<1.38 && pole<.19){col=vec3f(.04,.09,.16);}
  if(abs(far.y-2.27)<.024 || pole<.011){col=vec3f(.83,.54,.11);}
  for(var i=0;i<14;i++){
    let k=f32(i);
    let seed=fract(.13+k*.618);
    var center=vec2f(select(.87,-.87,i%2==1),(floor((k-1.)*.5)-2.)*1.68-.24);
    if(i>10){center=vec2f(select(.23,-.23,i==12),(k-12.)*1.68+.17);}
    if(i==0){
      if(section>0.){continue;}
      center=select(vec2f(-.76,-5.22),vec2f(0.,-2.37),section==0.);
    }else if(section>=0. && abs(center.y)>2.6){continue;}
    let offset=center-p.xz;
    let t=dot(offset,forward)/max(.001,length(d.xz));
    let u=-dot(offset,across);
    if(t<=0. || t>=nearest || abs(u)>.27){continue;}
    let y=p.y+d.y*t-select(select(1.62,2.035,i>10)+seed*.13,1.8,i==0);
    if(y<-.79 || y>.19){continue;}
    let head=vec2f(u/.112,y/.146);
    if(dot(head,head)<1.){
      col=select(mix(vec3f(.18,.085,.045),vec3f(.69,.41,.26),fract(seed*3.6)),vec3f(.05,.024,.016),y>.068+u*.16 || abs(u)>.096);
    }else if(y<-.11 && abs(u)<mix(.062,.23,smoothstep(.15,.24,-y))){
      col=select(mix(vec3f(.035,.06,.12),vec3f(.48,.16,.08),seed),vec3f(.047,.105,.18),i==0)*(1.-abs(u)*1.8);
    }else{continue;}
    nearest=t;
  }
  return col*smoothstep(.06,.5,face)*(1.-smoothstep(36.,60.,dist))*.72;
}`);
export function cabin(pane,section){
  return passengers(positionGeometry,normalGeometry,positionWorld,normalWorld,cameraPosition,pane,section);
}
export function tram(m,{section,logo}){
  const pane=attribute('pane','float'), p=positionGeometry;
  const glass=step(.5,pane).mul(step(pane,1.5));
  const body=step(1.5,pane).mul(step(pane,2.5));
  const roof=vec3(.075,.085,.09), green=vec3(...TRAM.band);
  let coat=mix(vec3(...TRAM.body),green,smoothstep(2.71,2.72,p.y));
  if(section===0 || section===4){
    const line=p.y.sub(.97).mul(.365).sub(2.88);
    coat=mix(coat,green,step(p.z,line));
    const u=p.x.greaterThan(0).select(p.z.negate().add(3.05),p.z.sub(1.25));
    const at=vec2(u.div(1.8),p.y.sub(2.765).div(.3));
    coat=mix(coat,vec3(.86),texture(logo,at).r);
  }
  const setup=m.setupDiffuseColor;
  m.setupDiffuseColor=function(builder){
    setup.call(this,builder);
    diffuseColor.rgb.assign(mix(diffuseColor.rgb,mix(coat,roof,smoothstep(3.17,3.19,p.y)),body));
  };
  m.roughnessNode=mix(.36,.05,glass);
  m.emissiveNode=cabin(glass,section);
}
