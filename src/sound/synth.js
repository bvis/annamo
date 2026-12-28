import { clamp } from '../shared/numbers.js';
/* The parts all sounds of the street are made of: held notes, falling notes, puffs of noise and beds of it. */
export const rnd = (a, b) => a + Math.random() * (b - a);
/** Three seconds of noise, half hiss and half rumble. */
function hiss(c) {
  const buffer = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = buffer.getChannelData(0);
  for (let i = 0, low = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; low = low * .96 + w * .04; d[i] = low * 5 + w * .12; }
  return buffer;
}
export class Synth {
  /** `level` is how loud it starts. `silent()` says when no new note may begin. */
  constructor(c, level, silent) {
    this.c = c; this.silent = silent; this.noise = hiss(c);
    this.out = this.gain(level); this.out.connect(c.createDynamicsCompressor()).connect(c.destination);
    this.street = this.gain(0); this.street.connect(this.out);
  }
  get now() { return this.c.currentTime; }
  gain(v) { const g = this.c.createGain(); g.gain.value = v; return g; }
  filter(type, f, q) { const b = this.c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  loop() { const s = this.c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(0, Math.random() * 2); return s; }
  /** Noise that never ends, silent at first: its loudness and its pitch. */
  bed(f, q, type, to) { const b = this.filter(type, f, q), g = this.gain(0); this.loop().connect(b).connect(g).connect(to); return { g: g.gain, f: b.frequency }; }
  /** A place from left (-1) to right (1). */
  place(pan, to = this.street) { const p = this.c.createStereoPanner(); p.pan.value = clamp(pan, -.9, .9); p.connect(to); return p; }
  /** Where something in the street is heard from: the way `to` it and how far off it is. */
  from(o, me) { const { d, side } = bearing(o, me); return { d, to: this.place(side * .8) }; }
  /** A note that dies away while it slides from f to `to`. */
  ping(f, d, v, type = 'sine', to = f, dest = this.out, at = 0) {
    if (this.silent()) return;
    const o = this.c.createOscillator(), g = this.c.createGain(), t = this.now + at;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.008, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(dest); o.start(t); o.stop(t + d + .02);
  }
  /** A held note, for horns: sharp start, even tone, short tail. */
  toot(f, d, v, dest, at = 0) {
    if (this.silent()) return;
    const o = this.c.createOscillator(), b = this.filter('lowpass', 2300, .8), g = this.c.createGain(), t = this.now + at;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .985, t); o.frequency.linearRampToValueAtTime(f, t + .04);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(0, t + d + .06);
    o.connect(b).connect(g).connect(dest); o.start(t); o.stop(t + d + .08);
  }
  puff(f, q, d, v, dest, at = 0) {
    if (this.silent()) return;
    const s = this.c.createBufferSource(), b = this.filter('bandpass', f, q), g = this.c.createGain(), t = this.now + at;
    s.buffer = this.noise; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(b).connect(g).connect(dest); s.start(t, Math.random() * 2, d + .05);
  }
}
/** Where something is as the rider hears it: how far off, and from left (-1) to right (1). */
export function bearing(o, me) {
  const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz) || 1;
  return { dx, dz, d, side: (dx * Math.cos(me.yaw) + dz * Math.sin(me.yaw)) / d };
}
