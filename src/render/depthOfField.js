/* What a lens and a film do to a photograph: what is nearer or further than the focus goes soft, as a wider opening makes
   it, and the colors are graded. Works on the picture before film tones are applied, so that lamps draw out into discs. */
import * as THREE from 'three';
import { sensor } from '../shared/lens.js';

export const FILTERS = {
  none: { label: 'None', sat: 1, contrast: 1, tint: [1, 1, 1] },
  vivid: { label: 'Vivid', sat: 1.3, contrast: 1.08, tint: [1, 1, 1] },
  warm: { label: 'Warm', sat: 1.05, contrast: 1, tint: [1.1, 1, .86] },
  cool: { label: 'Cool', sat: .95, contrast: 1, tint: [.9, 1, 1.14] },
  faded: { label: 'Faded', sat: .7, contrast: .84, tint: [1.04, 1, .96] },
  mono: { label: 'Black and white', sat: 0, contrast: 1.12, tint: [1, 1, 1] },
  sepia: { label: 'Sepia', sat: 0, contrast: 1, tint: [1.16, .97, .72] }
};
export const BLUR = .04; // the widest a point is drawn, as a radius, in heights of the picture

/** How wide a point at `z` metres is drawn with a lens of `focal` mm at f/`stop` focused at `focus` metres: the radius, in
    heights of the picture. */
export function blurRadius(z, focus, focal, stop, aspect = 16 / 9) {
  const f = Math.max(focus * 1000, focal * 2);
  return Math.min(BLUR, focal * focal / (stop * (f - focal)) / sensor(aspect) / 2 * Math.abs(1 - f / 1000 / z));
}

const VS = 'out vec2 vUV; void main(){ vUV=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(vUV*2.-1.,0.,1.); }';
const HEAD = 'precision highp float; precision highp sampler2D; in vec2 vUV; layout(location=0) out highp vec4 o;\n';
const DEPTH = `uniform sampler2D tD; uniform vec2 uClip;
  float far(vec2 p){ float d=textureLod(tD,p,0.).r; return uClip.x*uClip.y/(uClip.y-d*(uClip.y-uClip.x)); }\n`;
// uK: the radius far behind the focus, in dots. uMax: the widest, in dots. uMode: 1 a lens, 2 a sharp band across the picture.
const COC = DEPTH + `uniform float uFocus,uK,uMax,uMode,uBand;
  float coc(vec2 p,float z){ return uMode>1.5 ? uMax*smoothstep(.07,.4,abs(p.y-uBand)) : min(uMax,uK*abs(1.-uFocus/z)); }\n`;

