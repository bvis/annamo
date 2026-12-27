/* Sizes and cuts that need no graphics, so the tests can check them. Metres. */
// ---- the helmet, from the joint at the base of the skull; ahead is -z
export const SKULL = [0, .115, -.012], SHELL = [.121, .141, .146]; const C = SKULL, R = SHELL, BROW = .152, EDGE = .002;
const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** How far down the shell reaches, going round from the face (0) to the neck (pi). */
export const edge = a => BROW + (EDGE - BROW) * ease((Math.abs(a) - .82) / .5);
/** A point of the shell: round it by a, and k of the way from the crown (0) to its edge (1); size 1 is the outside. */
export function shell(a, k, size = 1) {
  const y0 = edge(a), end = y0 > C[1] ? Math.acos((y0 - C[1]) / R[1]) : Math.PI / 2 + (C[1] - y0) / R[1], t = end * k;
  let y, r; if (t <= Math.PI / 2) { y = Math.cos(t); r = Math.sin(t); } else { y = Math.PI / 2 - t; r = 1 - .1 * (t - Math.PI / 2) ** 2; }
  return [C[0] + Math.sin(a) * r * R[0] * size, C[1] + y * R[1] * (t <= Math.PI / 2 ? size : 1), C[2] - Math.cos(a) * r * R[2] * size];
}
// ---- the mirrors of the Fiat, from the middle of the car on the ground
export const MIRROR = { at: [.668, .958, -.53], turn: .2, r: .052 };
