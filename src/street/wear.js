import { drawTracks } from './roadFields.js';
import { canvas } from '../shared/util.js';
import { TILE } from '../shared/land.js';
import { masked } from '../render/tileMask.js';

// Rasterize the same signed lane offsets used by traffic. One byte per texel
// shared by asphalt and paint, with a soft shoulder either side of each tire.
export function laneWear(tile, high, tracks) {
  const size = high ? 1024 : 512;
  const data = tracks ?? drawTracks(canvas,size,tile.W.edges.filter(e=>!e[8]));
  return masked(tile, data, size, 'uTracks', 'uOrigin');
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
