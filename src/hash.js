// Fixed chance: the same house always draws the same lot.
export const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 61); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
const loose = s => { s = Math.sin(s) * 43758.5453; return s - Math.floor(s); };
/** Fixed chance for places between the whole numbers, where hash() would cut off the rest. */
export const noise = (a, b = 0, c = 0) => loose(a * 127.1 + b * 311.7 + c * 74.7);
/** The same for the k-th property of the i-th thing. */
export const trait = (i, k) => loose(i * 12.9898 + k * 78.233);
