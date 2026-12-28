import * as THREE from 'three';
import { wet, noiseGLSL } from '../sky/weather.js';
/* The sand of the beaches: trodden and dry above, smooth and dark where the sea has just been, and the last of each wave running up it.
   The sea itself is a flat plane; everything here goes by how high the sand lies over it. */
export const SEA = .3;
/** How far up the sand the water stands just now, in metres over the sea. It differs from place to place, so that no wave comes in all along the shore at once.
    It keeps time with the surf (surfAt in water.js): a breaker reaches the sand as the water there stands highest. */
const SWASH = `float swash(vec2 p,float t){ float a=t*.628319+n2(p*.016)*6.5+n2(p*.07+3.)*.7, s=.5+.5*sin(a); return .02+.13*s*s*(.55+.6*n2(p*.05+floor(a/6.2832+.25)*7.3))+.018*n2(p*.8); }`;
/** Wants vW, the place on the ground, and vH, its height. */
export function trodden(q) {
  Object.assign(q.uniforms, wet);
  q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; varying float vH;')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\nvW=position.xz+modelMatrix[3].xz; vH=position.y+modelMatrix[3].y;');
  q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
    varying vec2 vW; varying float vH; uniform float uWet,uTime; float sDamp,sFilm,sFoam,sMix;
    ${noiseGLSL}${SWASH}`)
    // two prints of the same scan, turned and of different sizes, so that no repeat shows
    .replace('#include <map_fragment>', `{ float up=vH-${SEA.toFixed(2)}, line=swash(vW,uTime), w=max(fwidth(up),.002);
      sMix=smoothstep(.35,.65,n2(vW*.17)*.65+n2(vW*.71+4.)*.35);
      vec3 c=mix(texture2D(map,vMapUv).rgb,texture2D(map,mat2(.8,.6,-.6,.8)*vMapUv*.61+.37).rgb,sMix);
      c=pow(c,vec3(.78))*vec3(1.13,1.12,1.14);
      c*=.86+.2*n2(vW*.045)+.1*n2(vW*.33+8.);
      sDamp=max(1.-smoothstep(.16,.34,up+(n2(vW*.11)-.5)*.1+(n2(vW*.9)-.5)*.03),uWet*.8);
      sFilm=1.-smoothstep(line-w,line+w,up);
      // the lip of the wave, and the lace it leaves behind it
      float lace=n2(vW*3.1+uTime*.12)*.6+n2(vW*8.3-uTime*.2)*.4, behind=(line-up)/max(line,.02);
      sFoam=sFilm*max(1.-smoothstep(.0,.02+w,line-up),smoothstep(.5,.62,lace)*(1.-smoothstep(.1,1.1,behind))*.75);
      c*=mix(vec3(1.),vec3(.5,.47,.44),sDamp);
      c=mix(c,c*vec3(.55,.8,.84)+vec3(.0,.03,.04),sFilm*smoothstep(.0,.1,line-up));
      diffuseColor.rgb*=mix(c,vec3(.86,.89,.9),sFoam); }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(mix(roughness,.42,sDamp),.09,sFilm),.7,sFoam);')
    .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(/mapN\.xy \*= normalScale;/, `
      { vec2 b=texture2D(normalMap,mat2(.8,.6,-.6,.8)*vNormalMapUv*.61+.37).xy*2.-1.; mapN.xy=mix(mapN.xy,mat2(.8,-.6,.6,.8)*b,sMix); }
      mapN.xy*=normalScale*(1.-.8*smoothstep(.3,1.,sDamp*(1.-uWet)))*(1.-.9*sFilm);`));
}
