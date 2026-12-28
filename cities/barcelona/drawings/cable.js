import { SEBASTIA, JAUME, MIRAMAR } from './skylinePlan.js';
/* The line of the port cable car, without graphics: distances run in metres from Sant Sebastià to Miramar. */
export const ROPE = 4.4, ROPES = [66, 97.6, 60]; // how far the two ropes are from the middle; their height at each support, the last one above the sea
const SAG = 17, far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const cable = { mid: far(SEBASTIA, JAUME), length: far(SEBASTIA, MIRAMAR) };
/** Height of the ropes `d` metres down the line. */
export const rope = (d, y) => { const { mid, length } = cable, on = d < mid, t = on ? d / mid : (d - mid) / (length - mid), a = y[on ? 0 : 1], b = y[on ? 1 : 2]; return a + (b - a) * t - SAG * 4 * t * (1 - t); };
/** How far along (0 to 1) a cabin is after `t` seconds: about 17 km/h, slower at both ends, a minute's stop. The other one is always at the opposite place. */
export const trip = t => { const go = cable.length / 4.4, stop = 60, k = t % (2 * (go + stop)), p = Math.min(1, Math.max(0, k < go + stop ? k / go : 1 - (k - go - stop) / go)); return p - .04 * Math.sin(p * 2 * Math.PI); };
