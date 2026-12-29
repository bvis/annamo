export const motors = ['car', 'electric', 'bus', 'rail', 'moto', 'pedal', 'coast', 'drone'];

// A shared decoded loop per engine type. Each nearby source gets its own
// playback rate and a random phase so similar vehicles don't sound in sync.
export function motorClips(ctx, bus) {
  const bank = new Map(), voices = new Map();
  async function load(kind) {
    bank.set(kind, null);
    try {
      const r = await fetch('./audio/motor-' + kind + '.mp3');
      if (!r.ok) return;
      const buffer = await ctx.decodeAudioData(await r.arrayBuffer());
      const a = buffer.getChannelData(0);
      let power = 0;
      for (const x of a) power += x*x;
      bank.set(kind, { buffer, trim: Math.min(3, .11 / Math.sqrt(power/a.length)) });
    } catch { /* Synthesized engines remain available. */ }
  }
  return (me, near, enabled) => {
    const t = ctx.currentTime;
    function mix(o, kind, level, pan, rate) {
      if (!bank.has(kind)) load(kind);
      const sample = bank.get(kind);
      if (!sample) return;
      let v = voices.get(o);
      if (v && v.kind !== kind) return;
      if (!v) {
        const src = ctx.createBufferSource(), gain = ctx.createGain(), stereo = ctx.createStereoPanner();
        gain.gain.value = 0;
        src.buffer = sample.buffer;
        src.loop = true;
        src.connect(gain).connect(stereo).connect(bus);
        src.start(0, Math.random()*src.buffer.duration);
        voices.set(o, v = { src, gain, stereo, kind });
      }
      v.updated = true;
      v.gain.gain.setTargetAtTime(level*sample.trim, t, .09);
      v.stereo.pan.setTargetAtTime(pan, t, .07);
      v.src.playbackRate.setTargetAtTime(rate, t, .13);
    }
    if (enabled) {
      const speed = Math.abs(me.v);
      if (me.travel === 'bike' && speed > .35) {
        const rate = me.pedaling ? Math.max(.48, speed / 11) : .65 + speed / 15;
        mix(me, me.pedaling ? 'pedal' : 'coast', Math.min(1, speed / 3) * (me.pedaling ? .28 : .18), 0, rate);
      }
      if (me.travel === 'car' || (me.travel === 'scooter' && speed > .4)) {
        const car = me.travel === 'car';
        mix(me, car ? 'car' : 'electric', (car ? .17 : 0) + .28*Math.min(1,speed/9), 0,
          .73 + .7*Math.min(1,speed/(car ? 26 : 15)));
      }
      if (me.travel === 'drone') {
        // Its propellers work harder, and sing higher, the more is asked of them.
        const effort = Math.min(1, Math.hypot(me.v / 14, (me.vy ?? 0) / 5));
        mix(me, 'drone', .22 + .2*effort, 0, .93 + .25*effort);
      }
      for (const o of near.slice(0, 4)) {
        const x = o.x-me.x, z = o.z-me.z, d = Math.hypot(x,z);
        if (d > 40) continue;
        const kind = o.k === 'tram' ? 'rail' : ['moto','bus'].includes(o.k) ? o.k : 'car';
        const motion = Math.min(1,Math.abs(o.v || 0)/14);
        const fall = 1/(1+(d/8)**1.7);
        mix(o, kind, fall*((kind === 'rail' ? 0 : .23) + .42*motion),
          .85*(x*Math.cos(me.yaw)+z*Math.sin(me.yaw))/Math.max(1,d), .72+.65*motion);
      }
    }
    for (const [o,v] of voices) {
      if (v.updated) { v.updated = false; continue; }
      v.gain.gain.setTargetAtTime(0,t,.035);
      v.src.stop(t+.18);
      voices.delete(o);
    }
  };
}
