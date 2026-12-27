import { METRO } from '#city/facts';
import { motorClips } from './motorClips.js';
import { clamp } from './util.js';
import { masterGain } from './ambience.js';
import { carGearRpm } from './travel.js';
import { streetClips } from './streetClips.js';
import { announcer, LEAD } from './subway/voice.js';
export function makeSound() {
  let motors, clips, hall, voice, stops, beep = 0, c, out, falling, patter, spray, shower = 0, gusts = 0, street, wind, city, tyre, scrub, murmur, leaves, leafRain, surf, wash, crickets, noiseBuf, on = true, hidden = typeof document !== 'undefined' && !!document.hidden, blurred = false, suspendTimer = null, engines = [], whine = [], t0 = 0;
  const timers = {}, rnd = (a, b) => a + Math.random() * (b - a);
  const loop = () => { const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(0, Math.random() * 2); return s; };
  const filter = (type, f, q) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
  const bed = (f, q, type, to) => { const b = filter(type, f, q), g = gain(0); loop().connect(b).connect(g).connect(to); return { g: g.gain, f: b.frequency }; };
  const place = (pan, to = street) => { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -.9, .9); p.connect(to); return p; };
  const syncOut = (fast = false) => {
    if (!c || !out) return;
    if (suspendTimer) { clearTimeout(suspendTimer); suspendTimer = null; }
    const target = masterGain({ on, hidden, blurred });
    const t = c.currentTime;
    if (hidden) {
      out.gain.setTargetAtTime(0, t, .035);
      suspendTimer = setTimeout(() => { suspendTimer = null; if (hidden && c?.state === 'running') c.suspend().catch(() => {}); }, 150);
    } else {
      if (c.state === 'suspended') c.resume().catch(() => {});
      out.gain.setTargetAtTime(target, t, fast ? .04 : .12);
    }
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { hidden = !!document.hidden; syncOut(true); });
  if (typeof addEventListener !== 'undefined') {
    addEventListener('blur', () => { blurred = true; syncOut(); });
    addEventListener('focus', () => { blurred = false; hidden = typeof document !== 'undefined' && !!document.hidden; syncOut(); });
  }
  const ping = (f, d, v, type = 'sine', to = f, dest = out, at = 0) => { if (!c || !on || hidden) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.008, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .02); };
  // A held note, for horns: sharp start, even tone, short tail.
  const toot = (f, d, v, dest, at = 0) => { if (!c || !on || hidden) return; const o = c.createOscillator(), b = filter('lowpass', 2300, .8), g = c.createGain(), t = c.currentTime + at; o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .985, t); o.frequency.linearRampToValueAtTime(f, t + .04); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(0, t + d + .06); o.connect(b).connect(g).connect(dest); o.start(t); o.stop(t + d + .08); };
  const puff = (f, q, d, v, dest, at = 0) => { if (!c || !on || hidden) return; const s = c.createBufferSource(), b = filter('bandpass', f, q), g = c.createGain(), t = c.currentTime + at; s.buffer = noiseBuf; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(dest); s.start(t, Math.random() * 2, d + .05); };
  // one voice for a passing engine: exhaust note, tyre hiss, a place to the left or right
  const engine = () => { const o = c.createOscillator(), o2 = c.createOscillator(), lp = filter('lowpass', 300, .8), eg = gain(0), hs = filter('bandpass', 1100, .5), hg = gain(0), p = c.createStereoPanner(); o.type = 'sawtooth'; o2.type = 'square'; o.connect(lp); o2.connect(lp); lp.connect(eg).connect(p); loop().connect(hs).connect(hg).connect(p); p.connect(street); o.start(); o2.start(); return { o, o2, lp, eg, hg, p, car: null }; };
  const every = (k, a, b, now, f) => { timers[k] ??= now + rnd(a * .3, b); if (now > timers[k]) { timers[k] = now + rnd(a, b); f(); } };
  const calls = {
    sparrow() { const d = place(rnd(-.8, .8)), n = rnd(2, 6) | 0; for (let i = 0; i < n; i++) ping(rnd(3600, 4700), .07, .018, 'sine', rnd(2900, 3600), d, i * rnd(.12, .2)); },
    // the green monk parakeets that nest all over this part of town
    parakeet() { const d = place(rnd(-.8, .8)), n = rnd(3, 8) | 0; for (let i = 0; i < n; i++) { ping(rnd(1900, 2300), .11, .011, 'sawtooth', rnd(2500, 2900), d, i * .15); puff(2600, 3, .1, .03, d, i * .15); } },
    // Mediterranean yellow-legged gulls circling near the beaches and port
    gull(v = 1) { const d = place(rnd(-.85, .85)), n = rnd(2, 4) | 0; for (let i = 0; i < n; i++) { const at = i * rnd(.44, .65), f = rnd(1480, 1850), dur = rnd(.32, .48); ping(f, dur, .013 * v, 'triangle', f * rnd(.56, .66), d, at); puff(f * .9, 5, dur * .85, .012 * v, d, at + .02); } },
    // nocturnal park and hillside crickets
    cricket(v = 1) { const d = place(rnd(-.85, .85)), f = rnd(4300, 4780), n = rnd(3, 6) | 0; for (let i = 0; i < n; i++) ping(f, .032, .0075 * v, 'sine', f * .995, d, i * .055); },
    // rolling thunder after a lightning flash
    thunder(v = .6) {
      if (!c || !on || hidden) return;
      const d = place(rnd(-.7, .7), out), t = c.currentTime, dur = rnd(2.8, 4.4);
      const s = c.createBufferSource(), lp = filter('lowpass', 180, .7), g = c.createGain();
      s.buffer = noiseBuf; s.loop = true;
      lp.frequency.setValueAtTime(190 + v * 150, t);
      lp.frequency.exponentialRampToValueAtTime(48, t + dur);
      g.gain.setValueAtTime(.0001, t);
      g.gain.linearRampToValueAtTime(.5 * v, t + .18);
      g.gain.linearRampToValueAtTime(.22 * v, t + .75);
      g.gain.linearRampToValueAtTime(.4 * v, t + 1.25);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(lp).connect(g).connect(d);
      s.start(t, Math.random() * 2, dur + .1);
      if (v <= 1) return;
      // Close by, the air tears first and the boom follows.
      const near = v - 1; for (let i = 0; i < 7; i++) puff(rnd(900, 3400), .6, rnd(.05, .16), 1.1 * near * rnd(.4, 1), d, i * rnd(.02, .07));
      puff(1500, .4, .5, 1.2 * near, d, .1); ping(74, 1.5, .5 * near, 'sine', 30, d, .12); puff(140, .5, 2.2, 2.2 * near, d, .16);
    },
    // one blank shot of a gun over the roofs, and what the hills give back
    gun(v) { if (!c || !on || hidden) return; const d = place(rnd(-.3, .3), out); ping(82, .9, .5 * v, 'sine', 30, d); puff(210, .6, .5, .9 * v, d); puff(120, .5, 1.8, .5 * v, d, .35); },
    clink() { const d = place(rnd(-.6, .6)); ping(rnd(2600, 4200), .25, .018, 'sine', 2600, d); ping(rnd(4600, 5600), .15, .01, 'sine', 4600, d, .01); },
    siren() { const d = place(rnd(-.7, .7)); for (let i = 0; i < 10; i++) ping(i % 2 ? 620 : 830, .5, .006 + .005 * Math.sin(i / 9 * Math.PI), 'triangle', i % 2 ? 615 : 825, d, i * .5); },
    bells(v) { const d = place(0); for (let i = 0; i < 4; i++) for (const [k, a, l] of [[1, 1, 4], [2.01, .5, 2.6], [2.42, .45, 2], [3.02, .25, 1.4], [.5, .5, 5]]) ping((i % 2 ? 262 : 330) * k, l, .05 * v * a, 'sine', (i % 2 ? 262 : 330) * k, d, i * 1.5); },
  };
  return {
    start() { if (c) { syncOut(true); return c.resume(); } try {
      c = new AudioContext(); noiseBuf = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = noiseBuf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = l * .96 + w * .04; d[i] = l * 5 + w * .12; }
      out = gain(masterGain({ on, hidden, blurred })); const squash = c.createDynamicsCompressor(); out.connect(squash).connect(c.destination); street = gain(0); street.connect(out); clips = streetClips(c, street); motors = motorClips(c, street);
      falling = bed(4300, .3, 'bandpass', out); patter = bed(620, .7, 'bandpass', out); spray = bed(2300, .5, 'bandpass', out); wind = bed(420, .5, 'bandpass', out); tyre = bed(900, .8, 'bandpass', out); scrub = bed(1450, 2.2, 'bandpass', out); city = bed(170, .4, 'lowpass', street); murmur = bed(520, 1.1, 'bandpass', street); leaves = bed(3200, .6, 'bandpass', street); leafRain = bed(2300, .45, 'bandpass', street); surf = bed(220, .55, 'lowpass', street); wash = bed(1150, .7, 'bandpass', street); crickets = bed(4550, 9, 'bandpass', street); engines = Array.from({ length: 6 }, engine); whine = [[31, .02, 'triangle'], [62.4, .011, 'sine'], [186, .004, 'sine']].map(([m, a, type]) => { const o = c.createOscillator(), g = gain(0); o.type = type; o.connect(g).connect(out); o.start(); return [o, g, m, a]; });
    } catch (e) { c = null; } },
    mute(v) { on = !v; syncOut(true); }, get level() { return { c, out }; },
    setFocus(isBlurred, isHidden = hidden) { blurred = !!isBlurred; hidden = !!isHidden; syncOut(true); },
    thunder(v = .6) { calls.thunder(v); }, gun(v) { calls.gun(v); },
