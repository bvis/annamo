import {gutterIndex} from './gutters.js';
import {season} from './season.js';
import { wet, noiseGLSL, wetGLSL, mirrorGLSL } from './weather.js';
import { streetEdges } from './edges.js';
import { lampField } from './lamps.js';
import { laneWear, tracksGLSL } from './wear.js';
import { drawShelter } from './roadFields.js';
import { tileBotany } from './nature.js';
import { brings, brought } from './warm.js';
import { gritGLSL, paveGLSL } from './grime.js';
import { THREE, lerp, hash, late, IMG, canvas } from './util.js';
import { oneColor } from './later.js';
import { tex, panot, photo, relief, reliefOf, grain } from './textures.js';
import { soilAt, brine } from './far.js';
import { trodden, SEA } from './beach.js';
import { basinsAt, level, panOf } from './water.js';
import { H, G, TILE, Drape, folds, drops } from './land.js';
/* Streets, pavements, kerbs, parks and paint, one tile at a time. */
const WORN = `uniform sampler2D uH; varying vec2 vW; ${tracksGLSL} ${noiseGLSL}${wetGLSL}`;
/** Paint on asphalt goes first where the stones stand out and where wheels run. */
const worn = (m, H) => { m.onBeforeCompile = q => { q.uniforms.uH = { value: H }; Object.assign(q.uniforms, wet); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvW=position.xz+modelMatrix[3].xz;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\n' + WORN).replace('#include <map_fragment>', `{ float h=texture2D(uH,mat2(${Math.cos(.3).toFixed(5)},${(-Math.sin(.3)).toFixed(5)},${Math.sin(.3).toFixed(5)},${Math.cos(.3).toFixed(5)})*vW/1.7).r, w=n2(vW*.21)*.5+n2(vW*1.3+5.)*.3+n2(vW*6.)*.2, c=texture2D(uH,vW/4.3).b; float a=smoothstep(.0,.34,(1.-h)*.55+.82-w*1.12); float rub=tracks()*(.55+.45*n2(vW*1.9)); a*=1.-rub*(.48+.52*smoothstep(.35,.68,h)); diffuseColor.a*=mix(a,.1,c*.75)*(.8+.2*n2(vW*.6)); diffuseColor.rgb*=.78+.3*n2(vW*2.3+9.)-.16*smoothstep(.45,.8,w); }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.56+.2*texture2D(uH,vW/1.7).r-.14*tracks(); if(uWet>0.){ diffuseColor.rgb*=1.-.3*uWet; roughnessFactor=mix(roughnessFactor,.2,uWet); }'); }; m.customProgramCacheKey = () => 'worn paint'; return m; };
import { F, SIDE, fill } from './pavement.js';
export { F, SIDE };
let kit = null;
/** Reuse the park texture and its world-space mapping for woods added after paving. */
export const grassMaterial = () => kit.grass;
/** Lays a picture on the ground by where the ground is; the pattern runs on from one tile to the next. */
const lay = (m, scale, turn = 0, more) => { const c = (Math.cos(turn) * scale).toFixed(9), s = (Math.sin(turn) * scale).toFixed(9); m.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n{ mat2 R=mat2(${c},${(-s).toFixed(9)},${s},${c}); vec2 w=R*(position.xz+modelMatrix[3].xz);\n#ifdef USE_MAP\nvMapUv=w;\n#endif\n#ifdef USE_NORMALMAP\nvNormalMapUv=w;\n#endif\n}`); more?.(q); }; m.userData.paving=[Number(c),Number(s)]; const key = `lay ${scale} ${turn} ${more ?? ''}`; m.customProgramCacheKey = () => key; return m; }; // or the engine would take one surface's program for another's
function shelterField(tile) {
  const size = 256;
  const data = drawShelter(tile.W.trees ?? [], tile.W.things?.bus ?? [], tileBotany(tile.i, tile.j), tile.seed, size);
  const texture = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const instances = [];
  tile.group.addEventListener('removed', () => {
    texture.dispose();
    for (const m of instances) m.dispose();
  });
  return base => {
    const m = brings(base.clone(), texture, ...brought(base));
    instances.push(m);
    m.customProgramCacheKey = base.customProgramCacheKey;
    m.onBeforeCompile = shader => {
      base.onBeforeCompile(shader);
      shader.uniforms.uShelter = { value: texture };
      shader.uniforms.uShOrigin = { value: new THREE.Vector2(tile.ox, tile.oz) };
    };
    return m;
  };
}
/** The promenades by the sea: long slabs of grey stone in courses, no two of one shade. */
function slabs() {
  const n = 1024, k = n / 6, c = canvas(n), g = c.getContext('2d'); g.fillStyle = '#8d8f8e'; g.fillRect(0, 0, n, n);
  for (let j = 0; j < 15; j++) for (let i = 0, x = hash(j, 91) * 1.2 - 1.2; x < 6; i++) { const w = j % 15 === 14 ? 1 : .7 + hash(i, j, 92) * .7, v = 132 + hash(i, j, 93) * 34 | 0; for (const o of [0, 6]) { g.fillStyle = `rgb(${v + 1},${v + 1},${v - 2 + hash(i, j, 94) * 8 | 0})`; g.fillRect((x + o) * k + 1, j * .4 * k + 1, w * k - 2, .4 * k - 2); } x += w; }
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .55; g.drawImage(IMG.concrete, 0, 0, n, n); return tex(c);
}
/** The Parc de les Glòries: small pale pavers in courses, a dark one here and there. Two metres to a tile. */
function pavers() {
  const n = 1024, c = canvas(n), g = c.getContext('2d'), h = n / 16, w = n / 8; g.fillStyle = '#8f887d'; g.fillRect(0, 0, n, n);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const dark = hash(i, j, 61) < .055, v = dark ? 104 + hash(i, j, 62) * 22 : 178 + hash(i, j, 63) * 20, x = i * w + (j % 2) * w / 2; g.fillStyle = `rgb(${v | 0},${v * .965 | 0},${v * .915 | 0})`; for (const o of [0, -n]) g.fillRect(x + o + 1.5, j * h + 1.5, w - 3, h - 3); }
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .5; g.drawImage(IMG.concrete, 0, 0, n, n); return tex(c);
}
/** Small blocks of dark lava in arcs: 12 cm a stone, 3.2 m to a sheet. */
function setts() {
  const n = 1024, k = n / 26, c = canvas(n), g = c.getContext('2d'); g.fillStyle = '#39342e'; g.fillRect(0, 0, n, n);
  for (let j = 0; j < 26; j++) for (let i = 0; i < 26; i++) {
    const u = (i % 13 + .5) / 13, x = (i + .5) * k, y = (j + .5) * k - 2.6 * k * Math.sin(Math.PI * u), v = 82 + hash(i, j, 71) * 34, s = .41 + .05 * hash(i, j, 72);
    g.fillStyle = `rgb(${v | 0},${v * .985 | 0},${v * .97 + 3 | 0})`;
    for (const o of [0, n]) { g.save(); g.translate(x, y + o); g.rotate(-Math.atan(2.6 * Math.PI / 13 * Math.cos(Math.PI * u)) * .8 + (hash(i, j, 73) - .5) * .12); g.beginPath(); g.roundRect(-s * k, -s * k, 2 * s * k, 2 * s * k, k * .13); g.fill(); g.restore(); }
  }
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .6; g.drawImage(IMG.concrete, 0, 0, n, n); return c;
}
/** Plain stone that darkens and shines in the rain. */
const damped = q => { Object.assign(q.uniforms, wet); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWet;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=1.-.45*uWet;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.25,uWet);'); };
function materials() {
  let sett; const cobbles = offset => { sett ??= (c => [tex(c), tex(reliefOf(c, 1.3), { srgb: false })])(setts()); return lay(new THREE.MeshStandardMaterial({ map: sett[0], normalMap: sett[1], roughness: .74, polygonOffset: true, polygonOffsetFactor: -offset, polygonOffsetUnits: -offset }), 1 / 3.2, .3, damped); };
  const po = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k }), std = o => new THREE.MeshStandardMaterial(o), pan = panot(), keep = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const two = { uA: { value: photo('road_a') }, uB: { value: photo('road_b') }, uH: { value: tex(late('road_h', oneColor(151, 127, 17)), { srgb: false }) }, uBn: { value: relief('road_b') } };
  return { street: lay(std({ map: two.uA.value, normalMap: relief('road_a'), roughness: .9, color: '#fffaf2' }), 1 / 1.7, .3, q => { Object.assign(q.uniforms, two, wet); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvW=position.xz+modelMatrix[3].xz;');
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\n' + WORN + 'uniform sampler2D uB,uBn,uShelter; uniform vec2 uShOrigin; float rK,rN,rG,rWear,rStone,rSh;')
        // two old asphalts run into one another; here and there it was dug up and closed again, cracked, or something dripped
        .replace('#include <map_fragment>', `{ float wide=n2(vW*.043)*.6+n2(vW.yx*.131+7.)*.4, fine=n2(vW*.9); rK=smoothstep(.42,.6,wide+(fine-.5)*.16); vec3 a=mix(texture2D(map,vMapUv).rgb,texture2D(map,vMapUv.yx*.437+.3).rgb,.42), b=texture2D(uB,vW/2.3).rgb*vec3(1.,.985,1.04); vec3 c=mix(a*.88,b*1.16,rK); c*=1.02+.5*n2(vW*.31+3.)*(.7+.6*wide);
          vec2 g=mat2(.7071,.7071,-.7071,.7071)*vW, id; float e=9.,in_=0.; for(int k=0;k<2;k++){ vec2 s=k==0?vec2(13.,8.5):vec2(47.,5.2), o=k==0?vec2(0.):vec2(5.,2.); vec2 u=(g+o)/s; if(k==1) u=(g.yx+o)/s; id=floor(u); vec2 f=(fract(u)-.5)*s; float h=h2(id+float(k)*31.); if(h<(k==0?.2:.13)){ vec2 z=(k==0?vec2(.6+2.2*h2(id+3.),.5+1.3*h2(id+9.)):vec2(9.+13.*h2(id+3.),.32+.3*h2(id+9.))), p=abs(f-(vec2(h2(id+5.),h2(id+7.))-.5)*(s-z*2.)*.8)-z+(n2(vW*3.)-.5)*.05; float d=max(p.x,p.y); if(d<e){ e=d; in_=.62+.3*h2(id+11.); } } }
          float fw=max(.012,length(fwidth(vW))*.7), pt=1.-smoothstep(-fw,fw,e); c=mix(c,a*in_,pt*.85); c*=1.-.62*(1.-smoothstep(.012,.03+fw,abs(e)))*smoothstep(.25,.5,n2(vW*.7+e));
          float cr=texture2D(uH,vW/4.3+n2(vW*.4)*.03).b*smoothstep(.5,.72,n2(vW*.085+11.))*(1.-pt); // Preserve exposed aggregate and darker tar seams beside worn wheel paths.
          c*=1.-.82*cr; rG=pt; vec2 q=vW*.62, qi=floor(q); float drip=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1), ci=qi+o; float h=h2(ci+.5); if(h<.3){ float d=length(q-ci-(vec2(h2(ci+2.),h2(ci+4.))-.5)*.7)+(n2(vW*5.)-.5)*.12; drip=max(drip,(1.-smoothstep(.02,.05+h*.75,d))*(.3+h)); } } c*=1.-.5*drip; rN=drip; rStone=texture2D(uH,vMapUv).r; c*=mix(1.,.78+.44*rStone,.85); rWear=tracks()*(.6+.4*fine); diffuseColor.rgb*=c*(.77-.135*rWear);
          // rain: dark all over, drier under tree canopies and bus shelters, water standing in open ruts and hollows
          pool=0.; locWet=0.; rSh=0.; if(uWet>0.){ rSh=texture2D(uShelter,clamp((vW-uShOrigin)/${TILE.toFixed(1)},0.,1.)).r; locWet=uWet*(1.-rSh*.78); pool=smoothstep(.55,.67,n2(vW*.19+19.)*.6+n2(vW*.77)*.3+rWear*.17-(1.-locWet)*.3)*locWet; diffuseColor.rgb*=mix(1.,.34,locWet)*(1.-.35*pool); } }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(.87-.24*rWear-.095*rK-.29*rN-.08*rG+.19*(rStone-.5),.33,1.); if(uWet>0.) roughnessFactor=mix(mix(roughnessFactor,.27+.16*rStone,locWet),.045,pool);')
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(/mapN\.xy \*= normalScale;/, 'mapN=mix(mapN,texture2D(uBn,vW/2.3).xyz*2.-1.,rK); mapN.xy*=normalScale*1.5*(1.-.5*rG)*(1.-.38*rWear); if(uWet>0.){ mapN.xy*=(1.-.5*locWet)*(1.-.96*pool); if(uRain>0.){ float n=(1.-smoothstep(.006,.022,length(fwidth(vW))))*(1.-rSh*.9); if(n>0.) mapN.xy+=rings(vW)*n*(.05+.4*pool); } }')).replace('#include <dithering_fragment>', mirrorGLSL);
    }),
    pave: lay(std({ map: tex(pan), normalMap: tex(reliefOf(pan, 1.1), { srgb: false }), color: '#efeae0', roughness: .92 }), 1 / 1.6, Math.PI / 4, q => {
      Object.assign(q.uniforms, wet);
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvW=position.xz+modelMatrix[3].xz;');
      // far off, where a tile is only a few dots wide, its pattern would beat against the screen: there it gives way to its own mean, a little worn
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform sampler2D uShelter; uniform vec2 uShOrigin; float pvFade,rSh;\n' + noiseGLSL + wetGLSL + gritGLSL).replace('#include <map_fragment>', `{ float w=max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*8.; pvFade=1.-smoothstep(.07,.22,w); vec3 near=texture2D(map,vMapUv).rgb, mean=textureLod(map,vMapUv,8.).rgb; vec3 c=mix(mean,near,pvFade); float worn=textureLod(map,vMapUv*.071,5.).r+textureLod(map,vMapUv.yx*.0231,5.).r; c*=.82+.18*worn/max(.05,mean.r); // Faded batches and replacement panots, locked to the actual 20 cm grid.
        vec2 tile=floor(vMapUv*8.);
        float batch=fract(52.982*fract(dot(floor(tile/vec2(4.,3.)),vec2(.06711,.00584))));
        float stone=fract(52.982*fract(dot(tile,vec2(.06711,.00584))));
        vec2 seam=abs(fract(vMapUv*8.)-.5);
        float edge=smoothstep(.43,.5,max(seam.x,seam.y));
        c*=1.-pvFade*edge*(.09+.24*step(.91,stone));` + paveGLSL + `
        vec3 repair=mix(vec3(.82,.83,.83),vec3(.95,.97,1.),stone);
        c*=mix(vec3(1.),mix(vec3(.94+.09*stone),repair,step(.91,batch)),pvFade);
        diffuseColor.rgb*=c; pool=0.; locWet=0.; rSh=0.; if(uWet>0.){ rSh=texture2D(uShelter,clamp((vW-uShOrigin)/${TILE.toFixed(1)},0.,1.)).r; locWet=uWet*(1.-rSh*.78); vec2 w=vMapUv*1.6; pool=smoothstep(.62,.72,n2(w*.27+5.)*.62+n2(w*1.1)*.33-(1.-locWet)*.3)*locWet; diffuseColor.rgb*=mix(1.,.47,locWet)*(1.-.25*pool); } }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness; if(uWet>0.) roughnessFactor=mix(mix(roughness,.34,locWet),.05,pool);')
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(/mapN\.xy \*= normalScale;/, 'mapN.xy *= normalScale*pvFade; if(uWet>0.){ mapN.xy*=1.-.8*pool; if(uRain>0.){ float n=(1.-smoothstep(.006,.022,length(fwidth(vMapUv))*1.6))*(1.-rSh*.9); if(n>0.) mapN.xy+=rings(vMapUv*1.6)*n*(.03+.4*pool); } }')).replace('#include <dithering_fragment>', mirrorGLSL);
    }), kerb: grain(std({ color: '#b3b0a8', roughness: .8, side: THREE.DoubleSide }), 1.1), wall: grain(std({ color: '#a79f90', roughness: .95, side: THREE.DoubleSide }), 3),
    slab: lay(std({ map: slabs(), color: '#ffffff', roughness: .8, ...po(1) }), 1 / 6, .435, q => { Object.assign(q.uniforms, wet); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWet;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=1.-.45*uWet;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.25,uWet);'); }),
    get setts() { return this.cobbled ??= cobbles(1); }, get settsup() { return this.setts; },
    beach: lay(std({ map: photo('beach'), normalMap: relief('beach'), normalScale: new THREE.Vector2(1.5, 1.5), roughness: 1, ...po(1) }), 1 / 2.6, .5, trodden),
    sand: lay(std({ map: photo('sand'), normalMap: relief('sand'), color: '#fff0d2', roughness: 1, ...po(2) }), 1 / 3), grass: lay(std({ map: photo('grass'), roughness: 1, ...po(2) }), 1 / 2), court: std({ color: '#8d5a45', roughness: .9, ...po(3) }), hard: std({ color: '#6d7f74', roughness: .85, ...po(3) }), padel: std({ color: '#35648f', roughness: .85, ...po(3) }), turf: lay(std({ map: photo('grass'), color: '#d3efb8', roughness: 1, ...po(3) }), 1 / 1.3), play: std({ color: '#b98f5e', roughness: 1, ...po(3) }),
    pavers: lay(std({ map: pavers(), color: '#fffdf8', roughness: .86, ...po(1) }), 1 / 2, .7854, damped), smooth: lay(std({ map: tex(IMG.concrete), color: '#a9a8a6', roughness: .82, ...po(1) }), 1 / 5, .7854, damped), band: lay(std({ map: tex(IMG.concrete), color: '#77787a', roughness: .8, ...po(2) }), 1 / 5, .7854, damped),
    earth: lay(std({ map: tex(IMG.concrete), color: '#d8c4a0', roughness: 1, ...po(1) }), 1 / 3.4, .4, damped), bed: lay(std({ map: photo('grass'), color: '#8f8268', roughness: 1, ...po(2) }), 1 / 2), gravel: lay(std({ map: photo('sand'), color: '#d6c3a4', roughness: 1, ...po(2) }), 1 / 2), rubberred: std({ color: '#b0403c', roughness: .95, ...po(4) }), rubbergreen: std({ color: '#3f8a76', roughness: .95, ...po(4) }),
    ...Object.fromEntries([['blue', '#4f9fc4', 4], ['yellow', '#c9a03a', 4], ['dark', '#2c2e30', 6]].map(([k, color, o]) => [k, worn(std({ color, roughness: .62, side: THREE.DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false, ...keep, ...po(o) }), two.uH.value)])),
    paint: worn(std({ color: '#e8e6de', roughness: .62, side: THREE.DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false, ...keep, ...po(4) }), two.uH.value),
    lid: std({ map: photo('manhole'), normalMap: relief('manhole'), color: '#c9c4bd', roughness: .55, metalness: .35, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, ...keep, ...po(5) }), litter: std({ map: photo('fallen'), roughness: .9, alphaTest: .4, side: THREE.DoubleSide, ...po(6) }) };
}
/** The plainer grounds only darken in the rain. */
let damp = 0; const dry = new Map();
export function soak(v) { if (!kit || v === damp) return; damp = v; for (const [k, d] of [['kerb', .4], ['wall', .3], ['sand', .4], ['court', .3], ['hard', .35], ['padel', .3], ['play', .35], ['litter', .3]]) { const m = kit[k]; if (!dry.has(k)) dry.set(k, [m.color.clone(), m.roughness]); const [c, r] = dry.get(k); m.color.copy(c).multiplyScalar(1 - d * v); m.roughness = r * (1 - .5 * v); } }
/** Ponds, fountains and pools. Each stands level in its rim; one on a slope too steep for that lies along the ground. */
function* fillPonds(t, ponds, h) {
  const by = {}; t.pans = [];
  for (const [p, , kind] of ponds) {
    const y = level(p[0], h), d = by[kind] ??= { p: [], n: [], i: [] }, k = d.p.length / 3; t.pans.push([p, y ?? h(p[0][0], p[0][1]) + LIFT.water]);
    if (y === null) { const s = new Drape(t.ox, t.oz); s.poly(p, LIFT.water); for (const v of s.p) d.p.push(v); for (let i = 0; i < s.p.length; i += 3) d.n.push(0, 1, 0); for (const v of s.i) d.i.push(v + k); continue; }
    const V = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); return o; }, o = V(p[0]), holes = p.slice(1).map(V), all = [o, ...holes].flat();
    for (const v of all) { d.p.push(v.x, y, v.y); d.n.push(0, 1, 0); }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(o, holes)) { const [A, B, C] = [all[a], all[b], all[c]], up = (B.y - A.y) * (C.x - A.x) - (B.x - A.x) * (C.y - A.y) > 0; d.i.push(k + a, k + (up ? b : c), k + (up ? c : b)); }
  }
  yield;
  for (const [kind, d] of Object.entries(by)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(d.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(d.n), 3)); g.setIndex(d.i); const o = new THREE.Mesh(g, panOf(kind)); o.receiveShadow = true; t.own(o); }
}
const KIND = { setts: 'setts', settsup: 'settsup', grass: 'grass', garden: 'grass', park: 'grass', flowerbed: 'grass', meadow: 'grass', forest: 'grass', scrub: 'grass', cemetery: 'grass', grave_yard: 'grass', pitch: 'hard', court: 'court', hard: 'hard', padel: 'padel', turf: 'turf', playground: 'play', beach: 'beach', pavers: 'pavers', smooth: 'smooth', band: 'band', bed: 'bed', earth: 'earth', gravel: 'gravel', rubberred: 'rubberred', rubbergreen: 'rubbergreen' }, LIFT = { setts: .006, settsup: .146, pavers: .145, smooth: .145, band: .149, bed: .16, earth: .147, gravel: .155, rubberred: .186, rubbergreen: .186, beach: .17, sand: .15, grass: .17, court: .18, hard: .18, padel: .18, turf: .18, play: .18, water: .2 };
export function* pave(t, high, prepared) {
  kit ??= materials(); t.lit = lampField(t,prepared?.lights); yield; const wornSurface = laneWear(t, high,prepared?.tracks); const shelter = shelterField(t); yield; const { ox, oz, W } = t, h = (x, z) => H(x + ox, z + oz), mask = t.mask = prepared?.mask ?? new Uint8Array(SIDE * SIDE), show = (d, m, shade = true) => { if (!d.i.length) return; const o = new THREE.Mesh(d.geo(), m === 'street' ? t.lit(shelter(wornSurface(kit[m]))) : m==='pave' ? t.lit(shelter(kit[m])) : m === 'beach' || m === 'slab' || m === 'pavers' || m === 'smooth' || m === 'band' || m === 'earth' || m.startsWith('setts') ? t.lit(kit[m]) : kit[m]); o.receiveShadow = shade; t.own(o); };
  if (!prepared) for (const p of W.raised) { fill(mask, p); yield; }
  const area = r => { let a = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += r[j] * r[i + 1] - r[i] * r[j + 1]; return Math.abs(a) / 2; }, kinds = basinsAt(t.i, t.j).k, salt = W.floor ? W.pond.filter(([p, y], i) => kinds ? kinds[i] === 3 : y < 10 && area(p[0]) > 400) : []; // the harbor, as against a pond in a park
  const street = new Drape(ox, oz); if (W.cut) for (const p of W.cut[0]) street.poly(p, 0); else if (W.floor) for (const p of W.floor) street.poly(p, 0); else street.square(0); show(street, 'street'); yield; if (W.floor) { const past = new Drape(ox, oz); if (W.cut?.[1]) for (const p of W.cut[1]) past.poly(p, -.3); else past.square(-.3); const wet = (x, z) => salt.some(([p]) => p.reduce((c, r) => { for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; }, false));
    if (salt.length) { for (let i = 0; i < past.p.length; i += 3) { const x = past.p[i], z = past.p[i + 2]; deep: for (const a of [0, -17, 17]) for (const b of [0, -17, 17]) if (wet(x + a, z + b)) { past.p[i + 1] = -1; break deep; } } yield;
      const sea = []; for (const [p] of salt) { const V = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], -r[i + 1])); return o; }; sea.push(new THREE.ShapeGeometry(new THREE.Shape(V(p[0])), 1)); } for (const g of sea) { g.rotateX(-Math.PI / 2).translate(0, .32, 0); const o = new THREE.Mesh(g, brine); o.receiveShadow = true; t.own(o); } } const o = new THREE.Mesh(past.geo(), soilAt(ox + TILE / 2, oz + TILE / 2)); o.receiveShadow = true; t.own(o); yield; }
  let d = new Drape(ox, oz), n = 0;
  if (prepared?.positions) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(prepared.positions,3));
    g.setAttribute('normal',new THREE.BufferAttribute(prepared.normals,4,true));
    g.setIndex(new THREE.BufferAttribute(prepared.indices,1));
    show({i:prepared.indices,geo:()=>g},'pave');
  } else if (!prepared) {
    for (const p of W.raised) { d.poly(p, .14); if (d.p.length > n + 4000) { n = d.p.length; yield; } }
    show(d, 'pave');
  }
  prepared=null;
  yield;
  const soft = {}; for (const [c, p] of W.green) { const k = KIND[c] ?? 'sand'; (soft[k] ??= new Drape(ox, oz)).poly(p, LIFT[k]); yield; } for (const [k, s] of Object.entries(soft)) { show(s, k); yield; }
  if (W.slabs) { const s = new Drape(ox, oz); for (const p of W.slabs) s.poly(p, .143); show(s, 'slab'); yield; }
  yield* fillPonds(t, W.pond.map((q, i) => [...q, kinds?.[i] ?? 0]).filter(([p, y]) => !salt.some(q => q[0] === p)), h);
  // kerbs of granite, and the quay where the land ends
  const edges = streetEdges(t,h), gutters=gutterIndex();
  const shore = W.green.some(([c]) => c === 'beach'); // there the land ends in sand under water, and no quay shows
  const foot = y => y > 6 ? y - .8 : -3; // a quay stands in the sea; the rim of a pond must not reach into the tunnel under it
  const line = (list, y0, y1, w, e, m, hit) => { const P = [], N = [], I = [], add = (a, b, c, q, nn) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...q); for (let i = 0; i < 4; i++) N.push(...nn, 0); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }, rim = v => v < .06 || v > TILE - .06;
    for (const p of list) for (const r of p) { const n = r.length / 2; let A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; } const sg = (r === p[0] ? 1 : -1) * Math.sign(A); for (let i = 0; i < n; i++) { const j = (i + 1) % n, x0 = r[i * 2], z0 = r[i * 2 + 1], x1 = r[j * 2], z1 = r[j * 2 + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < .05 || (rim(x0) && Math.abs(x0 - x1) < .11) || (rim(z0) && Math.abs(z0 - z1) < .11)) continue; if (hit) t.solid.push([x0 + ox, z0 + oz, x1 + ox, z1 + oz]); const X = (z1 - z0) / l * sg, Z = -(x1 - x0) / l * sg, T = drops(x0, z0, x1, z1, ox, oz);
      if (m === "kerb") {
        edges.kerb(x0,z0,x1,z1,X,Z,l,T);
        gutters.add(x0,z0,x1,z1,X,Z,l);
      }
      for (let k = 0; k + 1 < T.length; k++) { const a = [lerp(x0, x1, T[k]), lerp(z0, z1, T[k])], b = [lerp(x0, x1, T[k + 1]), lerp(z0, z1, T[k + 1])], ha = h(...a), hb = h(...b); if (Math.abs(ha - hb) > .8 && (T[k + 1] - T[k]) * l < .05) continue; /* over the wall by the sea */ if (y0 === null && shore && Math.max(ha, hb) + LIFT.beach < SEA) continue; const at = (q, s, o, y) => [q[0] + X * o, y, q[1] + Z * o]; add(at(a, 0, e, y0 === null ? foot(ha) : ha + y0), at(b, 0, e, y0 === null ? foot(hb) : hb + y0), at(b, 0, e, hb + y1), at(a, 0, e, ha + y1), [X * 127, 0, Z * 127]); add(at(a, 0, e, ha + y1), at(b, 0, e, hb + y1), at(b, 0, -w, hb + y1), at(a, 0, -w, ha + y1), [0, 127, 0]); } } }
    if (!I.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N), 4, true)); g.setIndex(I); const o = new THREE.Mesh(g, kit[m]); o.receiveShadow = true; t.own(o); };
  line(W.raised, 0, .15, .28, .03, 'kerb'); yield; if (W.floor) { line(W.floor, null, .5, .45, 0, 'wall', true); yield; }
  edges.finish(); yield;
  // paint
  const P = [], up = (x, z) => { const i = Math.floor(x * F), j = Math.floor(z * F); return i >= 0 && j >= 0 && i < SIDE && j < SIDE && mask[j * SIDE + i] ? .152 : .012; }, quad = (x, z, dx, dz, l, w) => { const y = up(x, z), a = dx * l / 2, b = dz * l / 2, c = -dz * w / 2, d = dx * w / 2, A = [x - a - c, z - b - d], B = [x + a - c, z + b - d], C = [x + a + c, z + b + d], E = [x - a + c, z - b + d]; for (const q of [A, C, B, A, E, C]) P.push(q[0], h(...q) + y, q[1]); };
  const long = (x, z, dx, dz, l, w) => { const T = l > 3 ? folds(x - dx * l / 2, z - dz * l / 2, x + dx * l / 2, z + dz * l / 2) : [0, 1]; for (let k = 0; k + 1 < T.length; k++) { const m = ((T[k] + T[k + 1]) / 2 - .5) * l; quad(x + dx * m, z + dz * m, dx, dz, (T[k + 1] - T[k]) * l, w); } };
  const walk = (r, f) => { for (let i = 0; i + 3 < r.length; i += 2) { const x0 = r[i], z0 = r[i + 1], dx = r[i + 2] - x0, dz = r[i + 3] - z0, l = Math.hypot(dx, dz); if (l > .2) f(x0, z0, dx / l, dz / l, l); } };
  for (const [solid, m] of W.marks) walk(m, (x, z, dx, dz, l) => { if (solid) long(x + dx * l / 2, z + dz * l / 2, dx, dz, l, .12); else for (let s = 1; s + 2 < l; s += 5.5) quad(x + dx * (s + 1), z + dz * (s + 1), dx, dz, 2, .11); }); yield;
  for (const s of W.stop) walk(s, (x, z, dx, dz, l) => long(x + dx * l / 2, z + dz * l / 2, dx, dz, l - .3, .4)); W.bars.forEach((z, i) => walk(z, (x, zz, dx, dz, l) => { if (W.dotted.has(i)) for (const e of [.25, l - .25]) quad(x + dx * e, zz + dz * e, dx, dz, .5, .5); else long(x + dx * l / 2, zz + dz * l / 2, dx, dz, l, .5); })); yield; // some crossings are two rows of squares
  // what one street has painted on it by hand: strokes in centimetres, white, blue, yellow or dark
  const tones = [P, [], [], []]; for (const [a, b, c, d, w, k] of W.paint) { const x = a / 100, z = b / 100, dx = c / 100 - x, dz = d / 100 - z, l = Math.hypot(dx, dz); if (l < .02) continue; const n = Math.ceil(l / 5), was = P.length; for (let i = 0; i < n; i++) quad(x + dx * (i + .5) / n, z + dz * (i + .5) / n, dx / l, dz / l, l / n, w / 100); if (k) tones[k].push(...P.splice(was)); }
  for (const c of W.cycle) { walk(c, (x, z, dx, dz, l) => { for (const o of [-.95, .95]) for (let s = 0; s < l; s += 4) { const e = Math.min(4, l - s); quad(x + dx * (s + e / 2) - dz * o, z + dz * (s + e / 2) + dx * o, dx, dz, e, .1); } for (let s = 14; s < l; s += 34) { const X = x + dx * s, Z = z + dz * s; for (const t of [-.45, .45]) for (let a = 0; a < 6; a++) { const q = a * 1.047; quad(X + dx * (t + Math.cos(q) * .26) - dz * Math.sin(q) * .26, Z + dz * (t + Math.cos(q) * .26) + dx * Math.sin(q) * .26, -dx * Math.sin(q) - dz * Math.cos(q), -dz * Math.sin(q) + dx * Math.cos(q), .3, .06); } quad(X, Z, dx, dz, .8, .06); quad(X + dx * .2, Z + dz * .2, -dz, dx, .5, .06); } }); yield; }
  // manhole covers in the lanes, leaves round the trees and in the gutter
  { const flat = { lid: [[], []], litter: [[], []] }, put = (m, x, z, r, a, kerb, width=r) => { const c = Math.cos(a), s = Math.sin(a), E = [[-r,-width],[r,-width],[r,width],[-r,width]].map(([u,v])=>[u*c-v*s,u*s+v*c]).map(([p, q]) => [x + p, z + q]), y = up(x, z); if (E.some(q => q[0] < 0 || q[1] < 0 || q[0] >= TILE || q[1] >= TILE || up(...q) !== y)) return false; if (kerb && y > .1) return false; const [A, U] = flat[m], T = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 2, 1, 0, 3, 2]) { A.push(E[i][0], h(...E[i]) + y + .004, E[i][1]); U.push(...T[i]); } return true; };
    W.marks.forEach(([, m], i) => walk(m, (x, z, dx, dz, l) => { for (let s = 6 + hash(i, x | 0, z | 0) * 16; s < l - 4; s += 24 + hash(i, s | 0, 5) * 30) { const o = (hash(i, s | 0, 6) < .5 ? -1 : 1) * (1.2 + hash(i, s | 0, 7) * .9); put('lid', x + dx * s - dz * o, z + dz * s + dx * o, .33, hash(i, s | 0, 8) * 6.28); } }));
    const fall=season==='autumn'||season==='winter';
    W.trees.forEach(([x,z,k],i)=>{
      if(k>1) return;
      for(let n=0;n<3;n++){
        const a=hash(i,n,41)*6.28,d=.48+hash(i,n,42)*1.95;
        put('litter',x+Math.cos(a)*d,z+Math.sin(a)*d,.4+hash(i,n,43)*.49,hash(i,n,44)*6.28);
      }
      const e=gutters.nearest(x,z);
      if(!e) return;
      const yaw=Math.atan2(e.dz,e.dx);
      for(let n=0;n<(fall?7:3);n++){
        const d=e.d+(hash(i,n,15)-.5)*4.6;
        if(d<.6||d>e.len-.6) continue;
        const offset=.26+hash(i,n,16)*.24;
        put('litter',e.x+d*e.dx+offset*e.nx,e.z+d*e.dz+offset*e.nz,
          .38+hash(i,n,17)*.24,yaw+(n%2)*Math.PI,true,.17+hash(i,n,19)*.09);
      }
    }); yield;
    for (const [m, [A, U]] of Object.entries(flat)) if (A.length) { const g = new THREE.BufferGeometry(), N = new Int8Array(A.length / 3 * 4); for (let i = 1; i < N.length; i += 4) N[i] = 127; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); const o = new THREE.Mesh(g, kit[m]); o.receiveShadow = true; t.own(o); } yield; }
  const paints = [kit.paint, kit.blue, kit.yellow, kit.dark]; for (const [k, P] of tones.entries()) if (P.length) { const g = new THREE.BufferGeometry(), N = new Int8Array(P.length / 3 * 4); for (let i = 1; i < N.length; i += 4) N[i] = 127; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); const o = new THREE.Mesh(g, t.lit(wornSurface(paints[k]))); o.receiveShadow = true; t.own(o); }
}
