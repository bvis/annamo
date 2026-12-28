import {QuadMesh,NodeMaterial,RenderTarget,LinearMipmapLinearFilter} from 'three/webgpu';
import {Fn,texture,uv,vec2,vec3,vec4,uniform} from 'three/tsl';

// Same two frequency bands as photoRelief.js. Run once per uploaded sheet.
export function makeCarver(){
  let quad, source;
  const sharp=uniform(0), texel=uniform(1);
  function build(photo){
    source=texture(photo);
    const light=(p,lod)=>source.sample(p).level(sharp.add(lod).max(0)).rgb.dot(vec3(.3,.59,.11)).sqrt();
    function average(p,lod,r){
      const e=vec2(r,-r).div(2048);
      return light(p.add(e.xx),lod).add(light(p.add(e.xy),lod)).add(light(p.add(e.yx),lod)).add(light(p.add(e.yy),lod)).mul(.25);
    }
    const height=Fn(([p])=>{
      const fine=light(p,1), mid=average(p,3,5), wide=average(p,5,22);
      return fine.sub(mid).div(mid.add(.15)).clamp(-.45,.45).mul(.03)
        .add(mid.sub(wide).div(wide.add(.15)).clamp(-.45,.45).mul(.075));
    });
    const m=new NodeMaterial();
    m.depthTest=m.depthWrite=false;
    const at=uv(), shift=d=>height(at.add(d)).sub(height(at.sub(d)));
    const slope=vec2(shift(vec2(texel,0)),shift(vec2(0,texel))).div(texel.mul(4096/40));
    const gradient=slope.mul(-1.15).div(slope.length().mul(.55).add(1));
    m.fragmentNode=vec4(vec3(gradient,1).normalize().mul(.5).add(.5),height(at).mul(10).add(.5).saturate());
    return new QuadMesh(m);
  }
  return (renderer,sheet,photo,size)=>{
    const side=Math.max(256,size/2);
    if(sheet.target?.width!==side){
      sheet.target?.dispose();
      sheet.target=new RenderTarget(side,side,{depthBuffer:false,generateMipmaps:true,minFilter:LinearMipmapLinearFilter,anisotropy:4});
    }
    quad??=build(photo);
    source.value=photo;
    sharp.value=Math.log2(size/2048);
    texel.value=1/side;
    const before=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(sheet.target);
      quad.render(renderer);
      return sheet.target.texture;
    }finally{
      renderer.setRenderTarget(before);
    }
  };
}