bell() { for (const k of [1, 1.26, 2.01]) ping(430 * k, .32, .07 / k, 'square', 428 * k); }, thud: v => ping(110, .16, .3 * v, 'sine', 45), honk() { ping(415, .35, .05, 'sawtooth', 410); ping(523, .35, .04, 'sawtooth', 518); }, click: () => ping(900, .05, .08, 'triangle'),
    /** Aranya's lines: how many fly out, or 0 when they are let go. */
    line(n) { if (!n) return puff(700, 1.2, .12, .12, out); for (let i = 0; i < n; i++) { puff(3100, 2.5, .1, .4, out, i * .03); puff(1300, 1.5, .16, .22, out, .05 + i * .03); } },
    /** Rain on the street and the helmet, and water thrown up by the tires. */
    /** The hall below ground: air from the tunnels and a hum of lamps. */
    below(on) { if (!c) return; if (!on) voice?.hush(); hall ??= [bed(170, .5, 'bandpass', out), bed(1250, .35, 'bandpass', out)]; const t = c.currentTime; hall[0].g.setTargetAtTime(on ? .16 : 0, t, .5); hall[1].g.setTargetAtTime(on ? .012 : 0, t, .5); },
    /** The voice in the train: names the next stop, or only fetches its recording. */
    announce(name, now = true) { if (!c || !METRO.voice) return; voice ??= announcer(c, out); if (now) voice.say(name); else voice.load(name); },
    /** The same in a bus or a tram. */
    stopVoice(name, now = true) { if (!c || !METRO.voice) return; if (name === null) return void stops?.hush(); stops ??= announcer(c, out, fetch, 'stops', LEAD); if (now) stops.say(name); else { stops.load(LEAD); stops.load(name); } },
    /** A train in the station, and the beeps before its doors close. */
    metro({ roll, brake, warn }) { if (!c || !hall) return; const t = c.currentTime; hall[0].g.setTargetAtTime(.16 + .9 * roll, t, .15); hall[1].g.setTargetAtTime(.012 + .09 * roll + .05 * brake, t, .15); if (warn && t > beep) { beep = t + .42; toot(1180, .16, .03, out); } },
    rain(k, wet, v, gust = 0) { shower = k; gusts = gust; if (!c) return; const t = c.currentTime; falling.g.setTargetAtTime(k * (.13 + gust * .04), t, .4); patter.g.setTargetAtTime(k * (.05 + .02 * Math.sin(t * 1.7) * Math.sin(t * .9)), t, .2); spray.g.setTargetAtTime(wet * clamp(v / 13) * .16, t, .12); },
    /** A driver's horn, heard from where the car is. mood: short, long or angry. Every car keeps its own voice. */
    horn(o, me, mood = 'short') {
      if (!c) return; const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz) || 1, to = place((dx * Math.cos(me.yaw) + dz * Math.sin(me.yaw)) / d * .8);
      const f = o.voice ??= o.k === 'moto' ? rnd(560, 640) : o.k === 'van' ? rnd(330, 370) : rnd(390, 470), v = .07 / (1 + d / 9);
      for (const [at, l] of mood === 'angry' ? [[0, .16], [.22, .75]] : mood === 'long' ? [[0, .95]] : [[0, .14], [.24, .14]]) for (const [k, a] of o.k === 'moto' ? [[1, 1]] : [[1, 1], [1.26, .8]]) toot(f * k, l, v * a, to, at);
    },
    /** Pigeons taking off: a clatter of wings that thins out. */
    flutter(o, me) {
      if (!c) return; const t = c.currentTime; if (t < (timers.flutter ?? 0)) return; timers.flutter = t + .8;
      const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz) || 1, to = place((dx * Math.cos(me.yaw) + dz * Math.sin(me.yaw)) / d * .8), v = Math.min(1, o.n / 9) * .3 / (1 + d / 7);
      for (let b = 0; b < Math.min(5, o.n); b++) { const from = rnd(0, .3), beat = rnd(.085, .11); for (let i = 0; i < 11; i++) puff(rnd(1100, 2300), 1.1, .055, v * (1 - i / 12) * rnd(.6, 1), to, from + i * beat); }
    },
    vario(climb) { ping(650 + Math.min(climb, 4) * 130, .095, .028); },
    /** A cyclist's bell, two quick strokes. */
    ring(o, me) { if (!c) return; const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz) || 1, to = place((dx * Math.cos(me.yaw) + dz * Math.sin(me.yaw)) / d * .8); for (const at of [0, .16]) for (const [f, v, l] of [[2090, .05, .5], [3140, .022, .35], [5230, .012, .2]]) ping(f, l, v / (1 + d / 7), 'sine', f, to, at); },
    /** The hub motor (or 5-speed car engine) plus tyre scrub during drifts/skids. */
    motor(v, go, brake, boost, mode = 'scooter', slip = 0) {
      if (!c) return;
      const t = c.currentTime, car = mode === 'car', silent = mode === 'foot' || mode === 'bike' || mode === 'aranya';
      const w = car ? .42 + clamp(v / 4) * .58 : clamp(v / 1.5);
      const load = go ? .58 + (boost ? .42 : 0) : v > .5 ? .24 + brake * .18 : car ? .2 : 0;
      wind.g.setTargetAtTime(clamp(v / 24) ** 2 * .5, t, .15);
      tyre.g.setTargetAtTime(mode === 'foot' || mode === 'aranya' ? 0 : clamp(v / 14) * (car ? .11 : .09), t, .1);
      const slide = !silent && v > 2.5 ? clamp((slip - .1) * 2.4) * clamp(v / 8) : 0;
      scrub.g.setTargetAtTime(slide * (car ? .085 : .055) * (1 - shower * .35), t, .06);
      scrub.f.setTargetAtTime(1250 + slide * 550 - shower * 350, t, .08);
      const { rpm } = car ? carGearRpm(v) : { rpm: 0 };
      whine.forEach(([o, g, m, a], idx) => {
        const freq = car ? (idx === 0 ? 44 + rpm * 78 : idx === 1 ? 88 + rpm * 156 : 132 + rpm * 234) : 60 + v * m;
        const amp = car ? (idx === 0 ? .032 : idx === 1 ? .014 : .004) : a;
        o.frequency.setTargetAtTime(freq, t, .06);
        g.gain.setTargetAtTime(silent ? 0 : w * load * amp, t, .07);
      });
    },
    /** The street round the rider. at: {trees, tables, sea, park, bells} within earshot, 0..1 */
    street(live, me, cars, hour, at, rail=[], quiet=false, people=[], zombies=false) {
      if (!c) return; const t = c.currentTime; street.gain.setTargetAtTime(live ? 1 : 0, t, .25); if (live && t - t0 < .05) return;
      const audible = live && on && !hidden && !blurred;
      if (!live) { clips(false, me, people, at, hour); motors(me, [], false); }
      if (!live) return;
      t0 = t;
      const day = clamp((hour - 6) / 1.5) * clamp((21.5 - hour) / 1.5), nightness = 1 - day, busy = .35 + .65 * clamp((hour - 6) / 2) * clamp((25 - hour) / 3);
      const sea = at.sea ?? 0, park = at.park ?? 0;
      city.g.setTargetAtTime((quiet ? .035 : .16) * busy, t, .5); murmur.g.setTargetAtTime(at.tables * .16 * (1 - shower * .8) * busy * (.7 + .3 * Math.sin(t * 5.1) * Math.sin(t * 3.3)), t, .08); murmur.f.setTargetAtTime(520 + 130 * Math.sin(t * 2.7) * Math.sin(t * 4.3), t, .06);
      leaves.g.setTargetAtTime(at.trees * (.018 + .012 * Math.sin(t * .6) + gusts * .032), t, .35);
      leafRain.g.setTargetAtTime(at.trees * shower * (.075 + .035 * gusts), t, .3);
      leafRain.f.setTargetAtTime(2100 + gusts * 650, t, .25);
      const wave = .5 + .5 * Math.sin(t * .72 + .65 * Math.sin(t * .29));
      const surfBoost = 1 + shower * .35 + gusts * .35;
      surf.g.setTargetAtTime(sea * (.055 + .065 * wave) * surfBoost, t, .35);
      surf.f.setTargetAtTime(160 + wave * 340 + gusts * 90, t, .3);
      wash.g.setTargetAtTime(sea * Math.pow(wave, 2.2) * .042 * surfBoost, t, .25);
      crickets.g.setTargetAtTime(park * nightness * (1 - shower * .85) * (.006 + .003 * Math.sin(t * 7.5)), t, .4);
      const near = quiet || zombies ? [] : cars.concat(rail).map(o => [Math.hypot(o.x - me.x, o.z - me.z), o]).filter(a => a[0] < 75).sort((a, b) => a[0] - b[0]).slice(0, 6).map(a => a[1]);
      motors(me, near, audible);
      clips(audible, me, people, at, hour, zombies, near);
      for (const e of engines) if (e.car && !near.includes(e.car)) { e.car = null; e.eg.gain.setTargetAtTime(0, t, .12); e.hg.gain.setTargetAtTime(0, t, .12); }
      for (const o of near) { const e = engines.find(e => e.car === o) ?? engines.find(e => !e.car); if (!e) continue;
        const speed=Math.max(0,o.v||0), tram=o.k==='tram';
        const accel=e.car===o ? (speed-e.speed)/Math.max(.05,t-e.time) : 0;
        e.speed=speed; e.time=t; e.car = o; const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz) || 1, side = (dx * Math.cos(me.yaw) + dz * Math.sin(me.yaw)) / d, fall = 1 / (1 + (d / 6) ** 1.5);
        const away = ((-Math.sin(o.yaw) * o.v - Math.sin(me.yaw) * me.v) * dx + (-Math.cos(o.yaw) * o.v + Math.cos(me.yaw) * me.v) * dz) / d, dop = 343 / (343 + away), moto = o.k === 'moto', bus = o.k === 'bus', taxi = o.k === 'taxi', f = (tram ? 102+speed*17 : moto ? 78 + (o.v * 13) % 70 : bus ? 31 + (o.v * 5) % 16 : 42 + (o.v * 7) % 30) * dop;
        if(o.responding && audible && t>=(timers.response??0)){
          const tone=(Math.floor(t*2)%2 ? 620 : 830)*dop;
          timers.response=t+.47;
          ping(tone,.47,.085*fall,'triangle',tone-5,e.p);
        }
        // A short pneumatic release at a bus stop and speed-dependent rail whine.
        if (o.k==='bus' && accel<-.35 && speed<.6 && t>(e.release??0)) {
          e.release=t+5;
          e.hiss??=bed(2450,.7,'bandpass',e.p);
          e.hiss.g.setTargetAtTime(.32*fall,t,.025);
          e.hiss.g.setTargetAtTime(0,t+.13,.16);
        }
        e.o.frequency.setTargetAtTime(f*(1+.085*clamp(accel/3)), t, .08); e.o2.frequency.setTargetAtTime(f * (tram ? 1.502 : moto ? 2.01 : .5), t, .08); e.lp.frequency.setTargetAtTime((moto ? 900 : bus ? 260 : 320) + 1500 / (1 + d / 4), t, .1); e.eg.gain.setTargetAtTime(fall * (1+.45*clamp(accel/3))*(tram ? .043 : moto ? .075 : bus ? .13 : taxi ? .02 : .05), t, .08); e.hg.gain.setTargetAtTime(fall * clamp(o.v / 11) * (tram ? .62 : bus ? .5 : moto ? .12 : .36), t, .08); e.p.pan.setTargetAtTime(clamp(side * .85, -.85, .85), t, .06); }
      if (at.trees > .1 && day > .2 && shower < .3) { every('sparrow', 1.5, 7, t, calls.sparrow); every('parakeet', 9, 28, t, calls.parakeet); }
      if (sea > .15 && day > .1 && shower < .55) every('gull', 5, 16, t, () => calls.gull(sea));
      if (park > .15 && nightness > .25 && shower < .35) every('cricket', .9, 2.5, t, () => calls.cricket(park * nightness));
      if (at.tables > .1 && shower < .5) every('clink', 1, 5, t, calls.clink); if(!quiet){ every('siren', 90, 240, t, calls.siren); }
      if (day > .1) every('bells', 100, 220, t, () => calls.bells(at.bells(me)));
    },
  };
}
