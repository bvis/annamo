/* Ragno, who swings through Rome on lines: red turtleneck with a home-made spider, black mask and gloves, moustache, long hair and a
   good appetite. One of the people in the street, in the man's own knitwear dyed red; hair, moustache and collar are added to him. Metres in
   the pose he was modelled in: feet at 0, face towards -z. By eye. */
import * as THREE from 'three';

export const BODY = 'Male_Adult_02';
const SPINE = 3, NECK = 4, HEAD = 5, HANDS = [9, 17], WRIST = [.5876, 1.0456, -.0809], FOREARM = new THREE.Vector3(.1715, -.1843, -.1001).normalize();
const RED = [1.08, .02, .022], BLACK = [.035, .04, .05], CLOTH = [.3, .33, .32], HAIR = [.092, .044, .021], WHISKERS = [.018, .011, .008];
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The belly: how far a point of the trunk moves out, by its height and by how much it faces forwards. */
function stout(x, y, z) {
  const high = y > 1.04 ? 1 - smooth(1.04, 1.36, y) : smooth(.78, 1.03, y), front = smooth(.09, -.13, z);
  return [x * (1 + high * .24), y - high * front * .012, z - high * front * .125 * (1 - (x / .24) ** 2)];
}
/** What a sheet of points, `rows` by `cols`, adds to the body. at: (u, v) from 0 to 1 gives place, color and [bone, share, other bone]. */
function sheet(out, rows, cols, at) {
  const first = out.p.length / 3;
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const [p, c, [a, w, b]] = at(j / cols, i / rows); out.p.push(...p); out.c.push(...c); out.b.push(a, b, 0, 0); out.w.push(w, 1 - w, 0, 0);
    if (i < rows && j < cols) { const k = first + i * (cols + 1) + j; out.i.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1); }
  }
}
/** Long waves from the crown to the shoulders, open at the face. */
function hair(out) {
  sheet(out, 18, 72, (u, v) => {
    const side = u * 2 - 1, long = .385 + .02 * Math.sin(side * 19) + .012 * Math.sin(side * 41 + 1), y = 1.832 - v * v * .35 * long - v * .65 * long, down = 1.832 - y;
    // Round the whole head on top, and from temple to temple below the forehead.
    const open = smooth(.035, .1, down) * .92 - smooth(.2, .34, down) * .16, a = side * (Math.PI - open);
    const round = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, down / .125)) ** 2)), low = smooth(.15, .3, down), wave = smooth(.03, .2, down) * (.013 * Math.sin(a * 5 + y * 31 + 2) + .009 * Math.sin(a * 13 - y * 44) + .004 * Math.sin(a * 29 + y * 60)) + .0035 * Math.sin(a * 43 + y * 9) * round;
    const w = (.113 + low * .024) * round + wave, d = (.147 + low * .002) * round + wave, light = .72 + .4 * Math.sin(a * 43 + y * 9) ** 2 + .35 * Math.sin(a * 17 - y * 23) ** 2;
    return [[Math.sin(a) * w, y, Math.cos(a) * d - .016 * (1 - low)], HAIR.map(c => c * light), [HEAD, 1 - .45 * smooth(.24, .4, down), SPINE]];
  });
}
/** Thick under the nose, thin and turned down at the corners of the mouth. */
function moustache(out) {
  const line = new THREE.CatmullRomCurve3([[-.047, 1.612, -.098], [-.037, 1.624, -.117], [-.018, 1.6335, -.133], [0, 1.6335, -.137], [.018, 1.6335, -.133], [.037, 1.624, -.117], [.047, 1.612, -.098]].map(p => new THREE.Vector3(...p)));
  sheet(out, 24, 8, (u, v) => {
    const p = line.getPoint(v), a = u * 2 * Math.PI, r = .002 + .0105 * Math.sqrt(Math.sin(v * Math.PI)) * (1 - .22 * Math.exp(-(((v - .5) * 16) ** 2))), light = .8 + .5 * Math.sin(v * 90 + a * 2) ** 2;
    return [[p.x, p.y + Math.sin(a) * r, p.z - Math.cos(a) * r * .8], WHISKERS.map(c => c * light), [HEAD, 1, HEAD]];
  });
}
/** The rolled collar of the turtleneck: up from the shoulders and over. */
function collar(out) {
  const cut = [[.112, 1.425], [.094, 1.462], [.084, 1.49], [.0805, 1.545], [.084, 1.553], [.089, 1.548], [.0925, 1.52], [.0915, 1.494], [.085, 1.49]];
  sheet(out, cut.length - 1, 96, (u, v) => {
    const a = u * 2 * Math.PI, [r, y] = cut[Math.round(v * (cut.length - 1))], rib = 1 + .012 * Math.cos(a * 48), back = Math.cos(a);
    return [[Math.sin(a) * r * .97 * rib, y + back * .012, Math.cos(a) * r * rib + .004], RED.map(c => c * (.36 + .1 * Math.cos(a * 48))), [NECK, smooth(1.42, 1.54, y), SPINE]];
  });
}

