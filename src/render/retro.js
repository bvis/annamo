/* The 1990s look, as in early DOS flight and adventure games: few big dots, a small palette, every surface in flat facets.
   It is chosen before the city is built, because shaders and textures are made differently for it. */
import * as THREE from 'three';
import { STORE } from '#city/facts';

export function pickRetro(asked, stored) { return asked === null ? stored === true : asked !== '0'; }
const kept = () => { try { return JSON.parse(localStorage.getItem(STORE + 'retro')); } catch { return null; } };
export const RETRO = pickRetro(new URLSearchParams(globalThis.location?.search).get('retro'), kept());

const LINES = 240;
/** How many dots of the screen go into one of the picture's, along the shorter side. */
export const blockSize = (w, h) => Math.max(1, Math.round(Math.min(w, h) / LINES));

/** Before any shader is compiled: light each triangle by its own face, never smoothly across its corners. */
export function facets() {
  THREE.ShaderChunk.normal_fragment_begin = THREE.ShaderChunk.normal_fragment_begin.replace('#ifdef FLAT_SHADED', '#if 1')
    // A triangle seen edge on has no face to speak of. Without the nudge it gives no number at all, and the
    // reflections would smear that over every surface in the street.
    .replace('normalize( cross( fdx, fdy ) )', 'normalize( cross( fdx, fdy ) + vec3( 0.0, 0.0, 1e-12 ) )');
}

/** A photographed surface boiled down to a few broad patches of color. */
export function patches(image, size = 8) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, size, size);
  return c;
}

/* The canvas itself is small and the page stretches it, each dot a square. Grain within a surface is evened out,
   so that walls and streets read as plain polygons, and the colors are cut to a palette with an ordered dither. */
export function retroPicture(renderer, scene, cam) {
  const small = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapNearestFilter, magFilter: THREE.NearestFilter });
  renderer.domElement.style.imageRendering = 'pixelated';
  const size = new THREE.Vector2();
  const material = new THREE.ShaderMaterial({
    uniforms: { image: { value: small.texture }, texel: { value: new THREE.Vector2() }, night: { value: 0 } },
    depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D image; uniform vec2 texel; uniform float night;
      float bayer(vec2 p){ vec2 a=mod(floor(p),4.), l=mod(a,2.), h=floor(a*.5);
        return (4.*(2.*l.x+3.*l.y-4.*l.x*l.y)+(2.*h.x+3.*h.y-4.*h.x*h.y))/16.-.47; }
      float gain;
      vec3 seen(vec2 p){ vec3 c=textureLod(image,(p+.5)*texel,0.).rgb*gain; return c/(1.+c); }
      // The eye gets used to the light, as in the other look: the middle and the street count most.
      float eye(){ float s=0., w=0.; for(int i=0;i<4;i++) for(int j=0;j<3;j++){ vec2 q=(vec2(i,j)+.5)/vec2(4.,3.), d=q-vec2(.5,.42); float k=exp(-dot(d,d)*5.);
          s+=log2(clamp(dot(textureLod(image,q,5.).rgb,vec3(.2126,.7152,.0722)),.002,4.))*k; w+=k; }
        return clamp((.28-night*night*.195)/exp2(s/w), .7, 2.6+(1.-night)*night*4.)*.8; }
      void main(){
        vec2 p=floor(gl_FragCoord.xy);
        gain=eye();
        vec3 c=seen(p), sum=c; float n=1.;
        for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){
          if(i==0 && j==0) continue;
          vec3 d=seen(p+vec2(i,j)); float w=1.-smoothstep(.04,.11,length(d-c));
          sum+=d*w; n+=w;
        }
        vec3 flat_=sum/n;
        gl_FragColor=vec4(flat_/max(vec3(.001),1.-flat_),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // Shade would fall into one or two colors of the palette: open it up, leave the lights as they are.
        vec3 dim=1.-gl_FragColor.rgb; gl_FragColor.rgb+=.8*gl_FragColor.rgb*dim*dim*dim;
        float l=dot(gl_FragColor.rgb,vec3(.299,.587,.114));
        gl_FragColor.rgb=clamp(mix(vec3(l),gl_FragColor.rgb,1.18),0.,1.);
        float steps=10.;
        gl_FragColor.rgb=floor(gl_FragColor.rgb*steps+.5+bayer(p)*.22)/steps;
      }`
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), eye = new THREE.Camera();
  quad.frustumCulled = false;
  return {
    /** For the whole scene, or for one thing. */
    warm(what = scene) {
      renderer.setRenderTarget(small);
      try { return renderer.compileAsync(what, cam, scene); }
      finally { renderer.setRenderTarget(null); }
    },
    cut() {},
    resize() {
      renderer.getDrawingBufferSize(size);
      small.setSize(size.x, size.y);
      material.uniforms.texel.value.set(1 / size.x, 1 / size.y);
    },
    draw(me, dt, night) {
      material.uniforms.night.value = night;
      renderer.setRenderTarget(small);
      renderer.render(scene, cam);
      renderer.setRenderTarget(null);
      renderer.render(quad, eye);
    }
  };
}
