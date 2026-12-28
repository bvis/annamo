import { TRAIN } from './service.js';

/* The measures of a car. It lies along x with its middle at 0; `d` is the side, 1 or -1. */
export const W = TRAIN.wide / 2, TOP = 2.2, LOW = -.34, HEAD = 1.94, RAIL = -1.05, PI = Math.PI;
const WALL = .11, HALF = TRAIN.car / 2;
/** Where a car's body, the body behind the cab's nose, the inner end wall and the cab's wall stand. */
export const END = HALF - .25, BODY = HALF - .62, PORTAL = HALF - .5, CAB = 7.22;
/** The middles of the windows, each with a bench below, and how wide a seat is. */
export const BAYS = [-4.3, 0, 4.3], SEAT = .6;

/** Half the width at a height: widest at the waist, a little less at floor and roof. */
export const waist = y => W - .048 * (y - .75) ** 2;
export const inner = y => waist(y) - WALL;
/** The round of the roof, as [z, y], from its edge at 0 to its middle at a quarter turn. */
export const roofed = a => [waist(TOP) * Math.cos(a) ** .72, TOP + (TRAIN.high - TOP) * Math.sin(a) ** .9];
/** The point a share `t` of the way along a list of points. */
export function along(list, t) {
  const v = t * (list.length - 1), i = Math.min(list.length - 2, Math.floor(v)), f = v - i;
  return list[i].map((p, k) => p + (list[i + 1][k] - p) * f);
}
/** Doors and windows from one end to the other. `c0` and `c1` bound its piece of the side outside, `i0` and `i1` that of the lining. */
export function openings(coat, nose) {
  const door = TRAIN.door / 2, { window } = coat, small = coat.ends ? [1, -1].filter(e => e !== nose) : [];
  const pane = (x, half, out, within) => ({ ...window, x, x0: x - half, x1: x + half, c0: x - out, c1: x + out, i0: x - within, i1: x + within });
  return [
    ...TRAIN.doors.map(x => ({ x, x0: x - door, x1: x + door, c0: x - door, c1: x + door, i0: x - door, i1: x + door, y0: 0, y1: HEAD, r: .02, door: true })),
    ...BAYS.map(x => pane(x, window.half, 1.02, .9)),
    ...small.map(e => pane(e * 7.7, .28, .4, .4))
  ].sort((p, q) => p.x - q.x);
}
/** Whether a wheelchair (beside the cab) or bicycles (in the middle of the train) go where a bench would be. */
export const isFree = (nose, x, d) => d < 0 && x === (nose ? nose * 4.3 : 0);