/** `look` is what the player chose: { mode: 'off' | 'lens' | 'miniature', stop, focus, filter }. */
export function makeDepthOfField(renderer, look) {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const quad = new THREE.Mesh(tri), stage = new THREE.Scene(), eye = new THREE.Camera();
  quad.frustumCulled = false;
  stage.add(quad);
  const pass = (fs, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: HEAD + fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const run = (material, to) => { quad.material = material; renderer.setRenderTarget(to); renderer.render(stage, eye); };
  const rt = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false });
  const U = v => ({ value: v });
  const lens = () => ({ tD: U(null), uClip: U(new THREE.Vector2()), uFocus: U(10), uK: U(0), uMax: U(0), uMode: U(0), uBand: U(.5) });

  const shrink = pass(`uniform sampler2D tC; uniform vec2 uPx; void main(){ vec3 c=vec3(0.);
      for(int i=0;i<4;i++) c+=min(textureLod(tC,vUV+(vec2(i&1,i>>1)-.5)*uPx,0.).rgb,vec3(30.));
      o=vec4(c*.25,1.); }`, { tC: U(null), uPx: U(new THREE.Vector2()) });
  // Gathers from all round: a dot takes what would be drawn over it. What lies behind cannot spread over what is sharp in front.
  const gather = pass(COC + `uniform sampler2D tS; uniform vec2 uPx; uniform float uStep;
    void main(){ float z=far(vUV), mine=coc(vUV,z), size=mine, n=1., r=uStep, a=0.; vec3 c=textureLod(tS,vUV,0.).rgb;
      for(int i=0;i<220&&r<uMax;i++){ a+=2.39996323; vec2 q=vUV+vec2(cos(a),sin(a))*uPx*r;
        vec3 s=textureLod(tS,q,0.).rgb; float d=far(q), w=coc(q,d); if(d>z) w=min(w,mine*2.);
        float m=smoothstep(r-.5,r+.5,w); c+=mix(c/n,s,m); size+=mix(size/n,w,m); n+=1.; r+=uStep/r; }
      o=vec4(c/n,size/n); }`, { ...lens(), tS: U(null), uPx: U(new THREE.Vector2()), uStep: U(1) });
  const lay = pass(COC + `uniform sampler2D tC,tB; uniform float uSat,uContrast; uniform vec3 uTint;
    void main(){ vec3 c=textureLod(tC,vUV,0.).rgb;
      if(uMode>.5){ vec4 b=textureLod(tB,vUV,0.); c=mix(c,b.rgb,smoothstep(.4,1.4,max(coc(vUV,far(vUV)),b.a))); }
      c=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,uSat),0.);
      o=vec4(.18*pow(c/.18,vec3(uContrast))*uTint,1.); }`, { ...lens(), tC: U(null), tB: U(null), uSat: U(1), uContrast: U(1), uTint: U(new THREE.Vector3()) });
  const probe = pass(DEPTH + 'uniform vec2 uAt; void main(){ o=vec4(min(far(uAt),4000.),0.,0.,1.); }', { tD: U(null), uClip: U(new THREE.Vector2()), uAt: U(new THREE.Vector2()) });

  let half, soft, out, point, w = 0, h = 0, asked = null;
  const drop = () => { for (const r of [half, soft, out]) r?.dispose(); half = soft = out = null; w = h = 0; };
  function fit(width, height) {
    if (width === w && height === h) return;
    drop();
    w = width; h = height;
    half = rt(Math.max(1, w >> 1), Math.max(1, h >> 1));
    soft = rt(half.width, half.height);
    out = rt(w, h);
  }
  function measure(depth, cam) {
    const u = probe.uniforms, seen = new Uint16Array(4);
    u.tD.value = depth; u.uClip.value.set(cam.near, cam.far); u.uAt.value.set(asked.x, asked.y);
    point ??= rt(1, 1);
    run(probe, point);
    renderer.readRenderTargetPixels(point, 0, 0, 1, 1, seen);
    asked.tell(THREE.DataUtils.fromHalfFloat(seen[0]));
    asked = null;
  }
  function set(material, depth, cam, height, mode) {
    const u = material.uniforms, max = BLUR * height, focal = cam.getFocalLength() * sensor(cam.aspect) / cam.getFilmHeight();
    const f = Math.max(look.focus * 1000, focal * 2);
    u.tD.value = depth;
    u.uClip.value.set(cam.near, cam.far);
    u.uFocus.value = f / 1000;
    u.uK.value = focal * focal / (look.stop * (f - focal)) / sensor(cam.aspect) / 2 * height;
    u.uMax.value = max;
    u.uMode.value = mode;
    return max;
  }
  return {
    /** Tells how far what is seen at (x, y), from the bottom left, both from 0 to 1, is from the camera. */
    pick(x, y, tell) { asked = { x, y, tell }; },
    /** Frees what it drew into. */
    drop,
    /** The picture `color`, with `depth`, as seen through the lens. */
    apply(color, depth, width, height, cam) {
      fit(width, height);
      if (asked) measure(depth, cam);
      const mode = look.mode === 'lens' ? 1 : look.mode === 'miniature' ? 2 : 0, grade = FILTERS[look.filter] ?? FILTERS.none;
      if (mode) {
        shrink.uniforms.tC.value = color;
        shrink.uniforms.uPx.value.set(1 / w, 1 / h);
        run(shrink, half);
        const max = set(gather, depth, cam, half.height, mode), u = gather.uniforms;
        u.tS.value = half.texture;
        u.uPx.value.set(1 / half.width, 1 / half.height);
        u.uStep.value = Math.max(.5, max * max / 400); // at most some 200 looks around
        run(gather, soft);
      }
      set(lay, depth, cam, h, mode);
      const u = lay.uniforms;
      u.tC.value = color;
      u.tB.value = soft.texture;
      u.uSat.value = grade.sat;
      u.uContrast.value = grade.contrast;
      u.uTint.value.set(...grade.tint);
      run(lay, out);
      return out;
    }
  };
}
