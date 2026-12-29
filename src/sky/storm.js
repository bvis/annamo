import * as THREE from 'three';
import { SPIRES as TALL } from '#city/facts';
import { H } from '../shared/land.js';

/** Where lightning likes to strike: x, z and the height of the top. */
export const SPIRES = TALL.map(({ x, z, h, top }) => [x, z, () => top ?? H(x, z) + h]);
export const SOUND = 343, NEAR = 380, FAR = 2700;

/** Where the next bolt comes down: mostly ahead of the eye, sometimes on a landmark. `r` gives numbers from 0 to 1. */
export function aim(eye, look, r = Math.random) {
  if (r() < .3) {
    const near = SPIRES.map(([x, z, top]) => ({ x, z, y: top, dist: Math.hypot(x - eye.x, z - eye.z) })).filter(p => p.dist > NEAR && p.dist < 5200);
    if (near.length) { const p = near[Math.floor(r() * near.length * .999)]; return { ...p, y: p.y() }; }
  }
  const way = Math.atan2(look.x, look.z) + (r() < .75 ? (r() - .5) * 1.5 : r() * 6.283), dist = NEAR + (FAR - NEAR) * r() ** 1.5, x = eye.x + Math.sin(way) * dist, z = eye.z + Math.cos(way) * dist;
  return { x, z, y: H(x, z), dist };
}

/** A bolt from the clouds to its foot, as pieces [x0,y0,z0, x1,y1,z1, width, light]: one crooked channel and a few branches that die out. */
export function bolt(foot, r = Math.random, height = 950) {
  const out = [], later = [];   // the channel first, so that it is whole however many branches there are
  const crooked = (a, b, wide, light, depth) => {
    let line = [a, b], off = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * .17;
    for (let k = 0; k < (depth ? 4 : 6); k++, off *= .54) line = line.flatMap((p, i) => i ? [[0, 1, 2].map(n => (line[i - 1][n] + p[n]) / 2 + (r() - .5) * off * (n === 1 ? .5 : 1)), p] : [p]);
    line.forEach((p, i) => {
      if (!i) return;
      const u = i / (line.length - 1), fade = depth ? 1 - u : 1; out.push([...line[i - 1], ...p, wide * (.35 + .65 * fade), light * fade]);
      if (depth < 2 && u > .12 && u < .8 && r() < (depth ? .1 : .13)) { const l = height * (.12 + .22 * r()) * (depth ? .45 : 1), t = r() * 6.283; later.push([p, [p[0] + Math.cos(t) * l * .8, p[1] - l * (.5 + .4 * r()), p[2] + Math.sin(t) * l * .8], wide * .5, light * .5, depth + 1]); }
    });
  };
  const lean = height * .35;
  crooked([foot.x + (r() - .5) * lean, foot.y + height, foot.z + (r() - .5) * lean], [foot.x, foot.y, foot.z], 1, 1, 0);
  while (later.length) crooked(...later.shift());
  return out;
}

export const MOST = 420;
/** The bolt as one draw: ribbons that face the eye, never thinner than the picture can show. */
export function makeStorm(scene) {
  const g = new THREE.BufferGeometry(), at = {}, ix = [];
  for (const [k, n] of [['position', 3], ['to', 3], ['how', 4]]) { at[k] = new THREE.BufferAttribute(new Float32Array(MOST * 4 * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); }
  for (let i = 0; i < MOST; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  g.setIndex(ix);
  const U = { uLight: { value: 0 }, uPx: { value: .001 }, uTop: { value: 1000 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // the picture's alpha belongs to the wet ground
    vertexShader: `attribute vec3 to; attribute vec4 how; uniform float uPx,uTop; varying vec3 vB; void main(){ vec3 p=how.x>.5?to:position, dir=normalize(to-position), e=p-cameraPosition; float d=length(e), w=max(how.z*1.1,uPx*d*1.1)*7.;
      p+=normalize(cross(dir,e)+1e-5)*how.y*w; vB=vec3(how.y,how.w*exp(-d*.00022)*(1.-smoothstep(uTop-420.,uTop,p.y)),1.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uLight; varying vec3 vB; void main(){ float x=abs(vB.x), core=1.-smoothstep(.07,.17,x), halo=pow(1.-x,3.); gl_FragColor=vec4((vec3(1.,.97,1.)*core*9.+vec3(.42,.5,1.)*halo*.9)*vB.y*uLight,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 19; o.visible = false; scene.add(o);
  return { mesh: o, strike(foot, r) {
    const all = bolt(foot, r).slice(0, MOST); U.uTop.value = foot.y + 950;
    all.forEach(([a, b, c, d, e, f, w, l], i) => { for (let k = 0; k < 4; k++) { const n = i * 4 + k; at.position.setXYZ(n, a, b, c); at.to.setXYZ(n, d, e, f); at.how.setXYZW(n, k >> 1, k & 1 ? 1 : -1, w, l); } });
    for (const k in at) at[k].needsUpdate = true; g.setDrawRange(0, all.length * 6);
  }, step(light, cam, height) { U.uLight.value = light; o.visible = light > .02; U.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, height); } };
}
