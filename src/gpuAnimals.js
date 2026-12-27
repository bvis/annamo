import {mix,attribute,positionGeometry,positionLocal,uniform,vec3,wgslFn} from 'three/tsl';

// Both rigs use the same compact vertex and instance records as the WebGL
// versions in dogs.js and pigeons.js. Pose before instance placement.
const bird=wgslFn(`
fn fly(p:vec3f,r:vec4f,d:vec4f)->vec3f{
  if(r.x<0.5){return p;}
  if(r.x<1.5){
    let a=d.x*r.w;
    let q=p.yz-r.yz;
    return vec3f(p.x,r.y+q.x*cos(a)+q.y*sin(a),r.z-q.x*sin(a)+q.y*cos(a)+d.y*r.w);
  }
  let side=select(-1.,1.,r.x<2.5);
  let w=max(0.,r.w-.03);
  let a=d.z*(sin(d.w)*.95+.18);
  let b=a+d.z*sin(d.w-.9)*.75;
  let e=vec2f(cos(a),sin(a))*min(w,.13)+vec2f(cos(b),sin(b))*max(0.,w-.13);
  return vec3f(side*(.03+e.x),p.y+e.y,p.z);
}`);
const dog=wgslFn(`
fn trot(p:vec3f,r:vec4f,d:vec4f,time:f32)->vec3f{
  if(r.x<.5){return p+vec3f(0.,d.y*.016*sin(12.566*d.x),0.);}
  if(r.x>5.5){
    let a=d.w*r.w*sin(time*13.+d.w*40.);
    let z=p.z-r.z;
    return vec3f(p.x*cos(a)+z*sin(a),p.y,r.z-p.x*sin(a)+z*cos(a));
  }
  var q=p.yz;
  var a=r.w*(d.z*1.3+d.y*.05*sin(12.566*d.x));
  if(r.x<4.5){
    let phase=6.2832*(d.x+r.w);
    let pivot=vec2f(r.y*.56,r.z);
    let k=(1.-smoothstep(r.y*.42,r.y*.72,p.y))*d.y*1.1*max(0.,-cos(phase));
    let offset=q-pivot;
    q=pivot+vec2f(offset.x*cos(k)+offset.y*sin(k),-offset.x*sin(k)+offset.y*cos(k));
    a=(1.-smoothstep(r.y*.8,r.y*1.15,q.x))*d.y*.62*sin(phase);
  }
  q-=r.yz;
  return vec3f(p.x,r.y+q.x*cos(a)+q.y*sin(a),r.z-q.x*sin(a)+q.y*cos(a));
}`);

export function creature(m,kind,wind){
  const setup=m.setupPosition;
  m.setupPosition=function(builder){
    const p=positionGeometry;
    if(kind==='lead'){
      const a=attribute('iA','vec3'), b=attribute('iB','vec3');
      const sag=attribute('iS','float').mul(4).mul(p.y).mul(p.y.oneMinus());
      positionLocal.assign(mix(a,b,p.y).add(vec3(p.x,sag.negate(),p.z)));
    }else{
      const r=attribute('aRig','vec4'), d=attribute('iD','vec4');
      positionLocal.assign(kind==='bird'?bird(p,r,d):dog(p,r,d,uniform(0).onRenderUpdate(()=>wind.value)));
    }
    return setup.call(this,builder);
  };
}
