import {MeshBasicNodeMaterial,DoubleSide} from 'three/webgpu';
import {attribute,vec3,vec4,uniform,positionGeometry as point,cameraPosition,modelWorldMatrix,step,mix,smoothstep,varying} from 'three/tsl';

export function particles(source){
  const U=source.uniforms;
  const read=k=>uniform(U[k].value).onRenderUpdate(()=>U[k].value);
  const m=new MeshBasicNodeMaterial({side:DoubleSide,transparent:true,depthWrite:false,fog:false});
  if(U.uFall){
    const seed=attribute('seed','vec4'), box=vec3(26,15,26), eye=read('uEye');
    const local=seed.xyz.mul(box).add(read('uFall').mul(seed.w.mul(.2).add(.9))).sub(eye);
    const to=local.div(box).fract().sub(.5).mul(box), d=to.length(), dry=read('uDry');
    const dir=read('uGo').normalize(), side=dir.cross(to).add(.00001).normalize();
    const w=read('uPx').mul(d).mul(.62).max(.0022);
    m.positionNode=eye.add(to).add(dir.mul(seed.w.mul(.3).add(.22)).mul(point.y.sub(.5))).add(side.mul(w).mul(point.x));
    const a=w.reciprocal().mul(.00165).add(.25).mul(smoothstep(dry.add(.7),dry.mul(.8).add(2.2),d)).mul(smoothstep(9,13,d).oneMinus());
    m.colorNode=read('uTone');
    m.opacityNode=varying(a).mul(point.x.pow2().oneMinus()).mul(smoothstep(0,.35,point.y)).mul(smoothstep(0,.2,point.y.oneMinus())).mul(.34);
  } else if(U.uLight){
    // The bolt's halo adds light without obscuring the street behind it.
    for(const key of ['blending','blendSrc','blendDst','blendSrcAlpha','blendDstAlpha']) m[key]=source[key];
    const how=attribute('how','vec4'), to=attribute('to','vec3');
    const p=mix(point,to,how.x), e=p.sub(cameraPosition), d=e.length(), top=read('uTop');
    const w=how.z.max(read('uPx').mul(d)).mul(7.7);
    m.positionNode=p.add(to.sub(point).normalize().cross(e).add(.00001).normalize().mul(how.y).mul(w));
    const brightness=varying(how.w.mul(d.mul(-.00022).exp()).mul(smoothstep(top.sub(420),top,p.y).oneMinus()));
    const x=how.y.abs();
    m.colorNode=vec3(9,8.73,9).mul(smoothstep(.07,.17,x).oneMinus()).add(vec3(.38,.45,.9).mul(x.oneMinus().pow(3))).mul(brightness).mul(read('uLight'));
  } else {
    const a=attribute('a','vec4'), b=attribute('b','vec4'), c=attribute('c','vec4');
    const t=read('uTime').div(b.w.max(.001)).add(a.w).fract().mul(b.w);
    const dir=b.xyz.sub(vec3(0,t.mul(9.81),0));
    const center=a.xyz.add(b.xyz.mul(t)).add(vec3(read('uGust').mul(.35),-4.905,0).mul(t.pow2()));
    const eye=cameraPosition.sub(modelWorldMatrix.mul(vec4(center,1)).xyz);
    const side=dir.cross(eye).add(.0001).normalize();
    const spray=center.add(side.mul(point.x).mul(c.y)).add(dir.normalize().mul(point.y).mul(.08));
    const rim=a.xyz.add(vec3(point.x,0,point.y).mul(c.y));
    const curtain=a.xyz.add(vec3(b.x.mul(point.x),b.y.mul(point.y.oneMinus()),b.z.mul(point.x)).mul(.5));
    m.positionNode=mix(spray,mix(rim,curtain,step(2.5,c.x)),step(1.5,c.x));
    m.colorNode=read('uTone');
    m.opacityNode=point.x.abs().oneMinus().mul(.44);
  }
  return m;
}
