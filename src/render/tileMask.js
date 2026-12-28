import { THREE } from '../shared/util.js';
import { brings, brought } from './warm.js';
/* Pictures that lie over one whole tile, a byte a dot: where wheels run, what trees keep dry, how far lamps reach. */
/** The picture as a texture. It goes when the tile goes, and with it the materials put into `made`. */
export function tileMask(tile, data, size, made) {
  const texture = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  tile.group.addEventListener('removed', () => {
    texture.dispose();
    for (const m of made.values()) m.dispose();
  });
  return texture;
}
/** Gives copies of materials the picture as the uniform `picture`, and the tile's corner as `corner`. Their shaders already read both. */
export function masked(tile, data, size, picture, corner) {
  const made = [], texture = tileMask(tile, data, size, made);
  return base => {
    const m = brings(base.clone(), texture, ...brought(base));
    made.push(m);
    m.customProgramCacheKey = base.customProgramCacheKey;
    m.onBeforeCompile = shader => {
      base.onBeforeCompile(shader);
      shader.uniforms[picture] = { value: texture };
      shader.uniforms[corner] = { value: new THREE.Vector2(tile.ox, tile.oz) };
    };
    return m;
  };
}
