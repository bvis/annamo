import { THREE, box, rod, hash, drum } from '../../../src/landmarks/kit.js';
import { night } from '../../../src/buildings/city.js';
import { wet, noiseGLSL } from '../../../src/sky/weather.js';
import { GLORIES } from './skylinePlan.js';
/* Torre Glòries (Jean Nouvel, 2005), 144 m: a bullet of concrete under metal sheets painted in 25 shades, earthy red at the foot and blue above,
   with 4,400 windows strewn over it like squares of a puzzle, and all of it behind a second skin of glass louvres. From the 26th floor up
   only steel and glass. Every square of the skin is one dot of a small picture; the shader adds louvres, joints and, at night, the lights.
   Outline, height and numbers are the published ones; which square has which shade is a guess after street photographs. */
export const COLS = 132, ROWS = 160, HIGH = 144.4, R = 20.4, STRAIGHT = .47;
/** Radius at the height t, from 0 at the foot to 1 at the tip. */
export const radius = t => t < STRAIGHT ? R - .7 * (1 - t / STRAIGHT) ** 2 : R * Math.sqrt(Math.max(0, 1 - ((t - STRAIGHT) / (1 - STRAIGHT)) ** 2.15));
const REDS = ['#a63a34', '#b9544a', '#c97a6c', '#8c3a3a', '#d09a8c', '#a0585c'], MID = ['#8a6d80', '#9c8c9c', '#6e7596', '#b59aa0'], BLUES = ['#2f5590', '#4470a4', '#6a90b4', '#8fabc0', '#3b6a94', '#5c7f9c', '#27477c', '#7d9fae'], PALE = ['#9fb8bc', '#b4c8c6', '#8dabb2', '#c3d2cd', '#7f9fab'];
const wrap = i => (i + COLS) % COLS;
/** Which squares are windows: small clusters of one to six, fewer on the side of the midday sun. */
export function openings(seed = 3) {
  const w = new Uint8Array(COLS * ROWS), turns = [[1, 0], [0, 1], [-1, 0], [0, 1]];
  for (let k = 0; k < 2300; k++) {
    let i = Math.floor(hash(k, 1, seed) * COLS), j = 7 + Math.floor(hash(k, 2, seed) * 112); const south = Math.cos(i / COLS * Math.PI * 2); // the seam of the lathe looks south
    if (hash(k, 3, seed) < .15 + .5 * Math.max(0, south)) continue;
    for (let n = 1 + Math.floor(hash(k, 4, seed) * 5); n--;) { w[j * COLS + i] = 1; const [a, b] = turns[Math.floor(hash(k, n, seed + 1) * 4)]; i = wrap(i + a); j = Math.min(ROWS - 1, j + b); }
  }
  return w;
}
function skin() {
  const d = new Uint8Array(COLS * ROWS * 4), hole = openings(), c = new THREE.Color(), of = (l, a, b, s) => l[Math.floor(hash(a, b, s) * l.length)];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const y = j / ROWS, patch = hash(Math.floor(i / 7), Math.floor(j / 6), 11) * .5 + hash(Math.floor((i + 3) / 3), Math.floor(j / 3), 12) * .3 + hash(i, j, 13) * .2; // colours come in drifts
    const red = y + (patch - .5) * .42, l = red < .15 ? REDS : red < .23 ? MID : red < .6 || y < .4 ? BLUES : hash(i, j, 14) < (y - .4) * 1.6 ? PALE : BLUES;
    c.set(of(l, i, j, 15)); const o = (j * COLS + i) * 4, v = .9 + hash(i, j, 16) * .16;
    c.convertLinearToSRGB(); d[o] = Math.min(255, c.r * 255 * v); d[o + 1] = Math.min(255, c.g * 255 * v); d[o + 2] = Math.min(255, c.b * 255 * v); d[o + 3] = hole[j * COLS + i] ? 0 : 255;
  }
  const t = new THREE.DataTexture(d, COLS, ROWS); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