/** Which way the surface looks, for corners that have moved: seams of the pattern share a place, so corners count by where they are. */
function shade(geo, from, whole) {
  const p = geo.attributes.position, n = geo.attributes.normal, I = geo.index.array, sums = new Map(), key = i => `${p.getX(i).toFixed(4)} ${p.getY(i).toFixed(4)} ${p.getZ(i).toFixed(4)}`;
  const [A, B, C] = [0, 0, 0].map(() => new THREE.Vector3());
  for (let t = 0; t < I.length; t += 3) { const l = [I[t], I[t + 1], I[t + 2]]; A.fromBufferAttribute(p, l[0]); B.fromBufferAttribute(p, l[1]).sub(A); C.fromBufferAttribute(p, l[2]).sub(A); B.cross(C); for (const i of l) { const k = key(i), s = sums.get(k); s ? s.add(B) : sums.set(k, B.clone()); } }
  for (let i = 0; i < p.count; i++) if (i >= whole || from[i]) { const s = sums.get(key(i)); if (!s) continue; A.copy(s).normalize(); n.setXYZ(i, A.x, A.y, A.z); }
}

/** Which corners belong to the trousers and shoes: pieces of the pattern that reach down the legs. */
function trousers(g) {
  const y = g.attributes.position, I = g.index.array, up = Array.from({ length: y.count }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, low = new Set();
  for (let t = 0; t < I.length; t += 3) { up[top(I[t + 1])] = top(I[t]); up[top(I[t + 2])] = top(I[t]); }
  for (let i = 0; i < y.count; i++) if (y.getY(i) < .76) low.add(top(i));
  return i => low.has(top(i));
}
/** The body, dressed. person: one of CROWD.list. */
export function geometry(person) {
  const g = person.lods[0], N = g.attributes.position.count, out = { p: [], c: [], b: [], w: [], i: [] };
  hair(out); moustache(out); collar(out);
  const M = out.p.length / 3, all = N + M, P = new Float32Array(all * 3), rest = new Float32Array(all * 3), normal = new Float32Array(all * 3), C = new Float32Array(all * 3), uv = new Float32Array(all * 2), part = new Float32Array(all), bone = new Uint8Array(all * 4), share = new Float32Array(all * 4), moved = [], legs = trousers(g), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.fromBufferAttribute(g.attributes.position, i); const { x, y, z } = v; v.toArray(rest, i * 3); v.fromBufferAttribute(g.attributes.normal, i).toArray(normal, i * 3); uv[i * 2] = g.attributes.uv.getX(i); uv[i * 2 + 1] = g.attributes.uv.getY(i);
    let trunk = 0, head = 0, hand = 0; for (let k = 0; k < 4; k++) { const b = g.attributes.skinIndex.getComponent(i, k), w = g.attributes.skinWeight.getComponent(i, k); bone[i * 4 + k] = b; share[i * 4 + k] = w; if (b <= SPINE || b === 10 || b === 18) trunk += w; if (b === HEAD || b === NECK) head += w; if (HANDS.includes(b)) hand += w; }
    const to = stout(x, y, z), wide = trunk * (Math.abs(x) < .26 ? 1 : 0); moved.push(wide > 0 && y > .74 && y < 1.36); [x, y, z].forEach((q, k) => { P[i * 3 + k] = q + (to[k] - q) * wide; });
    const past = (Math.abs(x) - WRIST[0]) * FOREARM.x + (y - WRIST[1]) * FOREARM.y + (z - WRIST[2]) * FOREARM.z, arm = Math.abs(x) > .3;
    (arm ? (hand > .5 || past > -.03 ? BLACK : RED) : head > .5 && y > 1.52 ? [1, 1, 1] : legs(i) ? CLOTH.map(c => c * (y < .14 ? .4 : 1)) : RED).forEach((c, k) => { C[i * 3 + k] = c; });
  }
  P.set(out.p, N * 3); rest.set(out.p, N * 3); C.set(out.c, N * 3); part.fill(1, N); bone.set(out.b, N * 4); share.set(out.w, N * 4);
  const geo = new THREE.BufferGeometry(), put = (name, a, n) => geo.setAttribute(name, new THREE.BufferAttribute(a, n)); put('position', P, 3); put('normal', normal, 3); put('uv', uv, 2); put('color', C, 3); put('skinIndex', bone, 4); put('skinWeight', share, 4); put('aRest', rest, 3); put('aPart', part, 1);
  geo.setIndex([...g.index.array, ...out.i.map(i => i + N)]); shade(geo, moved, N); return geo;
}

