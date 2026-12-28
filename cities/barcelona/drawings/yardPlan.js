/* What stands on the open ground round the three chimneys: the walls of the empty field beside them and the switchyard behind. Traced from the ICGC
   orthophoto; heights, and the gaps left in the walls to walk through, are estimates. */
/** Each wall: its corners, and its height. */
export const WALLED = [
  [[[6000, -4899], [6069, -4857], [6139, -4814]], 2.3], [[[6144, -4811], [6241, -4751], [6212, -4704]], 2.3], [[[6209, -4696], [6211, -4681], [6190, -4646], [6118, -4555]], 2.3],
  [[[6112, -4988], [6120, -4986], [6176, -5044], [6187, -5068], [6137, -5106], [6109, -5102], [6073, -5047]], 2.6]];
/** The switchyard's own axes: a corner, and the way its rows run. */
export const YARD = { x: 6131, z: -5047, yaw: .748, l: 48, w: 44, ring: WALLED[3][0] };
export const YARD_WALLS = WALLED.flatMap(([p]) => p.slice(1).map((q, i) => [...p[i], ...q]));