function glass() {
  const m = new THREE.MeshStandardMaterial({ map: skin(), roughness: .3, metalness: .12 });
  m.onBeforeCompile = q => {
    q.uniforms.uNight = night; q.uniforms.uTime = wet.uTime;
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uNight,uTime; ${noiseGLSL}
      float pane,gem; vec2 cell; float near;`)
      .replace('#include <map_fragment>', `
        vec2 g=vMapUv*vec2(${COLS}.,${ROWS}.), f=fract(g), w=fwidth(g); cell=floor(g); float px=max(w.x,w.y);
        near=1.-smoothstep(.25,.7,px); gem=h2(cell+.5);
        vec4 s=texture2D(map,vMapUv); vec3 c=s.rgb; pane=(1.-s.a);
        float dome=smoothstep(.755,.775,vMapUv.y), foot=1.-step(5.,g.y);
        c=mix(c,vec3(.018,.026,.034),pane*.74);
        // the dome: ribs of steel behind clear glass
        vec2 r=abs(fract(g/vec2(3.,3.))-.5); float rib=mix(.22,max(smoothstep(.43-w.x,.45,r.x),smoothstep(.42-w.y,.44,r.y)),1.-smoothstep(.5,1.6,px));
        c=mix(c,mix(vec3(.13,.20,.225),vec3(.52,.60,.60),rib),dome*.82);
        // open below, behind tall panes
        c=mix(c,mix(vec3(.02,.028,.034),c,step(.80,h2(cell*.37))),foot);
        // four louvres to a square, each square a little more or less clouded
        float veil=.20+.34*gem*gem; c=mix(c,vec3(.50,.60,.64),veil*(1.-.6*pane));
        float l=fract(g.y*4.), blade=smoothstep(.0,.22,l)*(1.-smoothstep(.86,1.,l)), fine=1.-smoothstep(.12,.45,w.y*4.);
        c*=mix(1.,.62+.48*blade,fine);
        vec2 e=min(f,1.-f); float joint=1.-smoothstep(.02,.055+px*.5,min(e.x,e.y)); c*=1.-.5*joint*near;
        diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.42,.10+.22*gem,near);')
      .replace('#include <normal_fragment_maps>', `// louvres hang at many slants, so the squares catch the sky one by one
        normal=normalize(normal+(viewMatrix*vec4(0.,(gem-.45)*.42,0.,0.)).xyz*mix(.25,1.,near));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(uNight>0.){
          float y=vMapUv.y, drift=n2(vec2(cell.x*.09+uTime*.035,cell.y*.05-uTime*.05)), red=1.-smoothstep(.10,.42,y+(drift-.5)*.34);
          vec3 led=mix(mix(vec3(.02,.10,.95),vec3(.05,.32,.85),drift),vec3(.95,.035,.05),red); led=mix(led,vec3(.42,.05,.62),(1.-abs(red*2.-1.))*.7);
          float on=.45+.55*mix(.62,step(.3,h2(cell+floor(uTime*.11+gem*9.))),near), rows=mix(1.,.35+.9*smoothstep(.15,.5,f.y)*(1.-smoothstep(.55,.95,f.y)),near);
          totalEmissiveRadiance+=led*on*rows*uNight*(.62-.34*smoothstep(.74,.82,y))*(1.-.45*pane);
          totalEmissiveRadiance+=vec3(1.,.74,.42)*uNight*pane*step(.72,h2(cell*.71+3.))*.55*near;
        }`);
  };
  m.customProgramCacheKey = () => 'torre glories'; return m;
}
/** The tower itself, in metres from its middle. */
export function tower() {
  const P = [], N = 84; for (let i = 0; i <= N; i++) { const t = 1 - (1 - i / N) ** 1.25; P.push(new THREE.Vector2(Math.max(.001, radius(t)), t * HIGH)); }
  const run = [0]; for (let i = 1; i <= N; i++) run.push(run[i - 1] + P[i].distanceTo(P[i - 1])); // squares stay square where the wall leans in
  const g = new THREE.LatheGeometry(P, 88), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, run[i % (N + 1)] / run[N]);
  const o = new THREE.Mesh(g, glass()); o.castShadow = o.receiveShadow = true; return o;
}
/** What it stands in: a ring of dark water behind a low wall, a bridge, and the glass pavilion where visitors go in. */
export function foot(w) {
  const [x, z] = GLORIES, at = (a, r) => [x + Math.sin(a) * r, z + Math.cos(a) * r], N = 72, IN = 20.2, OUT = 25.4, door = Math.atan2(2422 - x, -2401 - z), off = a => Math.abs(Math.atan2(Math.sin(a - door), Math.cos(a - door)));
  const quad = (a, b, r0, r1, y0, y1, c) => { const p = at(a, r0), q = at(b, r0), s = at(b, r1), t = at(a, r1), m = (a + b) / 2, n = r1 > r0 ? [0, 1, 0] : [Math.sin(m), 0, Math.cos(m)]; w.add(face([[p[0], y0, p[1]], [t[0], y1, t[1]], [s[0], y1, s[1]], [q[0], y0, q[1]]], n, c)); };
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, bridge = off((a + b) / 2) < .13;
    quad(a, b, IN - 2, OUT, .22, .22, bridge ? '#b9b7b0' : '#16262c'); if (bridge) continue;
    w.add(box(OUT * (b - a) + .05, .75, .4, 0, .3, 0, '#8f908c').rotateY((a + b) / 2).translate(...((p => [p[0], 0, p[1]])(at((a + b) / 2, OUT))))); }
  const F = { x: 2424.6, z: -2400.9, yaw: Math.atan2(4.1, 12.6) + Math.PI / 2 }; // the pavilion, by its outline on the map
  const L = 13.2, D = 9.2, P = [box(L + 1.6, .35, D + 1.6, 0, 4.4, 0, '#eceeec'), box(L, 4.1, D, 0, 2.05, 0, '#3b5364')];
  for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) P.push(box(.1, 4.2, .16, -L / 2 + i * L / 8, 2.1, s * D / 2, '#c9cecd')); for (let i = 1; i < 6; i++) for (const s of [-1, 1]) P.push(box(.16, 4.2, .1, s * L / 2, 2.1, -D / 2 + i * D / 6, '#c9cecd'));
  w.put(F, P); w.add(drum(1.1, 1.1, .06, x, HIGH - .25, z, '#8d989b', 12), rod([x, HIGH - .4, z], [x, HIGH + 1.6, z], .06, '#c9cecd'));
}
function face(pts, n, c) { const g = new THREE.BufferGeometry(), P = [], q = [new THREE.Vector3(...pts[0]), new THREE.Vector3(...pts[1]), new THREE.Vector3(...pts[2])], up = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).dot(new THREE.Vector3(...n)) > 0, o = up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const i of o) P.push(...pts[i]); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.flatMap(() => n), 3)); const k = new THREE.Color(c); g.setAttribute('color', new THREE.Float32BufferAttribute(o.flatMap(() => [k.r, k.g, k.b]), 3)); return g; }
