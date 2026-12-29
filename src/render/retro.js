/* The 1990s look, as in early DOS flight and adventure games: plain shapes in flat facets and 256 colors, dithered.
   It is chosen before the city is built, because shaders and textures are made differently for it. */
import * as THREE from 'three';
import { STORE } from '#city/facts';
import { coarsen } from './retroShapes.js';

export function pickRetro(asked, stored) { return asked === null ? stored === true : asked !== '0'; }
const kept = () => { try { return JSON.parse(localStorage.getItem(STORE + 'retro')); } catch { return null; } };
export const RETRO = pickRetro(new URLSearchParams(globalThis.location?.search).get('retro'), kept());

/** Only the dither is coarse: how many dots of the screen one of its cells takes, so that it can be seen on any screen. */
export const grainSize = ratio => Math.max(2, Math.round(1.5 * ratio));

/** Before any shader is compiled: light each triangle by its own face, never smoothly across its corners. */
export function facets() {
  THREE.ShaderChunk.normal_fragment_begin = THREE.ShaderChunk.normal_fragment_begin.replace('#ifdef FLAT_SHADED', '#if 1')
    // A triangle seen edge on has no face to speak of. Without the nudge it gives no number at all, and the
    // reflections would smear that over every surface in the street.
    .replace('normalize( cross( fdx, fdy ) )', 'normalize( cross( fdx, fdy ) + vec3( 0.0, 0.0, 1e-12 ) )');
}

/** A photographed surface boiled down to its one color. */
export function patches(image, size = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, size, size);
  return c;
}

/* 256 colors, as the screens of the day had them: sixteen grays and fifteen colors, each in sixteen shades from
   near black to near white. */
const HUES = ['a82a35', 'b4532c', 'c9822f', 'a8865a', '8a6a48', 'd8b92c', '7d8a2c', '4f8a34', '2f6b4f', '2f8a8a', '5a8fc4', '2c5a9a', '3a3f7a', '7a4a86', 'd08a78'];
export function palette() {
  const out = [];
  for (let i = 0; i < 16; i++) out.push([i * 17, i * 17, i * 17]);
  for (const hex of HUES) {
    const base = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
    for (let i = 0; i < 16; i++) {
      const t = (i + 1) / 17 * 2; // under one: toward black; over one: toward white
      out.push(base.map(v => Math.round(t < 1 ? v * (.15 + .85 * t) : v + (255 - v) * (t - 1) * .92)));
    }
  }
  return out;
}

/** For every color, to 32 steps a channel, the nearest of the palette. The squares of blue lie side by side. */
export function nearest(colors, n = 32) {
  const data = new Uint8Array(n * n * n * 4);
  for (let b = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++) {
    const R = r * 255 / (n - 1), G = g * 255 / (n - 1), B = b * 255 / (n - 1);
    let best = colors[0], near = Infinity;
    for (const c of colors) { const d = 3 * (c[0] - R) ** 2 + 4 * (c[1] - G) ** 2 + 2 * (c[2] - B) ** 2; if (d < near) { near = d; best = c; } }
    data.set([...best, 255], ((g * n + b) * n + r) * 4);
  }
  return data;
}

/* The scene, then every dot of it in one of the 256 colors, dithered in coarse cells. */
export function retroPicture(renderer, scene, cam) {
  const whole = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapNearestFilter, magFilter: THREE.NearestFilter });
  const size = new THREE.Vector2(), N = 32;
  const table = new THREE.DataTexture(nearest(palette(), N), N * N, N);
  table.needsUpdate = true;
  const material = new THREE.ShaderMaterial({
    uniforms: { image: { value: whole.texture }, table: { value: table }, cell: { value: 2 }, night: { value: 0 } },
    depthTest: false, depthWrite: false,
    // The eye gets used to the light, as in the other look: the middle and the street count most. Three corners ask, not every dot.
    vertexShader: `uniform sampler2D image; uniform float night; varying float gain;
      void main(){ float s=0., w=0.; for(int i=0;i<4;i++) for(int j=0;j<3;j++){ vec2 q=(vec2(i,j)+.5)/vec2(4.,3.), d=q-vec2(.5,.42); float k=exp(-dot(d,d)*5.);
          s+=log2(clamp(dot(textureLod(image,q,6.).rgb,vec3(.2126,.7152,.0722)),.002,4.))*k; w+=k; }
        gain=clamp((.28-night*night*.195)/exp2(s/w), .7, 2.6+(1.-night)*night*4.)*.8;
        gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `uniform sampler2D image, table; uniform float cell; varying float gain;
      float bayer(vec2 p){ vec2 a=mod(floor(p),4.), l=mod(a,2.), h=floor(a*.5);
        return (4.*(2.*l.x+3.*l.y-4.*l.x*l.y)+(2.*h.x+3.*h.y-4.*h.x*h.y))/16.-.47; }
      void main(){
        gl_FragColor=vec4(texelFetch(image,ivec2(gl_FragCoord.xy),0).rgb*gain,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 c=gl_FragColor.rgb, dim=1.-c; c+=.8*c*dim*dim*dim;
        float l=dot(c,vec3(.299,.587,.114));
        c=clamp(mix(vec3(l),c,1.2)+bayer(gl_FragCoord.xy/cell)*.09,0.,1.);
        vec3 i=floor(c*31.+.5);
        gl_FragColor=vec4(texelFetch(table,ivec2(i.b*32.+i.r,i.g),0).rgb,1.);
      }`
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), eye = new THREE.Camera();
  quad.frustumCulled = false;
  return {
    warm() {
      renderer.setRenderTarget(whole);
      try { return renderer.compileAsync(scene, cam); }
      finally { renderer.setRenderTarget(null); }
    },
    cut() {},
    resize() {
      renderer.getDrawingBufferSize(size);
      whole.setSize(size.x, size.y);
      material.uniforms.cell.value = grainSize(renderer.getPixelRatio());
    },
    draw(me, dt, night) {
      coarsen(scene);
      material.uniforms.night.value = night;
      renderer.setRenderTarget(whole);
      renderer.render(scene, cam);
      renderer.setRenderTarget(null);
      renderer.render(quad, eye);
    }
  };
}
