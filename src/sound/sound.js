import { METRO } from '#city/facts';
import { motorClips } from './motorClips.js';
import { clamp } from '../shared/util.js';
import { masterGain } from './ambience.js';
import { streetClips } from './streetClips.js';
import { announcer, LEAD } from '../subway/voice.js';
import { Synth, rnd } from './synth.js';
import { snowSteps } from './snowSteps.js';
import { OwnMotor, Traffic } from './soundEngines.js';
import * as calls from './soundCalls.js';
/* Everything one hears. synth.js makes the notes, soundCalls.js what sounds once, soundEngines.js what drives. */

/** Beds of noise that run all the time: pitch, sharpness, kind, and whether it belongs to the street or to the rider. */
const BEDS = {
  falling: [4300, .3, 'bandpass', 'out'], patter: [620, .7, 'bandpass', 'out'], spray: [2300, .5, 'bandpass', 'out'],
  wind: [420, .5, 'bandpass', 'out'], tyre: [900, .8, 'bandpass', 'out'], scrub: [1450, 2.2, 'bandpass', 'out'],
  city: [170, .4, 'lowpass', 'street'], murmur: [520, 1.1, 'bandpass', 'street'], leaves: [3200, .6, 'bandpass', 'street'], leafRain: [2300, .45, 'bandpass', 'street'],
  surf: [220, .55, 'lowpass', 'street'], wash: [1150, .7, 'bandpass', 'street'], crickets: [4550, 9, 'bandpass', 'street']
};
/** Travel without a motor, and without wheels. */
const SILENT = new Set(['foot', 'bike', 'aranya', 'lizard', 'drone']), AFOOT = new Set(['foot', 'aranya', 'lizard', 'drone']);

/** How loud everything is: muted, in the background, or in front. A hidden page stops the sound altogether. */
class Master {
  on = true; blurred = false; timer = null; synth = null;
  constructor() {
    const page = typeof document !== 'undefined' ? document : null, isHidden = () => !!page?.hidden; this.hidden = isHidden();
    page?.addEventListener('visibilitychange', () => this.set({ hidden: isHidden() }, true));
    if (typeof addEventListener === 'undefined') return;
    addEventListener('blur', () => this.set({ blurred: true }));
    addEventListener('focus', () => this.set({ blurred: false, hidden: isHidden() }));
  }
  get level() { return masterGain(this); }
  get silent() { return !this.on || this.hidden; }
  set(what, fast) { Object.assign(this, what); this.apply(fast); }
  apply(fast = false) {
    if (!this.synth) return;
    const { c, out } = this.synth, t = c.currentTime; clearTimeout(this.timer);
    if (this.hidden) {
      out.gain.setTargetAtTime(0, t, .035);
      this.timer = setTimeout(() => { if (this.hidden && c.state === 'running') c.suspend().catch(() => {}); }, 150);
    } else {
      if (c.state === 'suspended') c.resume().catch(() => {});
      out.gain.setTargetAtTime(this.level, t, fast ? .04 : .12);
    }
  }
}

