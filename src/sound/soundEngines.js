import { clamp } from '../shared/numbers.js';
import { bearing } from './synth.js';
import { carGearRpm } from '../player/travel.js';
/* What drives: the rider's own motor, and the six nearest engines that pass. */

/** Three notes of the scooter's hub motor: pitch for each metre a second and loudness. A car engine uses them too: pitch at rest, what the revs add, and loudness. */
const NOTES = [
  { type: 'triangle', pitch: 31, loud: .02, car: [44, 78, .032] },
  { type: 'sine', pitch: 62.4, loud: .011, car: [88, 156, .014] },
  { type: 'sine', pitch: 186, loud: .004, car: [132, 234, .004] }
];
export class OwnMotor {
  constructor(s) { this.notes = NOTES.map(n => { const o = s.c.createOscillator(), g = s.gain(0); o.type = n.type; o.connect(g).connect(s.out); o.start(); return { ...n, o, g }; }); }
  /** `load` is how hard it works, 0 to 1. */
  set(t, v, load, car) {
    const rpm = car ? carGearRpm(v).rpm : 0;
    for (const { o, g, pitch, loud, car: [rest, revs, carLoud] } of this.notes) {
      o.frequency.setTargetAtTime(car ? rest + rpm * revs : 60 + v * pitch, t, .06);
      g.gain.setTargetAtTime(load && load * (car ? carLoud : loud), t, .07);
    }
  }
}

/** By kind: the exhaust note at a speed, its second voice, where it is cut off, and how loud it and its tyres are. */
const KINDS = {
  car: { note: v => 42 + (v * 7) % 30, second: .5, cut: 320, loud: .05, tyres: .36 },
  taxi: { note: v => 42 + (v * 7) % 30, second: .5, cut: 320, loud: .02, tyres: .36 },
  bus: { note: v => 31 + (v * 5) % 16, second: .5, cut: 260, loud: .13, tyres: .5 },
  moto: { note: v => 78 + (v * 13) % 70, second: 2.01, cut: 900, loud: .075, tyres: .12 },
  tram: { note: v => 102 + Math.max(0, v || 0) * 17, second: 1.502, cut: 320, loud: .043, tyres: .62 }
};
/** One voice: exhaust note, tyre hiss, a place to the left or right. */
class Passing {
  car = null;
  constructor(s) {
    const { c } = s; this.s = s;
    this.o = c.createOscillator(); this.o2 = c.createOscillator(); this.lp = s.filter('lowpass', 300, .8); this.eg = s.gain(0);
    const hiss = s.filter('bandpass', 1100, .5); this.hg = s.gain(0); this.p = c.createStereoPanner();
    this.o.type = 'sawtooth'; this.o2.type = 'square'; this.o.connect(this.lp); this.o2.connect(this.lp); this.lp.connect(this.eg).connect(this.p);
    s.loop().connect(hiss).connect(this.hg).connect(this.p); this.p.connect(s.street); this.o.start(); this.o2.start();
  }
  leave(t) { this.car = null; this.eg.gain.setTargetAtTime(0, t, .12); this.hg.gain.setTargetAtTime(0, t, .12); }
  follow(t, o, me, siren) {
    const { dx, dz, d, side } = bearing(o, me), kind = KINDS[o.k] ?? KINDS.car, speed = Math.max(0, o.v || 0);
    const accel = this.car === o ? (speed - this.speed) / Math.max(.05, t - this.time) : 0, push = clamp(accel / 3);
    this.car = o; this.speed = speed; this.time = t;
    // Lower as it goes away, higher as it comes.
    const away = ((-Math.sin(o.yaw) * o.v - Math.sin(me.yaw) * me.v) * dx + (-Math.cos(o.yaw) * o.v + Math.cos(me.yaw) * me.v) * dz) / d, shift = 343 / (343 + away);
    const near = 1 / (1 + (d / 6) ** 1.5), f = kind.note(o.v) * shift;
    if (o.responding) siren(shift, near, this.p);
    if (o.k === 'bus' && accel < -.35 && speed < .6 && t > (this.release ?? 0)) this.sigh(t, near);
    this.o.frequency.setTargetAtTime(f * (1 + .085 * push), t, .08); this.o2.frequency.setTargetAtTime(f * kind.second, t, .08);
    this.lp.frequency.setTargetAtTime(kind.cut + 1500 / (1 + d / 4), t, .1);
    this.eg.gain.setTargetAtTime(near * (1 + .45 * push) * kind.loud, t, .08); this.hg.gain.setTargetAtTime(near * clamp(o.v / 11) * kind.tyres, t, .08);
    this.p.pan.setTargetAtTime(clamp(side * .85, -.85, .85), t, .06);
  }
  /** The short release of air when a bus pulls in at its stop. */
  sigh(t, near) {
    this.release = t + 5; this.hiss ??= this.s.bed(2450, .7, 'bandpass', this.p);
    this.hiss.g.setTargetAtTime(.32 * near, t, .025); this.hiss.g.setTargetAtTime(0, t + .13, .16);
  }
}
const MOST = 6;
export class Traffic {
  next = 0; // when the siren of an ambulance changes its tone
  constructor(s) { this.s = s; this.voices = Array.from({ length: MOST }, () => new Passing(s)); }
  /** The nearest of them, as many as there are voices. */
  static near(cars, me) { return cars.map(o => [Math.hypot(o.x - me.x, o.z - me.z), o]).filter(a => a[0] < 75).sort((a, b) => a[0] - b[0]).slice(0, MOST).map(a => a[1]); }
  update(t, near, me, audible) {
    for (const v of this.voices) if (v.car && !near.includes(v.car)) v.leave(t);
    const siren = (shift, loud, to) => {
      if (!audible || t < this.next) return;
      const f = (Math.floor(t * 2) % 2 ? 620 : 830) * shift;
      this.next = t + .47; this.s.ping(f, .47, .085 * loud, 'triangle', f - 5, to);
    };
    for (const o of near) (this.voices.find(v => v.car === o) ?? this.voices.find(v => !v.car))?.follow(t, o, me, siren);
  }
}
