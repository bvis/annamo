import {siteDetails,cloth} from './patina.js';
import {gritAt,wallGLSL,wallSheet,scuff} from './grime.js';
import {schedule,cityHour,hoursGLSL} from './business.js';
import {displayRoom,variantRoom,roomSeed,shopGLSL} from './shopRooms.js';
import { hasDisplays, hasHomes, showHomes, showRooms } from './displays.js';
import { homeGLSL } from './homeRooms.js';
import {mountLanterns,attachToWall} from './lampMount.js';
import {balconies, repeatedBays, onSkin} from './recess.js';
import { marketCover } from './market.js';
import { streetPavilion } from './pavilion.js';
import { openRoof } from './canopy.js';
import { frontage, hangSigns, doorCentre } from './shops.js';
import { KINDS, VACANT, unknown } from './trades.js';
import { reflects, through } from './glass.js';
import { interiorGLSL } from './interiors.js';
import { SHROUD, shroud } from './shroud.js';
import { THREE, SPARE, hash, lerp, pick, box, ball, merge, scatter, tint, rod } from './util.js';
import { FRONTS, PLAQUES, SHOPFRONTS, STOREY, WINDOWS } from '#city/facts';
import { SPOTS, WALLS } from '#city/scenery';
import { H, TILE } from './land.js';
import { periodOf, styleOf } from './quarters.js';
import { works as factoriesOf } from './factories.js';
import { compose } from './fronts.js';
import { storeys, bayOf } from './footing.js';
import { civic, placesAt, shopless, INDUSTRY } from './places.js';
import { claim } from './landmarks/index.js';
import { Skins } from './skin.js';
import PARTS from './parts.json';
import { facadeSheets, shutterPart, LAY, GROUND, tex, photo, relief, meanOf, railing } from './textures.js';
export { loadDisplays } from './displays.js';
export const night = { value: 0 };
/** Triangles with walls' coordinates: where on the sheet, which sheet, how many of it to choose from. */
class Shell {
  p = []; n = []; f = []; l = []; c = []; i = []; b = []; by = 0;
  quad(a, b, c, d, nor, u0, v0, u1, v1, lay, vars, seed, col, stuff = 0) {
    const k = this.p.length / 3, y = this.by; for (const q of [a, b, c, d]) { this.p.push(q[0], q[1] + y, q[2]); this.n.push(nor[0] * 127, nor[1] * 127, nor[2] * 127, 0); this.l.push(lay, vars, seed, stuff); this.c.push(Math.min(1, col.r) * 65535, Math.min(1, col.g) * 65535, Math.min(1, col.b) * 65535, this.grit * 65535); this.b.push(y); }
    this.f.push(u0, v0, u1, v0, u1, v1, u0, v1); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  poly(rings, y, scale, lay, col) {
    const V = r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], r[i + 1])); return o; }, o = V(rings[0]), h = rings.slice(1).map(V), t = THREE.ShapeUtils.triangulateShape(o, h), all = [o, ...h].flat(), k = this.p.length / 3;
    for (const q of all) { this.p.push(q.x, y + this.by, q.y); this.n.push(0, 127, 0, 0); this.f.push(q.x * scale, q.y * scale); this.l.push(lay, 1, 0, 0); this.c.push(col.r * 65535, col.g * 65535, col.b * 65535, this.grit * 65535); this.b.push(this.by); }
    for (const [a, b, d] of t) { const A = all[a], B = all[b], E = all[d], up = (B.x - A.x) * (E.y - A.y) - (B.y - A.y) * (E.x - A.x) < 0; this.i.push(k + a, k + (up ? b : d), k + (up ? d : b)); }
  }
  geo() { const g = new THREE.BufferGeometry(), A = (n, a, s, q) => g.setAttribute(n, new THREE.BufferAttribute(a, s, q)); A('position', new Float32Array(this.p), 3); A('normal', new Int8Array(this.n), 4, true); A('fuv', new Float32Array(this.f), 2); A('fl', new Int16Array(this.l), 4); A('color', new Uint16Array(this.c), 4, true); A('by', new Float32Array(this.b), 1); g.setIndex(this.i); return g; }
}
function facadeMaterial() {
  const s = facadeSheets(), rect = `vec4(${s.rec[LAY.store].toArray().map(v => v.toFixed(4))})`, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 1.35 });
  m.fronts={s,layout:LAY,night,kinds:KINDS.map(k=>k.room)};
  m.onBeforeCompile = q => {
    showRooms(q); showHomes(q);
    q.uniforms.uRoom = { value: new Float32Array(KINDS.map(k => k.room)) };
    q.uniforms.uCol = { value: s.col }; q.uniforms.uMat = { value: s.mat }; q.uniforms.uNight = night; q.uniforms.uRec = { value: s.rec.slice(0, LAY.store) }; q.uniforms.uDep = { value: s.dep.slice(0, LAY.store) }; q.uniforms.uPl = { value: photo('plaster') }; q.uniforms.uPn = { value: relief('plaster') }; q.uniforms.uBr = { value: photo('brick') }; q.uniforms.uBm = { value: meanOf('brick') }; q.uniforms.uMarks = { value: wallSheet() };
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float by; flat varying float vS; attribute vec2 fuv; attribute vec4 fl; varying vec3 vV; varying vec2 vF; flat varying vec3 vL; varying vec3 vP; varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=fl.w; vF=fuv; vL=fl.xyz; vP=vec3(position.x,position.y-by,position.z); vN=normal; vV=(vec4((modelViewMatrix*vec4(position,1.)).xyz,0.)*viewMatrix).xyz;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
      ${hasHomes() ? homeGLSL : interiorGLSL}
      ${shopGLSL}
      ${through}
      uniform float uRoom[${KINDS.length}];
      uniform sampler2DArray uCol,uMat; uniform vec4 uRec[${LAY.store}]; uniform float uDep[${LAY.store}]; float fSun; vec2 fCm; uniform float uNight; varying vec2 vF; flat varying vec3 vL; varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform sampler2D uPl,uPn,uBr,uMarks; uniform vec3 uBm; vec4 mark; flat varying float vS; vec4 fM; float fH; vec2 fW;
      float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <map_fragment>', `fH=h2(floor(vF)+vL.z*vec2(7.13,3.71)); vec3 at=vec3(vF,vL.x+floor(fH*max(1.,vL.y)*.999)); vec2 gx=dFdx(vF),gy=dFdy(vF);
      { float mt=dot(vP,vec3(vN.z,0.,-vN.x)); fCm=vec2(length(vec2(gx.x,gy.x))/max(1e-6,length(vec2(dFdx(mt),dFdy(mt)))),length(vec2(gx.y,gy.y))/max(1e-6,length(vec2(dFdx(vP.y),dFdy(vP.y))))); } // of the sheet in one metre
      fSun=1.; int li=int(at.z+.5); bool shopfront=li>=${LAY.store} && li<${LAY.plain}; /* all of these are cut alike, and phones have little room for tables */ vec4 rc=shopfront?${rect}:uRec[min(li,${LAY.store-1})]; float set=shopfront?(li==${LAY.store+19}?.3:.13):li<${LAY.store}?uDep[li]:0.; vec2 cell=fract(vF); float rv=0.;
      // openings are set back: the eye looks past the edge of the wall to what lies behind, and the lintel shades it
      if(set>0.&&all(greaterThan(cell,rc.xy))&&all(lessThan(cell,rc.zw))&&abs(vN.y)<.5){ vec3 T=vec3(vN.z,0.,-vN.x); float mt=dot(vP,T); vec2 sc=vec2(length(vec2(gx.x,gy.x))/max(1e-6,length(vec2(dFdx(mt),dFdy(mt)))),length(vec2(gx.y,gy.y))/max(1e-6,length(vec2(dFdx(vP.y),dFdy(vP.y)))));
        vec3 V=vV; float vn=max(.12,-dot(V,vN)); vec2 o=vec2(dot(V,T),V.y)/vn*set*sc, c2=cell+o; vec2 k=vec2(o.x>0.?(rc.z-cell.x)/o.x:o.x<0.?(rc.x-cell.x)/o.x:9.,o.y>0.?(rc.w-cell.y)/o.y:o.y<0.?(rc.y-cell.y)/o.y:9.);
        if(min(k.x,k.y)<1.) rv=k.y<k.x?(o.y>0.?.42:.95):.66; else at.xy=vF+o;
        vec3 L=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz; float ln=dot(L,vN); if(ln>.03&&rv<.01){ vec2 q=c2+vec2(dot(L,T),L.y)/ln*set*sc; vec2 e=smoothstep(rc.xy-.012,rc.xy+.012,q)*(1.-smoothstep(rc.zw-.012,rc.zw+.012,q)); fSun=e.x*e.y; } }
      vec4 fT=textureGrad(uCol,at,gx,gy); fM=textureGrad(uMat,at,gx,gy); if(rv>0.){ fT.rgb=vec3(.8)*rv; fM=vec4(.5,.5,.9,1.); } diffuseColor.rgb=fT.rgb; if(vL.x<8.5&&fT.g>fT.r*1.12&&fT.g>fT.b*1.12){ float k=h2(vec2(vL.z,4.7)); if(k<.42) diffuseColor.rgb=vec3(1.25,.72,.45)*fT.g; else if(k<.55) diffuseColor.rgb=vec3(2.6,2.5,2.2)*fT.g; } fW=(abs(vN.y)>.5?vP.xz:vec2(dot(vP.xz,vec2(vN.z,-vN.x)),vP.y))/2.6;`)
      .replace('#include <color_fragment>', `
      if(vL.x>${LAY.store-.5} && vL.x<${LAY.plain-.5} && fM.b>.17) { // the same trade, another carpenter
        float own=h2(vec2(vL.z,8.3)), tone=h2(vec2(vL.z,2.9)), wood=smoothstep(.05,.09,fM.a)*(1.-smoothstep(.12,.2,fM.a));
        vec3 coat=own<.3?vec3(1.):own<.45?vec3(1.9,1.75,1.5):own<.6?vec3(.75,1.05,1.):own<.75?vec3(1.35,.9,.72):own<.88?vec3(.55):vec3(3.4,3.4,3.3);
        diffuseColor.rgb*=mix(vec3(1.),coat*(.8+.45*tone),wood);
      }
      vec3 wall=vColor.rgb; float vk=vS; if(vS>3.5&&vS<4.5){ float st=step(vP.y,11.2); wall=mix(wall,vec3(.56,.51,.42),st); wall=mix(wall,vec3(.72,.68,.6),step(abs(vP.y-11.25),.22)); vk=vP.y<11.5?2.:1.; } else if(vS>4.5){ float zx=fW.x*2.6/3.3, z=abs(fract(zx)-.5)*2., zy=fract((vP.y-4.1-z*1.25)/3.2); wall=mix(wall,vec3(.78,.76,.7),step(zy,.13)); vk=zy<.13?0.:1.; } diffuseColor.rgb*=mix(vec3(1.),wall,fM.a); { vec2 w=fW*2.6; float a=min(1.,fM.a*1.3);
        if(vk>.5&&vk<1.5) diffuseColor.rgb*=mix(vec3(1.),clamp(texture2D(uBr,w/1.05).rgb/uBm,.25,2.2),a);
        else { diffuseColor.rgb*=mix(1.,texture2D(uPl,fW).g*1.62,a); vec2 c=vk>2.5?vec2(1.35,.9):vec2(1.1,.42), g=w/c; float row=floor(g.y); g.x+=vk>2.5?0.:mod(row,2.)*.5; vec2 f=fract(g), fw=fwidth(w/c)+.0001, e=min(f,1.-f)*c; float j=1.-smoothstep(.008,.02+max(fw.x*c.x,fw.y*c.y),min(e.x,e.y)); if(vk>1.5){ diffuseColor.rgb*=1.-a*j*(vk>2.5?.3:.42)/(1.+18.*max(fw.x,fw.y)); diffuseColor.rgb*=1.+a*(h2(floor(g)+row)-.5)*(vk>2.5?.05:.13); } } } { float w=n2(vec2((vP.x+vP.z)*.9,vP.y*.13))*n2(vP.xz*.21+vP.y*.17); diffuseColor.rgb*=1.03-.32*w; diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,1.6,vP.y)); }` + wallGLSL)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=max(.06,fM.b);')
      .replace('#include <normal_fragment_maps>', `{ vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); vec3 T=abs(dot(up,normal))>.9?normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz):normalize(cross(up,normal)); vec3 B=cross(normal,T); vec2 q=(fM.rg*2.-1.)*.9+(vec2(h2(floor(vF)+vL.z),h2(floor(vF)-vL.z))-.5)*.05*step(fM.b,.17)+(texture2D(uPn,fW).xy*2.-1.)*.32*min(1.,fM.a*1.3); normal=normalize(normal*sqrt(max(.05,1.-dot(q,q)))+T*q.x+B*q.y); }`)
      // Approximate the warm pavement bounce in the lower storeys.
      // Tint only the indirect component and leave room emission alone.
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        // Runoff collects below ledges and in vertical channels in the plaster.
        if(fM.a>.35 && abs(vN.y)<.2 && length(vV)<65.){
          float grime=n2(fW*vec2(36.,.78))*.55+n2(fW*vec2(81.,2.8))*.45;
          float water=smoothstep(.57,.84,grime)*(1.-smoothstep(38.,65.,length(vV)));
          reflectedLight.indirectDiffuse*=1.-water*.32;
          reflectedLight.directDiffuse*=1.-water*.21;
        }
        float streetBounce=(1.-abs(vN.y))*(1.-smoothstep(1.,13.,vP.y))*(1.-uNight);
        reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.23,1.12,1.01),streetBounce);
        reflectedLight.indirectDiffuse*=mix(.67,1.,smoothstep(.1,.75,vP.y));`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=mix(.12,1.,fSun); reflectedLight.directSpecular*=fSun;').replace('#include <emissivemap_fragment>', `
        if(li>=${LAY.shop} && li<${LAY.shop+6}){
          vec2 lightAt=(cell-vec2(.5,.52))*vec2(2.7,3.6);
          totalEmissiveRadiance+=uNight*diffuseColor.rgb*vec3(.48,.27,.12)*max(0.,1.-length(lightAt));
          if(abs(cell.x-.135)<.045 && abs(cell.y-.576)<.034)
            totalEmissiveRadiance+=uNight*diffuseColor.rgb;
        }
        float opening=shopfront?openFor(vL.y):1.;
        float pane=0.; float shine=vL.x>${LAY.store}.-.5?.085:.22; // shops have clear glass, to be looked into
        if(fM.b<.17 && vL.x<${LAY.plain}.) {
          bool store=vL.x>=${LAY.store}.;
          bool business=vL.x>=${LAY.shop}.;
          float kind=store ? uRoom[int(vL.x+.5)-${LAY.store}] : business ? 6. : 8.+step(.5,fH);
          vec2 pos=fract(at.xy);
          if(business) pos.y=clamp(pos.y/.66,.01,.99);
          float seed=store ? fract(vL.z*.137) : fH;
          pane=1.-smoothstep(.10,.17,fM.b);
          // Lettering, posters and frosted film are lighter than bare glass.
          float film=store ? smoothstep(.045,.13,max(fT.r,max(fT.g,fT.b))) : 0.;
          float detail=1.-smoothstep(55.,120.,length(vV));
          float lit=store?opening:step(seed,business?.81:.43);
          vec3 inside=vec3(.035,.029,.024)*(1.-uNight)+vec3(.27,.18,.105)*lit*uNight;
          if(!business) inside=mix(vec3(.035,.029,.024),homeLight(seed)*.29,uNight);
          if(detail>0. && film<.99){
            vec3 seen;
            if(store && vL.z<0.) seen=displayInterior((fract(at.xy)-vec2(.07,.045))/vec2(.86,.595),vV,normalize(vN),floor(vF)*.05*vec2(.86,.595),mod(-vL.z-1.,64.),seed,uNight,opening);
            else ${hasHomes() ? `{
              vec2 c=fract(at.xy); vec4 pr=li<${LAY.store} && uDep[li]>0. ? uRec[li] : business ? vec4(.1,.02,.9,.66) : vec4(.2,.12,.8,.86);
              bool office=business || (vL.x>${LAY.open('g')-.5} && vL.x<${LAY.open('g')+2.5});
              seen=homeInterior((c-.5*(pr.xy+pr.zw))/max(fCm,vec2(.05)),clamp((c-pr.xy)/(pr.zw-pr.xy),0.,1.),vV,normalize(vN),office,seed,fract(vL.z*.3819),uNight,${SPARE ? '.7' : '1.'});
            }` : 'seen=interior(pos,vV,normalize(vN),kind,seed,uNight);'}
            inside=mix(inside,seen,detail);
          }
          float weight=pane*(1.-film)*(store?.95:business?.38:.78);
          diffuseColor.rgb*=1.-weight;
          // After dark the light in the shop shines through what covers the glass.
          totalEmissiveRadiance+=letThrough(normal,normalize(vViewPosition))
            *(inside*weight+fT.rgb*film*pane*lit*uNight*.42);
        }
        // Ribbed aluminium blind, in front of glazing and behind the sign.
        if(shopfront && opening<1. && vL.y!=-1. && abs(cell.x-.5)<.44 && cell.y>.03 && cell.y<.645){
          float drop=.615*(1.-opening);
          float t=cell.y-.645+drop;
          if(t>0.){
            float slat=fract(t*floor(vF.y)*.05*14.);
            float edge=1.-smoothstep(.0,.11,slat);
            float shade=.68+.27*slat-.39*edge;
            vec3 metal=mix(vec3(.16,.18,.17),vec3(.39,.35,.30),h2(vL.zz));
            metal*=t<.014?.28:mix(shade,.76,smoothstep(12.,38.,length(vV)));
            if(vL.y< -2. && h2(vec2(vL.z,8.))<.24 && length(vV)<38.){
              vec2 atSlat=vec2(cell.x,.03+t*1.18);
              vec3 painted=textureLod(uCol,vec3(atSlat,${LAY.store-2}.),1.).rgb;
              metal=mix(metal,painted,.72*(1.-smoothstep(27.,38.,length(vV))));
            }
            // a closed shutter in a rough street seldom stays clean; the paint rides on the slats
            vec2 u=(vec2(cell.x,t)-vec2(.12,.05))/vec2(.76,.34); vec2 own=vec2(vL.z,floor(vF.x)+5.);
            if(h2(own)<.95*vColor.a*vColor.a && u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ float k=floor(h2(own+3.)*8.);
              vec4 tag=textureLod(uMarks,(vec2(mod(k,4.),2.-floor(k/4.))+u)*vec2(.25,1./3.),1.);
              metal=mix(metal,tag.rgb,tag.a*.92*(1.-smoothstep(55.,90.,length(vV)))); }
            diffuseColor.rgb=metal;
            totalEmissiveRadiance=vec3(0.);
            pane=0.; roughnessFactor=.65;
          }
        }`).replace('#include <lights_physical_fragment>',reflects('pane','shine'));
  };
  return m;
}
/* How each house looks, read from street photographs: see tools/facades.md.
   Where no photograph shows a house, it takes after one of its photographed neighbours of about its height. */
const STUFF = 'pbstBZ', REAL = {}; if (SHOPFRONTS) for (const [n, p] of Object.entries(PARTS)) if (GROUND.includes(n)) { const x = p.x + SHOPFRONTS[0], z = p.z + SHOPFRONTS[1]; (REAL[Math.round(x / 30) + ',' + Math.round(z / 30)] ??= []).push([GROUND.indexOf(n), x, z]); }
const realAt = (x, z) => { const o = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) o.push(...REAL[Math.round(x / 30) + i + ',' + (Math.round(z / 30) + j)] ?? []); return o.filter(p => Math.hypot(p[1] - x, p[2] - z) < 4); };
function dresser(t) {
  const at = {}; for (const u of t.W.units) { const o = u.rings[0], a = at[u.b] ??= [0, 0, 0, 0, u.hood]; for (let i = 0; i < o.length; i += 2) { a[0] += o[i]; a[1] += o[i + 1]; a[2]++; } a[3] = Math.max(a[3], u.n); }
  const done = {}; return (b, n, pub, part) => done[part === undefined ? b : b + ':' + part] ??= (() => {
    const a = at[b], [was, known] = styleOf(b, a[0] / a[2] + t.ox, a[1] / a[2] + t.oz, a[3], a[4], t.places.year.get(b)), use = known ? undefined : part ?? t.places.kind.get(b), C = use >= 0 ? civic(use, hash(b, 51), hash(b, 52), t.places.year.get(b)) : null, s = C ? [C.look, C.bay, a[3], C.crown, 0, C.color] : was, [k, bay, , crown, trib, hex] = s, col = new THREE.Color(hex); if (!known) col.offsetHSL(0, 0, (hash(b, 7) - .5) * .06);
    const kin = (FRONTS?.kin ?? { d: 'dDGDG', a: 'aAA', w: 'wRPR', W: 'WUU' })[k[0]] ?? k[0]; return { open: pick([...kin], hash(b, 31)), old: 'daoDGA'.includes(k[0]), stuff: Math.max(0, STUFF.indexOf(known ? k[1] : k[1].replace('Z', 'b'))), balc: pub && !known ? 'n' : k[2], bay, crown, trib, col, seed: b % 997, known, period: periodOf(t.places.year.get(b)) };
  })();
}
/** Heights in these lists are counted from the floor of the house in hand. */
class Up extends Array { static by = 0; push(r) { r[1] += Up.by; return super.push(r); } }
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
let kit = null;
/** The houses of one tile. */
export function* raise(t) {
  const { ox, oz, W } = t, solid = t.solid; kit ??= stock(); const own = {}; for (const s of SPOTS) for (const u of W.units) if (inside(u.rings[0], s.x - ox, s.z - oz)) own[u.b] = s;
  t.places = placesAt(t.i, t.j, W.units); t.claims = claim(W, ox, oz, t.places); const known = new Set(); const free = new Map(); for (const c of t.claims.values()) for (const u of c.set) { known.add(u); if (c.drawing?.open) free.set(u, c.drawing.open); } for (const w of WALLS) if (Math.floor((w[0] + w[2]) / 2 / TILE) === t.i && Math.floor((w[1] + w[3]) / 2 / TILE) === t.j) solid.push(w); // the well-known houses are drawn in landmarks/
  const pics = t.pics = new Skins(t.i, t.j), look = dresser(t), cells = new Map(), white = new THREE.Color('#fff'), sheet = ['#a9aaa6', '#bdbab2', '#9b9d9c'].map(c => new THREE.Color(c)), [urns, dorm, gables, glassy, corb, balc, rail, slab, signs, awn, tops, tanks, aer] = Array.from({ length: 13 }, () => new Up());
  const used = new Set(), labels = new Set(), rims = new Shell(); t.rims = []; t.bays = []; // for who walks on the roofs, see blocks.js
  t.lanterns = mountLanterns(t);
  const plants = factoriesOf(t);
  t.walls = []; // house fronts from the ground to the roof, for behind.js
  const works=new Up(), flag=new Up(), sill=new Up(), laundry=new Up(), ac=new Up(), louver=new Up(), pots = new Up(), shutters = new Up(), crosses = new Up(), heads = new Up(), trim = new Up(), quoins = new Up(), quoinsR = new Up(), blinds = new Up();
  const at = (x, z) => { const k = (x > 200 ? 1 : 0) + (z > 200 ? 2 : 0); return cells.get(k) ?? cells.set(k, new Shell()).get(k); }; let busy = 0;
  for (const [ui, u] of W.units.entries()) {
    if (marketCover(t,u) || streetPavilion(t,u) || openRoof(t,u)) { u.open = true; continue; } // a roof on posts, see blocks.js
    if (known.has(u)) { u.drawn = true; const way = free.get(u); // `open`: one walks right through, or through the walls whose middle it names
      if (way !== true) for (const w of u.walls) if (w[4] < 2 && !way?.((w[0] + w[2]) / 2 + ox, (w[1] + w[3]) / 2 + oz)) solid.push([w[0] + ox, w[1] + oz, w[2] + ox, w[3] + oz]); continue; }
    if (!own[u.b] && !pics.of?.get(u.b) && plants.take(u, t.places.part.get(ui) ?? t.places.kind.get(u.b))) continue; // factories and warehouses, see factories.js
    // `part` is the kind of one building of several on a plot
    const { n, b, rings, base } = u, part = t.places.part.get(ui), use = part ?? t.places.kind.get(b), pub = u.pub || (shopless(use) ? 1 : 0), mark = pics.of?.get(b), shade = mark?.find(f => f.col)?.col, own_ = shade && new THREE.Color(shade), // the rest of the house in the color of its picture
      h = u.h - (mark?.reduce((d, f) => Math.abs(f.top + f.drop - .9 - u.h) < 1.5 ? f.drop : d, 0) ?? 0); // as tall as its photograph shows it
    u.top = h; if (++busy % 40 === 0) yield; Up.by = base;
    const o = rings[0]; let cx = 0, cz = 0, ar = 0; const m = o.length / 2; for (let k = 0; k < m; k++) { cx += o[k * 2]; cz += o[k * 2 + 1]; const j = (k + 1) % m; ar += o[k * 2] * o[j * 2 + 1] - o[j * 2] * o[k * 2 + 1]; } cx /= m; cz /= m; ar = Math.abs(ar) / 2; const S = at(cx, cz), mine = own[b]; S.by = rims.by = base; S.grit = rims.grit = gritAt(cx + ox, cz + oz); if (mine) u.drawn = true; if (mine && !mine.roof) { u.walls.forEach(w => w[4] < 2 && solid.push([w[0] + ox, w[1] + oz, w[2] + ox, w[3] + oz])); continue; } if (mine) { S.poly(rings, mine.roof(h), 1 / 1.6, LAY.roof, white); }
    else { const wide = pub === 2 || ar > (pub ? 450 : 2600); S.poly(rings, h, 1 / 1.6, !wide && hash(b, 3) < .8 ? LAY.roof : LAY.plain, wide ? sheet[Math.floor(hash(b, 5) * 3)] : white); // halls and stadiums are not roofed in clay
      if (u.setback) {
        const [rise,...dm]=u.setback, top=h+rise*.1, r=dm.map(v=>v*.1);
        S.poly([r],top,.625,LAY.plain,white);
        for(let i=0;i<8;i+=2){
          const j=(i+2)%8, a=r[i], b=r[i+1], c=r[j], d=r[j+1];
          const len=Math.hypot(c-a,d-b);
          S.quad([a,h,b],[c,h,d],[c,top,d],[a,top,b],[(b-d)/len,0,(c-a)/len],
            0,0,len/3,rise/30,LAY.party,1,0,white);
        }
      } else if (n > 3 && ar > 70) { const roof = (x, z) => rings.every((r, k) => inside(r, x, z) === !k); // not over the court of a U
        if (hash(b, ui, 2) < .45 && roof(cx + 2.4, cz + 1.4)) tanks.push([cx + 2.4, h + .7, cz + 1.4, 0, 1]); if (hash(b, ui, 4) < .7 && roof(cx - 1.5, cz)) aer.push([cx - 1.5, h + 2.4, cz, hash(b, ui) * 6, 1]); } }
  // A low house standing by itself is seen from all sides, so none is a blank wall. Tanks and other round things have no windows.
  const alone = n < 2 && ar < 450 && m <= 12 && u.walls.every(w => w[4] < .1 && w[5] < 2);
  const STEEL = new THREE.Color('#b9bdb9');
  for (let [x0, z0, x1, z1, lo, kind] of u.walls) {
    if (pics.of && kind && lo > 4) lo -= 4; // the house next door may be lower than the map has it
    const len = Math.hypot(x1 - x0, z1 - z0); if (len < .04) continue;
    const dx = (x1 - x0) / len, dz = (z1 - z0) / len, nx = dz, nz = -dx, N = [nx, 0, nz], L = look(b, n, pub, part), hi = h, c = own_ ?? L.col;
    // from outside, left is the wall's end and right its start
    const q = (s, e, a, z, u0, v0, u1, v1, lay, vars = 1, col = c, off = 0, seed = L.seed) => S.quad([x1 - dx * s + nx * off, a, z1 - dz * s + nz * off], [x1 - dx * e + nx * off, a, z1 - dz * e + nz * off], [x1 - dx * e + nx * off, z, z1 - dz * e + nz * off], [x1 - dx * s + nx * off, z, z1 - dz * s + nz * off], N, u0, v0, u1, v1, lay, vars, seed, col, lay === LAY.party || off ? 0 : L.stuff);
    if (lo < 2) solid.push([x0 + ox, z0 + oz, x1 + ox, z1 + oz]); if (mine) continue;
    attachToWall(t.lanterns,x0,z0,dx,dz,len,u.base+lo,u.base+h); // not `base`: a later one in this loop hides it
    if (lo < .1 && !(pub === 2 && ar < 130 && m < 14)) t.walls.push([x0 + ox, z0 + oz, x1 + ox, z1 + oz, u.base + h, t.deck ? u.base : -Infinity, nx, nz]);
    const pics_ = mark && kind === 0 ? onSkin(mark, x1 + ox, z1 + oz, x0 + ox, z0 + oz) : [], footed = lo < .1 && !pics_.length;
    // the pavement before the wall, `s` metres from its left end
    const ground = s => t.street(x1 - dx * s + nx * .3, z1 - dz * s + nz * .3) - u.base, dark = c.clone().multiplyScalar(.82);
    // plain wall from under the pavement up to y
    const plinth = (s, e, y) => { const g = Math.min(ground(s), ground(e), ground((s + e) / 2)); if (g < y - .03) q(s, e, g - .3, y, 0, (g - .3) / 3, (e - s) / 3, y / 3, LAY.plain, 1, dark); };
    if (lo < .1 && !footed) { const g = Math.min(H(x0 + ox, z0 + oz), H(x1 + ox, z1 + oz), H((x0 + x1) / 2 + ox, (z0 + z1) / 2 + oz)) - u.base - .3; if (g < -.35) q(0, len, g, 0, 0, g / 3, len / 3, 0, LAY.plain, 1, dark); }
    if (!(pub === 2 && ar < 130 && m < 14) && lo < hi + .5) { // the parapet, also from behind
      const y = hi + (len < 1.7 || kind === 3 || hi - lo < 1 ? .9 : 1), T = .16, P = (s, o, a) => [x1 - dx * s - nx * o, a, z1 - dz * s - nz * o]; t.rims.push([x0, z0, x1, z1, nx, nz, u.base + hi, u.base + y]);
      rims.quad(P(len, T, hi), P(0, T, hi), P(0, T, y), P(len, T, y), [-nx, 0, -nz], 0, 0, len / 3, .33, LAY.plain, 1, 0, c); rims.quad(P(0, 0, y), P(len, 0, y), P(len, T, y), P(0, T, y), [0, 1, 0], 0, 0, len / 3, .1, LAY.plain, 1, 0, c.clone().lerp(white, .3));
    }
    if (pub === 2 && ar < 130 && m < 14) { const k = Math.max(1, Math.round(len / 2.4)), y = footed ? Math.min(ground(len / 2), hi - 1.6) : lo; if (footed) plinth(0, len, y); q(0, len, y, y + .5, 0, 0, len / 3, .15, LAY.plain, 1, STEEL); q(0, len, y + .5, hi - .4, 0, 0, k, 1, LAY.bay, 3, STEEL); q(0, len, hi - .4, hi + .15, 0, 0, len / 3, .15, LAY.plain, 1, STEEL, .12); continue; } // glass and steel, free-standing
    const show = (P, a, b) => {
      const [f,left,right]=P, angle=Math.atan2(nx,nz), scale=len/(right-left);
      const {windows,juts}=pics.quad(P[0], [x1, z1], [x0, z0], a, b, P[1], P[2], N, u.base);
      const runs=juts.length ? [] : balconies(f,left,right,a,b);
      if(!juts.length && !runs.length && !pub) runs.push(...repeatedBays(windows,left,right,scale));
      for(const [l,r,y] of runs){
        const s=((l+r)/2-left)*scale, w=(r-l)*scale, X=x1-dx*s,Z=z1-dz*s;
        const depth=Math.min(.94,w*.33), shape=[w,1,depth];
        slab.push([X,y,Z,angle,shape]);
        if(f.sheet===37 && Math.max(f.uv[0],f.uv[2])<=1081) glassy.push([X,y,Z,angle,shape]);
        else rail.push([X,y,Z,angle,shape,Math.max(1,Math.round(w/1.9))]);
        const chance=hash(X*10,y*10,Z*10);
        if(chance<.32) pots.push([X+nx*depth*.51,y+.11,Z+nz*depth*.51,angle,[.8,.8,.8],'#fff']);
        else if(chance<.48 && w>2) laundry.push([X,y,Z,angle,[1,1,depth]]);
        else if(chance>.89 && w>3) ac.push([X,y+.55,Z,angle,1]);
      }
      for(const [l,r,y] of juts){
        const w=(r-l)*scale, s=((l+r)/2-left)*scale, X=x1-dx*s,Z=z1-dz*s;
        if(w>2 && hash(X*10,y*10,Z*10)<.1) laundry.push([X,y,Z,angle,[1,1,Math.min(.78,w*.42)]]);
      }
      for(const [l,s,r,t] of windows){
        if(juts.some(([a,b,y,Y])=>a<r && b>l && s<Y+.15 && s>y-.45)) continue; // its foot is behind a balcony
        const u=((l+r)/2-left)*scale,w=(r-l)*scale,X=x1-dx*u,Z=z1-dz*u;
        const balcony=runs.some(([a,b,y])=>a<r && b>l && Math.abs(y-s)<.45);
        if(s>2.7 && !balcony && u>w/2+.1 && u<len-w/2-.1)
          sill.push([X,s,Z,angle,[w+.16,1,1]]);
        if(balcony && t-s>1.9 && hash(X*13,Z*11,s*10)<.22)
          awn.push([X,t+.08,Z,angle,[w+.25,.74,.83],hash(X,Z)<.5?'#787252':'#65796b']);
        if(s<1 && t>2.65 && w>1.6 && hash(X,Z)<.35)
          awn.push([X,t,Z,angle,[w,1,1],'#697967']);
        if(s>3 && w<1.6 && t-s>1.4 && hash(X,Z,s*10)<.24 &&
            u>w/2+.24 && u<len-w/2-.24 && !balcony)
          louver.push([X,s,Z,angle,[w,t-s,1]]);
      }
      if (Math.abs(b - P[0].top) < 1.2 && b > hi) pics.ledge(P[0], [x1, z1], [x0, z0], b, P[1], P[2], N, u.base); };
    const full = pics_.find(P => P[0].foot < .1 && P[0].top > Math.min(hi - 1.5, 5.5)), foot = pics_.find(P => P[0].foot < .1 && P !== full), upper = pics_.find(P => P[0].foot > .1); if (full) { show(full, lo, hi + .9); continue; }
    if (kind === 3) { if (footed) plinth(0, len, 0); q(0, len, lo, hi + .9, 0, lo / 5, len / 5, (hi + .9) / 5, LAY.party);
      if(hi-lo>5 && len>5){
        const seam=len*.18;
        q(seam,seam+.12,lo,hi+.9,0,0,.1,1,LAY.plain,1,c.clone().multiplyScalar(.64),.075);
        q(0,len,hi+.7,hi+.91,0,0,len/3,.1,LAY.plain,1,c.clone().multiplyScalar(.8),.09);
      }
      continue; }
    if (len < 1.7) { if (footed) plinth(0, len, 0); const top = upper ? Math.max(lo, 4.6) : hi + .9; if (top > lo) q(0, len, lo, top, 0, lo / 3, len / 3, top / 3, LAY.plain); if (upper) show(upper, top, hi + .9); continue; }
    const id = b + ui, street = kind === 0, bays = Math.max(1, Math.round(len / L.bay)), bw = len / bays; let base = lo, floors = 0;
    if (lo < .1) {
      ({ base, floors } = storeys(hi, footed ? (ground(len * .15) + ground(len / 2) + ground(len * .85)) / 3 : 0, STOREY));
      if (foot) {
        const top = Math.min(base, foot[0].cut); show(foot, 0, top);
        if (top < base - .05) { // a plain band over the shops, with the ledge the balconies stand on
          const P = (s, o, y) => [x1 - dx * s + nx * o, y, z1 - dz * s + nz * o], pale = c.clone().lerp(white, .25), e = .16, a = base - .24;
          q(0, len, top, base, 0, top / 3, len / 3, base / 3, LAY.plain);
          q(0, len, a, base, 0, 0, len / 3, .08, LAY.plain, 1, pale, e);
          S.quad(P(0, 0, a), P(len, 0, a), P(len, e, a), P(0, e, a), [0, -1, 0], 0, 0, len / 3, .1, LAY.plain, 1, 0, pale); S.quad(P(0, e, base), P(len, e, base), P(len, 0, base), P(0, 0, base), [0, 1, 0], 0, 0, len / 3, .1, LAY.plain, 1, 0, pale);
        }
      }
      else if (street) {
        const k = Math.max(1, Math.round(len / 4.3)), w = len / k;
        const near = realAt((x0+x1)/2+ox,(z0+z1)/2+oz);
        const tenants = pub ? new Map() : frontage(x1+ox,z1+oz,dx,dz,w,k,used);
        // Keep an entrance where possible. Do not cover a recorded shop.
        const entry = Array.from({length:k},(_,i)=>i).filter(i=>!tenants.has(i))
          .sort((a,b)=>Math.abs(a-k/2)-Math.abs(b-k/2))[0];
        for (let j=0;j<k;j++) {
          const X=x1-dx*(j+.5)*w, Z=z1-dz*(j+.5)*w, a=Math.atan2(nx,nz);
          const A=Math.round((X+ox)*10), B=Math.round((Z+oz)*10);
          const seed=Math.floor(hash(A,B,9)*16000);
          const y0=footed ? ground((j+.5)*w) : 0, bay=bayOf(base,y0);
          if(!bay) { plinth(j*w,(j+1)*w,base); continue; } // the pavement has climbed past it
          const top=bay.top, tall=top-y0;
          if(footed) plinth(j*w,(j+1)*w,y0);
          if(top<base) q(j*w,(j+1)*w,top,base,0,top/3,w/3,base/3,LAY.plain);
          const record=tenants.get(j), own=near[j-(k>>1)];
          const door = pub ? j===entry && len>8 : (!record && j===entry && (k>1 || hash(A,B,21)<.36));
          const closed = record ? record.type<0 && hash(A,B,23)<.45 : hash(A,B,22)<.42;
          const part=own ? own[0] : door || tall<3.1 || w<2.6 ? (L.old ? seed%5 : 5)
            : closed ? shutterPart(seed) : -1;
          if (use === INDUSTRY && !door && !own && w > 2.6 && hash(A, B, 22) < .4) { q(j*w,(j+1)*w,y0,top,0,0,1,1,LAY.shop+shutterPart(seed)); continue; } // gates
          if (pub && !door && !own) { q(j*w,(j+1)*w,y0,top,0,0,Math.max(1,Math.round(w/L.bay)),1,LAY.open(L.open),3,c,0,seed); continue; } // a public building has windows down to the street, not shops
          if (part>=0) {
            if(!own && closed && !door && w>3.5 && hi>7 && seed%33===0 &&
              t.street(X+nx*1.1,Z+nz*1.1)>H(X+ox+nx*1.1,Z+oz+nz*1.1)+.04){
              works.push([X,y0,Z,a,1]);
              solid.push([X+ox+nx*1.04-dx*1.45,Z+oz+nz*1.04-dz*1.45,
                X+ox+nx*1.04+dx*1.45,Z+oz+nz*1.04+dz*1.45]);
            }
            if(door && !own) (t.entries??=[]).push({x:X+ox,z:Z+oz,nx,nz,w,seed});
            q(j*w,(j+1)*w,y0,top,0,0,1,1,LAY.shop+part);
            continue;
          }
          // Unknown addresses get an unbranded display. Trade signs and
          // projecting crosses require a corresponding census record.
          const trade=record ? record.type<0 ? VACANT : record.type : unknown(seed);
          const room=hasDisplays() ? displayRoom(trade,record?.name,seed) : -1;
          const type=trade===25 && room>=0 && room<=3 ? 0 : trade;
          const code=schedule(type,room,seed);
          const U=Math.round(w*20), V=Math.round(tall*20); // whole numbers change nothing on the sheet: they tell the shader the size of the front, in 5 cm
          q(j*w,(j+1)*w,y0,top,U,V,U+1,V+1,LAY.store+type,code,c,0,roomSeed(trade===VACANT ? room : variantRoom(room,seed),seed));
          shutters.push([X,y0,Z,a,[w*.91,tall*.79,1]]);
          t.panes.push({x:X+ox,z:Z+oz,nx,nz,code,w,type,seed,room,door:doorCentre(type)}); // people stop to look in: company.js
          const awning=type!==5 && tall>4.25 && hash(A,B,47)<KINDS[type].awning;
          const label=record?.name;
          if (record && (label || KINDS[type].title) && !labels.has(label?.toUpperCase() || type)) {
            labels.add(label?.toUpperCase() || type);
            signs.push([X+nx*.026,y0+tall*.715,Z+nz*.026,a,w,label,type,seed,awning,code]);
          }
          if (type===5) crosses.push([X-dx*w*.37,y0+tall*.702,Z-dz*w*.37,a,.75,new THREE.Color(-code/16384,1,1)]);
          else if (awning) {
            awn.push([X+nx*.02,y0+tall*.655,Z+nz*.02,a,[w*.87,1,1],
              pick(['#89483e','#365448','#b29968','#3d5061','#d3c7b1','#673c3e'],hash(A,B,4))]);
          }
        }
      } else if (alone && len>2.6) { const y=footed ? Math.min(ground(len/2),base-2.2) : 0; if(footed) plinth(0,len,y); q(0,len,y,base,0,0,Math.max(1,Math.round(len/L.bay)),1,LAY.open(L.open),3); }
      else { if(footed) plinth(0,len,Math.min(0,base)); if(base>0) q(0,len,0,base,0,0,len/3.4,1,LAY.plain); }
    }
    if (street && lo < .1 && PLAQUES) (t.fronts ??= []).push({ x: x1, z: z1, dx, dz, nx, nz, len, y: u.base + base, top: u.base + hi, hood: u.hood });
    if (upper && hi > base + 1) { if (lo < .1) q(0, len, base - .14, base + .1, 0, 0, len / 3, .1, LAY.plain, 1, c.clone().lerp(white, .35), .12); show(upper, base, hi + .9); continue; }
    if (hi - base < 1) { q(0, len, base, hi + .9, 0, 0, len / 3, .3, LAY.plain); continue; }
    const fl = floors || Math.max(1, Math.round((hi - base) / STOREY)), fh = (hi - base) / fl, f0 = Math.round(base / STOREY);
    const plan = street && lo < .1 ? compose(b, len > 6 ? L : { ...L, trib: 0 }, bays, fl, L.period) : null;
    if (plan) for (const [a, e, f, g, open] of plan.rects) q(a * bw, e * bw, base + f * fh, base + g * fh, a, f0 + f, e, f0 + g, LAY.open(open), 3);
    else q(0, len, base, hi, 0, f0, bays, f0 + fl, kind === 1 ? LAY.court : LAY.open(L.open), 3);
    q(0, len, hi, hi + 1, 0, 0, len / 3, .33, LAY.plain);
    const yaw = Math.atan2(nx, nz), pale = c.clone().lerp(white, .35);
    if (street || kind === 2) { // the cornice: a face, and what is seen from below and above
      const old = street && L.old, e = old ? FRONTS?.eaves ?? .5 : .18; if (old && len > 2) for (let k = Math.round(len / .85), i = 0; i < k; i++) { const s = (i + .5) * len / k; corb.push([x1 - dx * s, hi - .12, z1 - dz * s, yaw, 1, '#' + pale.getHexString()]); } const y = hi - .12, Y = hi + .22, P = (s, o, a) => [x1 - dx * s + nx * o, a, z1 - dz * s + nz * o]; q(0, len, y, Y, 0, 0, len / 3, .1, LAY.plain, 1, pale, e); S.quad(P(0, 0, y), P(len, 0, y), P(len, e, y), P(0, e, y), [0, -1, 0], 0, 0, len / 3, .2, LAY.plain, 1, 0, pale); S.quad(P(0, e, Y), P(len, e, Y), P(len, 0, Y), P(0, 0, Y), [0, 1, 0], 0, 0, len / 3, .2, LAY.plain, 1, 0, pale);
      if (street && lo < .1) { q(0, len, base - .2, base + .12, 0, 0, len / 3, .1, LAY.plain, 1, pale, .16); S.quad(P(0, .16, base + .12), P(len, .16, base + .12), P(len, 0, base + .12), P(0, 0, base + .12), [0, 1, 0], 0, 0, len / 3, .1, LAY.plain, 1, 0, pale); }
    }
    if (street && L.crown !== 'f' && len > 3) { // what stands against the sky
      if (L.crown === 'b' || L.crown === 'g') for (let k = Math.max(1, Math.round(len / 1.2)), i = 0; i < k; i++) { const s = (i + .5) * len / k; urns.push([x1 - dx * s + nx * .12, hi + .2, z1 - dz * s + nz * .12, yaw, [len / k / 1.2, 1, 1], '#' + pale.getHexString()]); }
      if (L.crown === 'g') gables.push([(x0 + x1) / 2 + nx * .1, hi + .2, (z0 + z1) / 2 + nz * .1, yaw, [Math.min(len * .42, 6), 1, 1], '#' + c.getHexString()]);
      if (L.crown === 'm') { t.bays.push([(x0 + x1) / 2, u.base + hi, (z0 + z1) / 2, yaw + Math.PI, len, 1.3, 3]); const P = (s, o, a) => [x1 - dx * s + nx * o, a, z1 - dz * s + nz * o], sl = new THREE.Color('#5d6068'); S.quad(P(0, 0, hi + .2), P(len, 0, hi + .2), P(len, -1.3, hi + 3), P(0, -1.3, hi + 3), [nx * .9, .43, nz * .9], 0, 0, len / 1.4, 2, LAY.plain, 1, 0, sl, 2); for (let i = 0; i < bays; i++) { const s = (i + .5) * bw; dorm.push([x1 - dx * s - nx * .35, hi + .3, z1 - dz * s - nz * .35, yaw, 1, '#' + pale.getHexString()]); } }
    }
    if (!street || lo > .1) continue;
    const B = L.balc, light = '#' + pale.getHexString(), spot = (s, y, o = 0) => [x1 - dx * s + nx * o, y, z1 - dz * s + nz * o, yaw];
    // Along the floors, over the windows, at the corners and up the front: see fronts.js
    for (let f = 1; f < fl; f++) if (plan.courses || plan.slabs) trim.push([...spot(len / 2, base + f * fh), [len, plan.slabs ? .24 : .15, plan.slabs ? .05 : .1], plan.slabs ? '#c6c1b5' : light]);
    if (plan.quoins && len > 5) for (let f = 0; f < fl; f++) { quoins.push([...spot(0, base + f * fh), [1, fh, 1], light]); quoinsR.push([...spot(len, base + f * fh), [1, fh, 1], light]); }
    for (const j of plan.piers) trim.push([...spot(Math.min(len - .14, Math.max(.14, j * bw)), (base + hi) / 2), [.28, hi - base, L.open === 'g' ? .3 : .16], L.open === 'g' ? '#a5a9a9' : light]);
    plan.heads.forEach((on, f) => { if (on) for (let j = 0; j < bays; j++) if (!plan.glazed.includes(j)) heads.push([...spot((j + .5) * bw, base + f * fh + fh * (HEAD[L.open] ?? .93)), [Math.min(bw * .6, 2), 1, 1], light]); });
    const glazed = plan.glazed, tall = L.trib > 1 ? Math.min(L.trib, fl) : Math.max(1, fl - 1); // t: one glazed bay, over all floors but the last
    for (let f = 0; f < fl; f++) {
      const y = base + f * fh, put = (s, w, B, deep) => { if (w < .5) return; const X = x1 - dx * s, Z = z1 - dz * s, e = (B === 'i' || B === 'c' ? lerp(.8, .45, f / fl) : 1.05) * deep;
        // Plants sit inside the railing. Group them by household rather
        // than repeating a rectangular planter in every bay.
        const key = Math.round(s*10)+Math.round(x1*17+z1*31);
        if (street && w>1.3 && f<5 && deep===1 && 'icmr'.includes(B) && hash(b,key,f)<.31) {
          const side = hash(key,b,f)<.5 ? -1 : 1;
          const count = w>2 && hash(b,f,key)<.45 ? 2 : 1;
          for(let j=0;j<count;j++) {
            const shift=side*(w*.5-.34-j*.52);
            const size=.67+hash(b,key+j,17+f)*.5;
            pots.push([X+dx*shift+nx*e*.49,y+.105,Z+dz*shift+nz*e*.49,
              hash(key,j,f)*6.28,[size,size*(.85+.65*hash(f,key,j)),size],
              pick(['#fff9e4','#e8f4dc','#e4cda9'],hash(b+j,key,f+4))]);
          }
        }
        if (B === 'i' || B === 'c' || B === 'm') {
          if(w>2 && deep===1){
            const r=hash(X*10,y*10,Z*10);
            if(r<.055) laundry.push([X,y,Z,yaw,[.85+3*r,1,e],r<.027?'#cfddd7':'#fde2c4']);
            else if(r<.083) flag.push([X,y,Z,yaw,[.8+hash(key,f)*.36,1,e]]);
          }
          slab.push([X, y, Z, yaw, [w, 1, e]]); rail.push([X, y, Z, yaw, [w, 1, e], Math.max(1, Math.round(w / 1.9))]); }
        else if (B === 'u') { slab.push([X, y, Z, yaw, [w, 1, e]]); for (let k = Math.max(1, Math.round(w / 1.1)), i = 0; i < k; i++) { const t = ((i + .5) / k - .5) * w; urns.push([X - dx * t + nx * (e - .12), y + .1, Z - dz * t + nz * (e - .12), yaw, [w / k / 1.2, 1, 1], '#' + pale.getHexString()]); }
          for (const t of [.12 - w / 2, w / 2 - .12]) urns.push([X - dx * t + nx * (e - .12) / 2, y + .1, Z - dz * t + nz * (e - .12) / 2, yaw + Math.PI / 2, [(e - .12) / 1.2, 1, 1], '#' + pale.getHexString()]); }
        else if (B === 'r') { slab.push([X, y, Z, yaw, [w, 1, e]]); glassy.push([X, y, Z, yaw, [w, 1, e]]); }
        else balc.push([X, y, Z, yaw, [w, 1, 1.1], '#' + (L.stuff === 1 ? c : pale).getHexString()]);
        if (plan.canvas && 'Ssr'.includes(B)) for (let k = Math.max(1, Math.round(w / 3.4)), i = 0; i < k; i++) if (hash(b, f * 31 + i, Math.round(s)) < .33) { const v = w / k, u = ((i + .5) / k - .5) * w; blinds.push([X - dx * u, y + fh * .93, Z - dz * u, yaw, [v * .92, 1, 1], plan.canvas]); } };
      for (const bay of f < tall ? glazed : []) {
        const s = (bay + .5) * bw, w = Math.min(bw * .46, 1.7), e = 1, A = (t, o, a) => [x1 - dx * (s + t) + nx * o, a, z1 - dz * (s + t) + nz * o], Y = y + fh; { const m = A(0, 0, 0); t.bays.push([m[0], u.base + y, m[2], yaw, w * 2, e, fh]); } S.quad(A(-w, e, y), A(w, e, y), A(w, e, Y), A(-w, e, Y), N, 0, 0, 1, 1, LAY.bay, 3, L.seed + f, pale);
        S.quad(A(-w, 0, y), A(-w, e, y), A(-w, e, Y), A(-w, 0, Y), [dx, 0, dz], 0, 0, .33, 1, LAY.bay, 1, 0, pale); S.quad(A(w, e, y), A(w, 0, y), A(w, 0, Y), A(w, e, Y), [-dx, 0, -dz], 0, 0, .33, 1, LAY.bay, 1, 0, pale);
        if (!f) S.quad(A(-w, 0, y), A(w, 0, y), A(w, e, y), A(-w, e, y), [0, -1, 0], 0, 0, 1, .3, LAY.plain, 1, 0, pale); if (f === tall - 1) S.quad(A(-w, e, Y), A(w, e, Y), A(w, 0, Y), A(-w, 0, Y), [0, 1, 0], 0, 0, 1, .3, LAY.plain, 1, 0, pale);
      }
      for (const [a, e, k, deep] of plan.balconies[f]) {
        const one = e - a === 1 && k !== 'c' && k !== 'S' && k !== 'r';
        // a long one keeps clear of the neighbours and of a glazed bay
        if (one) put((a + .5) * bw, 'su'.includes(k) ? bw * .84 : Math.min(bw * .8, 2.2), k, deep);
        else { const l = a * bw + (a ? .15 : .25), r = e * bw - (e < bays ? .15 : .25); put((l + r) / 2, r - l, k, deep); }
      }
    }
  }
  }
  t.ledges = [...slab, ...balc]; t.tops = { tanks: [...tanks], dorm: [...dorm], gables: [...gables] };
  if (rims.i.length) { const m = new THREE.Mesh(rims.geo(), t.lit(kit.wall, true)); m.receiveShadow = true; t.own(m); t.parapets = m; }
  yield* plants.put(); pics.put(t); for (const s of cells.values()) { yield; const m = new THREE.Mesh(s.geo(), t.lit(kit.wall,true)); m.castShadow = m.receiveShadow = true; t.own(m); if (SHROUD) t.own(shroud(m)); }
  const lists = { works, flag, blinds, heads, trim, quoins, quoinsR, sill, laundry, ac, louver, pots, shutters, crosses, slab, corb, glassy, urns, gables, dorm, balc, tops, tanks, aer, awn }; for (const [k, l] of Object.entries(lists)) if (l.length) { t.many(kit[k], l); yield; }
  const runs = {}; rail.forEach(r => (runs[Math.min(12, r[5])] ??= []).push(r.slice(0, 5))); for (const [k, l] of Object.entries(runs)) { t.many(kit.rail(+k), l); yield; }
  yield* hangSigns(t,signs,night);
}
/** How high over the floor the openings end, as a share of the floor: the moulding goes above. */
const HEAD = WINDOWS.D ? {} : { D: .825, G: .85 };
/** What hangs on the houses: each thing once, to be copied to where it goes. */
function stock() {
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, ...o }), m = std(), K = { wall: facadeMaterial() };
  const strip = (a, b, w, o = 0) => { const g = new THREE.PlaneGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < 4; i++) { const r = p.getX(i) > 0 ? b : a; p.setXYZ(i, r[0], p.getY(i) > 0 ? 1.08 : .08, r[1]); g.attributes.uv.setX(i, g.attributes.uv.getX(i) * w); } g.computeVertexNormals(); return g; };
  const rm = new THREE.MeshStandardMaterial({ map: tex(railing()), alphaTest: 0, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .85, envMapIntensity: .5 }); rm.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', '{ float a=texture2D(map,vMapUv).a; diffuseColor=vec4(.035,.034,.032,min(1.,a*2.1)); }'); };
  const pot = tint(new THREE.CylinderGeometry(.165,.113,.31,7).translate(0,.155,0),'#a35437');
  const leaves = Array.from({length:6},(_,i) => {
    const a=i*2.4;
    return ball(.16,0,0,0,i%2?'#697f38':'#41592a',.67,1.65,.73,5)
      .rotateZ(.27+i*.16).translate(-.105,.59-i*.027,0).rotateY(a);
  });
  K.pots = [merge([pot,...leaves]),m,{far:105,cell:90,shadow:false}];
  const close={far:78,cell:75,shadow:false};
  K.laundry=[merge([box(1.72,.025,.025,0,1.14,.84,'#554f46'),
    ...['#b4c6cf','#f4e8d8','#9e7561'].map((col,i)=>box(.46,.52+i*.08,.03,(i-1)*.52,.88-i*.04,.84,col))]),m,close];
  K.ac=[merge([box(.81,.55,.36,0,0,.18,'#dad8cd'),
    ...Array.from({length:8},(_,i)=>box(.47,.025,.017,-.09,.18-i*.052,.37,'#696a65'))]),m,close];
  K.sill=[merge([box(1,.09,.19,0,-.045,.08,'#e5dbca'),
    box(.94,.055,.12,0,-.116,.05,'#b3a68f')]),m,{cell:70,far:65}];
  K.louver=[merge([-1,1].flatMap(side=>[box(.14,1,.08,.57*side,.5,.04,'#555d4e'),
    ...Array.from({length:10},(_,i)=>box(.14,.02,.026,.57*side,.05+i*.1,.09,'#888879'))])),m,close];
  // Mouldings: seen from the street below, gone before they are thinner than a pixel.
  const mould = { far: SPARE ? 60 : 125, cell: 130, shadow: false };
  K.trim = [box(1, 1, 1, 0, 0, .5, '#fff'), m, { ...mould, far: SPARE ? 110 : 220 }];
  K.heads = [merge([box(1, .08, .22, 0, .1, .11, '#fff'), box(.94, .1, .13, 0, .02, .065, '#f1f1f1'), ...[-1, 1].map(k => box(.07, .2, .11, k * .43, -.12, .055, '#eee'))]), m, mould];
  const stones = side => [merge(Array.from({ length: 6 }, (_, i) => box(i % 2 ? .34 : .52, 1 / 6 - .012, .045, side * (i % 2 ? .17 : .26), (i + .5) / 6, .022, '#fff'))), m, mould]; K.quoins = stones(1); K.quoinsR = stones(-1);
  K.slab = [merge([box(1, .13, 1, 0, .04, .5, '#e6dfd0'), box(.94, .1, .7, 0, -.07, .35, '#cfc6b4')]), m, { far: 260, cell: 100 }];
  K.corb = [merge([box(.17, .2, .42, 0, -.1, .21, '#fff'), box(.17, .22, .24, 0, -.3, .12, '#fff')]), m, { far: 120, shadow: false }];
  K.glassy = [merge([box(1, .92, .02, 0, .55, .96, '#c9d3d3'), box(.01, .92, .95, -.495, .55, .5, '#c9d3d3'), box(.01, .92, .95, .495, .55, .5, '#c9d3d3'), box(1, .05, .06, 0, 1.04, .96, '#8d9294')]), std({ roughness: .25, metalness: .2 }), { far: 260 }];
  { const post = [-.45, -.15, .15, .45].map(x => tint(new THREE.CylinderGeometry(.05, .075, .6, 6).translate(x, .42, 0), '#fff')); K.urns = [merge([...post, box(1.2, .12, .24, 0, .78, 0, '#fff'), box(1.2, .12, .24, 0, .08, 0, '#fff')]), m, { far: 280, cell: 100 }]; }
  { const sh = new THREE.Shape(); sh.moveTo(-.5, 0); sh.lineTo(-.5, .9); sh.quadraticCurveTo(-.3, 1, -.24, 1.6); sh.quadraticCurveTo(0, 2.9, .24, 1.6); sh.quadraticCurveTo(.3, 1, .5, .9); sh.lineTo(.5, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: .35, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -.2); K.gables = [tint(g, '#fff'), m, { far: 420 }]; }
  K.dorm = [merge([box(1.5, 2.1, 1.5, 0, 1.05, -.4, '#fff'), box(1, 1.45, .04, 0, 1.05, .36, '#20272c'), box(.06, 1.45, .06, 0, 1.05, .37, '#eee'), tint(new THREE.CylinderGeometry(.85, .85, 1.7, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, .45, 1).translate(0, 2.1, -.4), '#5d6068')]), m, { far: 300 }];
  K.balc = [merge([box(1, .16, 1, 0, .02, .5, '#ddd'), box(1, .85, .08, 0, .5, .96, '#fff'), ...[-.48, .48].flatMap(x => [box(.03, .85, .95, x, .5, .5, '#eee'), box(.05, .04, .95, x, 1.05, .5, '#777')]), box(1, .04, .1, 0, 1.05, .96, '#777')]), m, { far: 330 }];
  K.tops = [box(1, 1, 1), m, { far: 500 }];
  K.tanks = [tint(new THREE.CylinderGeometry(.75, .75, 1.4, 12), '#b9b4a6'), m, { far: 260 }];
  K.aer = [merge([rod([0, -2.4, 0], [0, 1.6, 0], .03, '#777', .03, 4), ...[-.6, -.3, 0, .3, .6].map(x => box(.02, .02, .7 - Math.abs(x) * .4, x, 1.4, 0, '#888')), box(1.4, .03, .03, 0, 1.4, 0, '#888')]), m, { far: 200, shadow: false }];
  K.shutters = [merge([
    box(1,.042,.19,0,.98,.08,'#505350'),
    box(1,.018,.23,0,.958,.10,'#b3b0a7'),
    box(1,.052,.23,0,.03,.095,'#887f73'),
    ...[-1,1].flatMap(s => [
      box(.024,1,.115,s*.485,.5,.05,'#393c3a'),
      box(.006,1,.04,s*.476,.5,.12,'#afa99c')
    ])
  ]), std({roughness:.48,metalness:.25}), { far: 68, cell: 80 }];
  // Projecting pharmacy signs are visible along the street in either direction.
  K.crosses = [merge([
    box(.08,.09,.55,0,0,.265,'#252f2c'),
    box(.145,.75,.27,0,0,.8,'#143625'), box(.145,.27,.75,0,0,.8,'#143625'),
    ...[-1,1].flatMap(s => [
      box(.012,.67,.19,.076*s,0,.8,'#31fa81'),
      box(.012,.19,.67,.076*s,0,.8,'#31fa81')
    ])
  ]), std({ emissive: '#000000' }), { far: 145 }];
  K.crosses[1].onBeforeCompile = shader => {
    shader.uniforms.uCityHour=cityHour;
    shader.vertexShader=hoursGLSL+'varying float vDuty;\n'+shader.vertexShader.replace(
      '#include <color_vertex>', 'vColor.rgb=color.rgb; vDuty=openFor(-floor(instanceColor.r*16384.+.5));');
    shader.fragmentShader='varying float vDuty;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'diffuseColor.rgb*=mix(.23,1.,vDuty); totalEmissiveRadiance+=diffuseColor.rgb*smoothstep(.5,.8,diffuseColor.g)*1.15*vDuty;');
  };
  const fabric = std({ side: THREE.DoubleSide });
  fabric.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float vStripe;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvStripe=position.x*11.;');
    shader.fragmentShader = 'varying float vStripe;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      float ww = min(.22, fwidth(vStripe));
      float stripe=1.-smoothstep(.15-ww,.15+ww,abs(fract(vStripe)-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.69,.54),mix(stripe,.3,smoothstep(.15,.55,fwidth(vStripe)))*.84);`);
  };
  K.awn = [merge([
    tint(new THREE.PlaneGeometry(1,1.25).rotateX(-1.05).translate(0,-.3,.55),'#fff'),
    box(1,.2,.02,0,-.7,1.08,'#ede7d3'),
    box(1,.04,.055,0,-.615,1.075,'#666')
  ]), fabric, { far: 175 }];
  // Awnings over the balconies of flats: plain canvas, let down as far as the railing lets the eye in.
  K.blinds = [merge([tint(new THREE.PlaneGeometry(1, 1.62).rotateX(-.66).translate(0, -.64, .52), '#fff'), box(1, .14, .02, 0, -1.33, 1.02, '#e4e4e4'), box(1, .05, .06, 0, 0, .03, '#ccc')]), std({ side: THREE.DoubleSide }), { far: 200, shadow: false }];
  const rails = {}; K.rail = k => rails[k] ??= [merge([strip([-.5, .97], [.5, .97], 1.3 * k), strip([-.5, 0], [-.5, .97], .5), strip([.5, .97], [.5, 0], .5)]), rm, { far: 190, shadow: false }];
  siteDetails(K,std);
  K.laundry[1]=cloth(std());
  cloth(K.awn[1]); cloth(K.blinds[1]);
  return K;
}
