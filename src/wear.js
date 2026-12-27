import { drawTracks } from './roadFields.js';
import { THREE, canvas } from './util.js';
import { TILE } from './land.js';
import { brings } from './warm.js';

// Rasterize the same signed lane offsets used by traffic. One byte per texel
// shared by asphalt and paint, with a soft shoulder either side of each tire.
export function laneWear(tile, high, tracks) {
  const size = high ? 1024 : 512;
  const data = tracks ?? drawTracks(canvas,size,tile.W.edges.filter(e=>!e[8]));
  const texture = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const instances = [];
  tile.group.addEventListener('removed', () => {
    texture.dispose();
    for (const m of instances) m.dispose();
  });
  return base => {
    const m = brings(base.clone(), texture);
    instances.push(m);
    m.customProgramCacheKey = base.customProgramCacheKey;
    m.onBeforeCompile = shader => {
      base.onBeforeCompile(shader);
      shader.uniforms.uTracks = { value: texture };
      shader.uniforms.uOrigin = { value: new THREE.Vector2(tile.ox, tile.oz) };
    };
    return m;
  };
}

export const tracksGLSL = `
uniform sampler2D uTracks;
uniform vec2 uOrigin;
float tracks() {
  vec2 p = (vW - uOrigin) / ${TILE.toFixed(1)};
  float edge = min(min(p.x,p.y),min(1.-p.x,1.-p.y));
  return texture2D(uTracks,p).r * smoothstep(0.,.006,edge)
       * (1.-smoothstep(.2,.8,length(fwidth(vW))));
}
`;