/** The steady noises round the rider. */
class Surroundings {
  shower = 0; gusts = 0; timers = {};
  constructor(s) { this.s = s; for (const [k, [f, q, type, to]] of Object.entries(BEDS)) this[k] = s.bed(f, q, type, s[to]); }
  /** Rain on the street and the helmet, and water thrown up by the tyres. */
  rain(k, wet, v, gust) {
    const t = this.s.now; this.shower = k; this.gusts = gust;
    this.falling.g.setTargetAtTime(k * (.13 + gust * .04), t, .4);
    this.patter.g.setTargetAtTime(k * (.05 + .02 * Math.sin(t * 1.7) * Math.sin(t * .9)), t, .2);
    this.spray.g.setTargetAtTime(wet * clamp(v / 13) * .16, t, .12);
  }
  /** Air past the ears, and tyres that roll or slide. */
  ride(t, v, mode, slip) {
    const car = mode === 'car';
    this.wind.g.setTargetAtTime(clamp(v / 24) ** 2 * .5, t, .15);
    this.tyre.g.setTargetAtTime(AFOOT.has(mode) ? 0 : clamp(v / 14) * (car ? .11 : .09), t, .1);
    const slide = !SILENT.has(mode) && v > 2.5 ? clamp((slip - .1) * 2.4) * clamp(v / 8) : 0;
    this.scrub.g.setTargetAtTime(slide * (car ? .085 : .055) * (1 - this.shower * .35), t, .06);
    this.scrub.f.setTargetAtTime(1250 + slide * 550 - this.shower * 350, t, .08);
  }
  /** The city's hum and the talk at café tables. */
  town(t, hour, tables, quiet) {
    const busy = .35 + .65 * clamp((hour - 6) / 2) * clamp((25 - hour) / 3);
    this.city.g.setTargetAtTime((quiet ? .035 : .16) * busy, t, .5);
    this.murmur.g.setTargetAtTime(tables * .16 * (1 - this.shower * .8) * busy * (.7 + .3 * Math.sin(t * 5.1) * Math.sin(t * 3.3)), t, .08);
    this.murmur.f.setTargetAtTime(520 + 130 * Math.sin(t * 2.7) * Math.sin(t * 4.3), t, .06);
  }
  /** Leaves, the sea and crickets. */
  nature(t, trees, sea, park, night) {
    const { shower, gusts } = this;
    this.leaves.g.setTargetAtTime(trees * (.018 + .012 * Math.sin(t * .6) + gusts * .032), t, .35);
    this.leafRain.g.setTargetAtTime(trees * shower * (.075 + .035 * gusts), t, .3);
    this.leafRain.f.setTargetAtTime(2100 + gusts * 650, t, .25);
    const wave = .5 + .5 * Math.sin(t * .72 + .65 * Math.sin(t * .29)), rough = 1 + shower * .35 + gusts * .35;
    this.surf.g.setTargetAtTime(sea * (.055 + .065 * wave) * rough, t, .35);
    this.surf.f.setTargetAtTime(160 + wave * 340 + gusts * 90, t, .3);
    this.wash.g.setTargetAtTime(sea * Math.pow(wave, 2.2) * .042 * rough, t, .25);
    this.crickets.g.setTargetAtTime(park * night * (1 - shower * .85) * (.006 + .003 * Math.sin(t * 7.5)), t, .4);
  }
  /** Calls f every a to b seconds, the first time sooner. */
  every(k, a, b, t, f) { this.timers[k] ??= t + rnd(a * .3, b); if (t > this.timers[k]) { this.timers[k] = t + rnd(a, b); f(); } }
  /** What is heard once in a while. */
  sometimes(t, at, me, day, quiet) {
    const { s, shower } = this, night = 1 - day, park = at.park ?? 0;
    if (park > .15 && night > .25 && shower < .35) this.every('cricket', .9, 2.5, t, () => calls.cricket(s, park * night));
    if (at.tables > .1 && shower < .5) this.every('clink', 1, 5, t, () => calls.clink(s));
    if (!quiet) this.every('siren', 90, 240, t, () => calls.siren(s));
    if (day > .1) this.every('bells', 100, 220, t, () => calls.churchBells(s, at.bells(me)));
  }
}

/** The hall below ground: air from the tunnels and a hum of lamps, and what a train adds to them. */
class Hall {
  next = 0;
  constructor(s) { this.s = s; this.air = s.bed(170, .5, 'bandpass', s.out); this.lamps = s.bed(1250, .35, 'bandpass', s.out); }
  set(air, lamps, k) { const t = this.s.now; this.air.g.setTargetAtTime(air, t, k); this.lamps.g.setTargetAtTime(lamps, t, k); }
  /** A train in the station, and the beeps before its doors close. */
  train({ roll, brake, warn }) {
    this.set(.16 + .9 * roll, .012 + .09 * roll + .05 * brake, .15);
    const t = this.s.now; if (warn && t > this.next) { this.next = t + .42; this.s.toot(1180, .16, .03, this.s.out); }
  }
}

