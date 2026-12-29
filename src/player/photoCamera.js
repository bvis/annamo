/* The free camera of photo mode: where it is, where it looks and through which lens. Numbers only, so that it can be tested. */
import { clamp } from '../shared/numbers.js';
import { sensor } from '../shared/lens.js';

export const LENS = { min: 14, max: 200 }; // focal lengths, in mm
export const CEILING = 2000, FOOT = .25; // metres: as high as it flies, and as near as it comes to the ground

export const fovOf = (focal, aspect) => 2 * Math.atan(sensor(aspect) / 2 / focal) * 180 / Math.PI;
export const focalOf = (fov, aspect) => sensor(aspect) / 2 / Math.tan(fov * Math.PI / 360);

export function makePhotoCamera() {
  const c = {
    x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, focal: 28,
    /** Starts where a camera at `p`, looking along `d`, with `fov` degrees of view, is now. */
    start(p, d, fov, aspect) {
      Object.assign(c, { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(d.x, -d.z), pitch: Math.asin(clamp(d.y, -1, 1)), roll: 0 });
      c.focal = clamp(focalOf(fov, aspect), LENS.min, LENS.max);
    },
    turn(yaw, pitch) {
      c.yaw += yaw;
      c.pitch = clamp(c.pitch + pitch, -1.55, 1.55);
    },
    zoom(factor) { c.focal = clamp(c.focal * factor, LENS.min, LENS.max); },
    /** Moves `ahead`, `side` and `up`, each from -1 to 1, for `dt` seconds. `floor(x, z, y)` is the ground there.
        Faster the higher it is, so that the city can be crossed. */
    move(dt, { ahead = 0, side = 0, up = 0, fast = false }, floor) {
      const high = Math.max(0, c.y - floor(c.x, c.z, c.y));
      const d = dt * 5 * (1 + high / 30) * (fast ? 4 : 1), s = Math.sin(c.yaw), k = Math.cos(c.yaw);
      c.x += (s * ahead + k * side) * d;
      c.z += (-k * ahead + s * side) * d;
      c.y += up * d;
      c.y = clamp(c.y, floor(c.x, c.z, c.y) + FOOT, CEILING);
    },
    /** Straight forwards or back along the line of sight, by `metres`. */
    dolly(metres, floor) {
      const level = Math.cos(c.pitch) * metres;
      c.x += Math.sin(c.yaw) * level;
      c.z -= Math.cos(c.yaw) * level;
      c.y = clamp(c.y + Math.sin(c.pitch) * metres, floor(c.x, c.z, c.y) + FOOT, CEILING);
    },
    /** Puts a three.js camera where this one is. */
    apply(cam) {
      cam.position.set(c.x, c.y, c.z);
      cam.up.set(0, 1, 0);
      const level = Math.cos(c.pitch);
      cam.lookAt(c.x + Math.sin(c.yaw) * level, c.y + Math.sin(c.pitch), c.z - Math.cos(c.yaw) * level);
      cam.rotateZ(c.roll);
      cam.fov = fovOf(c.focal, cam.aspect);
      cam.near = .2;
      cam.updateProjectionMatrix();
    }
  };
  return c;
}
