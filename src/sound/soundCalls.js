import { rnd } from './synth.js';
/* Sounds that begin and end by themselves. Each takes the synth that plays it. */

/* ---- the sky and the hills ---- */
/** Rolling thunder after a lightning flash; above 1 it struck close by. */
export function thunder(s, v = .6) {
  if (s.silent()) return;
  const d = s.place(rnd(-.7, .7), s.out), t = s.now, dur = rnd(2.8, 4.4);
  const roll = s.c.createBufferSource(), low = s.filter('lowpass', 180, .7), g = s.c.createGain();
  roll.buffer = s.noise; roll.loop = true;
  low.frequency.setValueAtTime(190 + v * 150, t); low.frequency.exponentialRampToValueAtTime(48, t + dur);
  g.gain.setValueAtTime(.0001, t);
  for (const [much, at] of [[.5, .18], [.22, .75], [.4, 1.25]]) g.gain.linearRampToValueAtTime(much * v, t + at);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  roll.connect(low).connect(g).connect(d); roll.start(t, Math.random() * 2, dur + .1);
  if (v <= 1) return;
  // Close by, the air tears first and the boom follows.
  const near = v - 1;
  for (let i = 0; i < 7; i++) s.puff(rnd(900, 3400), .6, rnd(.05, .16), 1.1 * near * rnd(.4, 1), d, i * rnd(.02, .07));
  s.puff(1500, .4, .5, 1.2 * near, d, .1); s.ping(74, 1.5, .5 * near, 'sine', 30, d, .12); s.puff(140, .5, 2.2, 2.2 * near, d, .16);
}
/** One blank shot of a gun over the roofs, and what the hills give back. */
export function gun(s, v) {
  if (s.silent()) return;
  const d = s.place(rnd(-.3, .3), s.out);
  s.ping(82, .9, .5 * v, 'sine', 30, d); s.puff(210, .6, .5, .9 * v, d); s.puff(120, .5, 1.8, .5 * v, d, .35);
}

/* ---- now and then in the street ---- */
/** Crickets of parks and hillsides at night. */
export function cricket(s, v = 1) { const d = s.place(rnd(-.85, .85)), f = rnd(4300, 4780), n = rnd(3, 6) | 0; for (let i = 0; i < n; i++) s.ping(f, .032, .0075 * v, 'sine', f * .995, d, i * .055); }
/** Glasses at the café tables. */
export function clink(s) { const d = s.place(rnd(-.6, .6)); s.ping(rnd(2600, 4200), .25, .018, 'sine', 2600, d); s.ping(rnd(4600, 5600), .15, .01, 'sine', 4600, d, .01); }
/** One far off, ten strokes that swell and fade. */
export function siren(s) { const d = s.place(rnd(-.7, .7)); for (let i = 0; i < 10; i++) s.ping(i % 2 ? 620 : 830, .5, .006 + .005 * Math.sin(i / 9 * Math.PI), 'triangle', i % 2 ? 615 : 825, d, i * .5); }
const PARTIALS = [[1, 1, 4], [2.01, .5, 2.6], [2.42, .45, 2], [3.02, .25, 1.4], [.5, .5, 5]]; // of a church bell: pitch, loudness, length
export function churchBells(s, v) {
  const d = s.place(0);
  for (let i = 0; i < 4; i++) for (const [k, a, l] of PARTIALS) { const f = (i % 2 ? 262 : 330) * k; s.ping(f, l, .05 * v * a, 'sine', f, d, i * 1.5); }
}

/* ---- the rider's own ---- */
export function bell(s) { for (const k of [1, 1.26, 2.01]) s.ping(430 * k, .32, .07 / k, 'square', 428 * k); }
export function thud(s, v) { s.ping(110, .16, .3 * v, 'sine', 45); }
/** A foot of the giant lizard, `v` from 0 to 1. */
export function stomp(s, v) { s.ping(62, .34, .34 * v, 'sine', 27); s.puff(150, .7, .22, .5 * v, s.out); s.puff(900, .8, .09, .05 * v, s.out, .02); }
/** Its roar: rises for a moment, then falls apart into a growl. */
export function roar(s) {
  for (const [f, to, v] of [[118, 210, .05], [177, 300, .03], [236, 418, .02]]) s.ping(f, .5, v, 'sawtooth', to);
  for (const [f, to, v] of [[205, 58, .11], [308, 81, .06], [97, 41, .13]]) s.ping(f, 1.7, v, 'sawtooth', to, s.out, .28);
  for (let i = 0; i < 9; i++) s.puff(rnd(260, 620) * (1 - i * .05), 1.1, .3, .34 * (1 - i * .08), s.out, .22 + i * .13);
  s.puff(170, .6, 1.9, .5, s.out, .2);
}
export function honk(s) { s.ping(415, .35, .05, 'sawtooth', 410); s.ping(523, .35, .04, 'sawtooth', 518); }
export function click(s) { s.ping(900, .05, .08, 'triangle'); }
/** The glider's instrument in rising air. */
export function vario(s, climb) { s.ping(650 + Math.min(climb, 4) * 130, .095, .028); }
/** Aranya's lines: how many fly out, or 0 when they are let go. */
export function line(s, n) {
  if (!n) return s.puff(700, 1.2, .12, .12, s.out);
  for (let i = 0; i < n; i++) { s.puff(3100, 2.5, .1, .4, s.out, i * .03); s.puff(1300, 1.5, .16, .22, s.out, .05 + i * .03); }
}

/* ---- from others, heard from where they are ---- */
const STROKES = { angry: [[0, .16], [.22, .75]], long: [[0, .95]], short: [[0, .14], [.24, .14]] };
/** A driver's horn. mood: short, long or angry. Every car keeps its own voice. */
export function horn(s, o, me, mood = 'short') {
  const { d, to } = s.from(o, me), moto = o.k === 'moto';
  const f = o.voice ??= moto ? rnd(560, 640) : o.k === 'van' ? rnd(330, 370) : rnd(390, 470), v = .07 / (1 + d / 9);
  for (const [at, l] of STROKES[mood] ?? STROKES.short) for (const [k, a] of moto ? [[1, 1]] : [[1, 1], [1.26, .8]]) s.toot(f * k, l, v * a, to, at);
}
/** The horn of the last van: loud and hoarse, and heard over several streets. */
export function vanHorn(s, o, me, mood = 'short') {
  const { d, to } = s.from(o, me), v = .11 / (1 + d / 90);
  for (const [at, l] of STROKES[mood] ?? STROKES.short) for (const [f, a] of [[311, 1], [370, .9], [624, .35]]) s.toot(f, l * 1.4, v * a, to, at * 1.4);
}
/** Pigeons taking off: a clatter of wings that thins out. */
export function flutter(s, o, me) {
  const { d, to } = s.from(o, me), v = Math.min(1, o.n / 9) * .3 / (1 + d / 7);
  for (let b = 0; b < Math.min(5, o.n); b++) { const from = rnd(0, .3), beat = rnd(.085, .11); for (let i = 0; i < 11; i++) s.puff(rnd(1100, 2300), 1.1, .055, v * (1 - i / 12) * rnd(.6, 1), to, from + i * beat); }
}
/** A cyclist's bell, two quick strokes. */
export function ring(s, o, me) { const { d, to } = s.from(o, me); for (const at of [0, .16]) for (const [f, v, l] of [[2090, .05, .5], [3140, .022, .35], [5230, .012, .2]]) s.ping(f, l, v / (1 + d / 7), 'sine', f, to, at); }