export function makeSound() {
  const master = new Master();
  let s = null, around, own, traffic, motors, clips, hall, voice, stops, crunch, heard = 0, wings = 0;
  /** A sound that needs nothing but the synth, once there is one. */
  const play = f => (...a) => { if (s) f(s, ...a); };
  function begin() {
    try {
      const synth = new Synth(new AudioContext(), master.level, () => master.silent);
      clips = streetClips(synth.c, synth.street); motors = motorClips(synth.c, synth.street);
      around = new Surroundings(synth); crunch = snowSteps(synth.c, synth.out); traffic = new Traffic(synth); own = new OwnMotor(synth);
      master.synth = s = synth;
    } catch { /* a browser without sound */ }
  }
  /** Names a stop, or only fetches its recording. */
  const speak = (who, name, now) => now ? who.say(name) : who.load(name);
  return {
    start() { if (!s) return begin(); master.apply(true); return s.c.resume(); },
    mute(v) { master.set({ on: !v }, true); }, get level() { return { c: s?.c ?? null }; },
    thunder: play(calls.thunder), gun: play(calls.gun), bell: play(calls.bell), thud: play(calls.thud), honk: play(calls.honk), stomp: play(calls.stomp), roar: play(calls.roar), click: play(calls.click),
    line: play(calls.line), vario: play(calls.vario), horn: play(calls.horn), vanHorn: play(calls.vanHorn), ring: play(calls.ring),
    flutter(o, me) { if (!s || s.now < wings) return; wings = s.now + .8; calls.flutter(s, o, me); },
    below(on) { if (!s) return; if (!on) voice?.hush(); hall ??= new Hall(s); hall.set(on ? .16 : 0, on ? .012 : 0, .5); },
    metro(noise) { hall?.train(noise); },
    /** The voice in the train: names the next stop, or only fetches its recording. */
    announce(name, now = true) { if (s && METRO.voice) speak(voice ??= announcer(s.c, s.out), name, now); },
    /** The same in a bus or a tram. */
    stopVoice(name, now = true) {
      if (!s || !METRO.voice) return;
      if (name === null) return void stops?.hush();
      stops ??= announcer(s.c, s.out, fetch, 'stops', LEAD); if (!now) stops.load(LEAD); speak(stops, name, now);
    },
    footfall(loud) { if (!master.silent) crunch?.step(loud); },
    wheelsInSnow(loud, speed) { crunch?.roll(loud, speed); },
    rain(k, wet, v, gust = 0) { around?.rain(k, wet, v, gust); },
    /** The hub motor (or 5-speed car engine) plus tyre scrub during drifts and skids. */
    motor(v, go, brake, boost, mode = 'scooter', slip = 0) {
      if (!s) return;
      const t = s.now, car = mode === 'car', w = car ? .42 + clamp(v / 4) * .58 : clamp(v / 1.5);
      const load = go ? .58 + (boost ? .42 : 0) : v > .5 ? .24 + brake * .18 : car ? .2 : 0;
      around.ride(t, v, mode, slip); own.set(t, v, SILENT.has(mode) ? 0 : w * load, car);
    },
    /** The street round the rider. at: {trees, tables, sea, park, bells} within earshot, 0..1 */
    street(live, me, cars, hour, at, rail = [], quiet = false, people = [], zombies = false) {
      if (!s) return;
      const t = s.now; s.street.gain.setTargetAtTime(live ? 1 : 0, t, .25);
      if (!live) { clips(false, me, people, at, hour); motors(me, [], false); return; }
      if (t - heard < .05) return;
      heard = t;
      const audible = !master.silent && !master.blurred, day = clamp((hour - 6) / 1.5) * clamp((21.5 - hour) / 1.5);
      around.town(t, hour, at.tables, quiet); around.nature(t, at.trees, at.sea ?? 0, at.park ?? 0, 1 - day);
      const near = quiet || zombies ? [] : Traffic.near(cars.concat(rail), me);
      motors(me, near, audible); clips(audible, me, people, at, hour, zombies, near);
      traffic.update(t, near, me, audible); around.sometimes(t, at, me, day, quiet);
    }
  };
}