/** The spider on the chest: strokes from its body, one side of it. x out, y up from its middle. */
const LEGS = [[.02, .03, .115, .135, .15, .137], [.04, .012, .14, .06, .165, .052], [.035, -.025, .1, -.09, .107, -.135], [.012, -.04, .016, -.115, .012, -.15]];
export function material(map) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .78 });
  m.onBeforeCompile = q => {
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRest; attribute float aPart; varying vec3 vRest; varying float vPart;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=aRest; vPart=aPart;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRest; varying float vPart;
      float stroke(vec2 p,vec2 a,vec2 b){ p-=a; b-=a; return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.)); }`)
      .replace('#include <map_fragment>', `
      if(vPart<.5) {
        #include <map_fragment>
        // The man's own hair takes the color of what was added.
        float dark=dot(diffuseColor.rgb,vec3(.33)); if(vRest.y>1.56 && dark<.045 && (vRest.z>-.075 || vRest.y>1.735)) diffuseColor.rgb=vec3(${HAIR})*(.8+dark*12.);
        // What the neckline of his own sweater leaves open is knitted too.
        if(vRest.y<1.53 && abs(vRest.x)<.16 && vRest.z<.03) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.42,.33),smoothstep(1.3,1.35,vRest.y-abs(vRest.x)*.9));
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if(vPart<.5 && vRest.z<-.02) {
        vec2 at=vec2(abs(vRest.x),vRest.y); float fine=max(fwidth(vRest.y),1e-5)*.7;
        if(at.y>1.6) { // the mask: a band from temple to temple, cut out for the nose and the eyes
          float band=abs(at.y-1.7)-.034+.012*smoothstep(.03,.0,at.x), eye=length((at-vec2(.034,1.692))/vec2(.0185,.0095))-1.;
          float on=(1.-smoothstep(-fine,fine,band))*smoothstep(-.1,.1,eye);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),on);
        } else if(at.x<.2 && at.y<1.42) {
          vec2 p=at-vec2(0.,1.165); float d=min(length(p)-.05,length(p-vec2(0.,.088))-.019);
          ${LEGS.map(([a, b, c, d, e, f]) => `d=min(d,min(stroke(p,vec2(${a},${b}),vec2(${c},${d})),stroke(p,vec2(${c},${d}),vec2(${e},${f})))-.0035);`).join('\n          ')}
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.012,.012),1.-smoothstep(-fine,fine,d));
        }
      }`);
  };
  m.customProgramCacheKey = () => 'ragno'; return m;
}
export const SWINGER = { body: BODY, geometry, material };
