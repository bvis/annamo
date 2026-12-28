import { THREE } from '../shared/util.js';
/* The relief of a sheet of photographed house fronts, worked out on the graphics card when the photograph arrives, so there
   is nothing more to download. In a street photograph joints, reveals and the hollows of ornament are dark beside what stands
   out. Two sizes of that are taken for height: strokes of some 10 cm, and mouldings and frames of up to half a metre.
   Broader light and shade is left alone, as it says nothing about the wall. rgb: normal; alpha: height, .5 for the wall. */
const carver = () => new THREE.ShaderMaterial({
  uniforms: { photo: { value: null }, sharp: { value: 0 }, texel: { value: 1 } }, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 at; void main(){ at=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `uniform sampler2D photo; uniform float sharp,texel; varying vec2 at;
    float light(vec2 p,float lod){ return sqrt(dot(textureLod(photo,p,max(0.,lod+sharp)).rgb,vec3(.3,.59,.11))); }
    // a wider look round, as one sample of a small mip level is a visible square
    float round4(vec2 p,float lod,float r){ vec2 e=vec2(r,-r)/2048.; return .25*(light(p+e.xx,lod)+light(p+e.xy,lod)+light(p+e.yx,lod)+light(p+e.yy,lod)); }
    float height(vec2 p){
      float fine=light(p,1.), mid=round4(p,3.,5.), wide=round4(p,5.,22.);
      return clamp((fine-mid)/(mid+.15),-.45,.45)*.03+clamp((mid-wide)/(wide+.15),-.45,.45)*.075; // in metres
    }
    void main(){
      float d=texel, h=height(at), w=2.*d*2048./40.; // 40 pixels of a sheet are a metre
      vec2 slope=vec2(height(at+vec2(d,0.))-height(at-vec2(d,0.)),height(at+vec2(0.,d))-height(at-vec2(0.,d)))/w;
      slope*=1.15/(1.+.55*length(slope));
      gl_FragColor=vec4(normalize(vec3(-slope,1.))*.5+.5,clamp(.5+h*10.,0.,1.));
    }` });
let stage = null;
export const flat = () => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 255, 128]), 1, 1); t.needsUpdate = true; return t; };
export class Relief {
  target = null;
  /** The relief of a photograph of `size` pixels; replaces the one before it. */
  carve(renderer, photo, size) {
    if(renderer.isWebGPURenderer) return renderer.carve(renderer,this,photo,size);
    const side = Math.max(256, size / 2);
    if (this.target?.width !== side) {
      this.target?.dispose();
      this.target = new THREE.WebGLRenderTarget(side, side, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
    }
    if (!stage) { const m = carver(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; stage = { m, scene: new THREE.Scene().add(q), cam: new THREE.Camera() }; }
    const u = stage.m.uniforms, was = renderer.getRenderTarget();
    u.photo.value = photo; u.sharp.value = Math.log2(size / 2048); u.texel.value = 1 / side;
    renderer.setRenderTarget(this.target); renderer.render(stage.scene, stage.cam); renderer.setRenderTarget(was);
    u.photo.value = null;
    return this.target.texture;
  }
  dispose() { this.target?.dispose(); this.target = null; }
}
