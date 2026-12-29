/* Where the stalls of the street market stand: a row on either side of the planes along the north pavement of Avinguda de la Platja. */
export const SHELTER = [5724.8, -4827], TREES = [[5674.6, -4865], [5693.4, -4855.7], [5711, -4845.2], [5727.8, -4832.7], [5744.4, -4820.8]];
const PITCH = 5.1, OFF = [-3.7, 3.3]; // metres from the line of trees, towards the road and towards the grass
/** [x, z, yaw], each with its front to the aisle between the rows. */
export const STALLS = OFF.flatMap(off => { const out = []; let rest = 2.5; for (let i = 1; i < TREES.length; i++) { const [a, b] = [TREES[i - 1], TREES[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; for (; rest < l; rest += PITCH) out.push([a[0] + dx * rest + dz * off, a[1] + dz * rest - dx * off, off < 0 ? Math.atan2(dz, -dx) : Math.atan2(-dz, dx)]); rest -= l; } return out; });
