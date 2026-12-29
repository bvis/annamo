import * as THREE from 'three';
import { clamp } from '../shared/numbers.js';
import { noise } from '../shared/hash.js';
const hash1 = n => noise(n, 1);
/* One switch moves a few slow values: how hard it rains, how wet the ground is, how much Saharan dust is in the air and how much mud
   it has left on the cars. Streets take a while to dry, and the mud stays until a real rain washes it off.
   With all at zero every shader skips those parts, so a clear ride costs what it did before. */
export const wet = { uWet: { value: 0 }, uRain: { value: 0 }, uTime: { value: 0 }, uGust: { value: 0 }, uFlash: { value: 0 }, uStorm: { value: 0 }, uBolt: { value: new THREE.Vector3(0, 1, 0) }, uDust: { value: 0 }, uMud: { value: 0 } };
const towards = (v, to, step) => v + clamp(to - v, -step, step);
/** Dry, a shower, a thunderstorm, snow, or dust from the Sahara that now and then comes down as mud. Flashes come in pairs at most and seconds apart; `calm` leaves only a soft glow, for people who ask for less motion. */
export const KINDS = ['clear', 'rain', 'storm', 'calima', 'snow'];
/** How hard it rains and how wet the ground gets, once settled. */
const FALLS = { clear: [0, 0], rain: [1, 1], storm: [1, 1], calima: [0, 0], snow: [0, 0] }, MUD = [.4, .35];
/** In dusty air a mud shower begins after so many seconds, lasts so long and comes back so often. */
export const SHOWER = { first: 20, lasts: 35, every: 110 };
/** The kind of weather now, for those who only listen or look. */
export const today = { kind: 'clear' };
export class Weather {
  kind = 'clear'; rain = 0; storm = 0; ground = 0; gust = 0; flash = 0; bolt = 0; thunder = 0; calm = false; dust = 0; mud = 0; _spell = 0;
  /** Flakes in the air and snow on the ground, 0 to 1. */
  fall = 0; cover = 0;
  /** Set from outside: picks where a bolt strikes and draws it. Returns how far away that is, in meters. */
  strike = null;
  _clock = 0; _nextFlash = 15; _flashAge = -1; _flashAmp = 0; _flashCount = 0; _hit = false; _rumbles = [];
  get on() { return this.kind !== 'clear'; }
  set(kind, atOnce = false) {
    const was = this.kind;
    this.kind = kind === true ? 'rain' : KINDS.includes(kind) ? kind : 'clear';
    if (this.kind !== was) this._spell = 0;
    if (atOnce) {
      [this.rain, this.ground] = FALLS[this.kind]; this.storm = this.kind === 'storm' ? 1 : 0; this.dust = this.kind === 'calima' ? 1 : 0;
      this.fall = this.cover = this.kind === 'snow' ? 1 : 0;
      // Who arrives in the middle of it finds that it has rained mud before.
      if (this.dust) this.mud = Math.max(this.mud, .7);
    }
    if (this.kind === 'storm') this._nextFlash = Math.min(this._nextFlash, 4);
    if (!this.on) { this.flash = this.bolt = this.thunder = 0; this._flashAge = -1; this._rumbles = []; }
    this.share();
  }
  share() {
    today.kind = this.kind;
    wet.uRain.value = this.rain;
    wet.uWet.value = this.ground;
    wet.uGust.value = this.gust;
    wet.uFlash.value = this.flash;
    wet.uStorm.value = this.storm;
    wet.uDust.value = this.dust;
    wet.uMud.value = this.mud;
  }
  /** Whether mud is coming down. */
  get muddy() { const t = this._spell - SHOWER.first; return this.kind === 'calima' && t >= 0 && t % SHOWER.every < SHOWER.lasts; }
  /** Returns and clears any pending thunder. Above 1 it cracks close by. */
  consumeThunder() { const v = this.thunder; this.thunder = 0; return v; }
  /** Says whether the light has changed. */
  step(dt) {
    const was = this.rain, dull = this.storm, dusty = this.dust, fell = this.fall, snowing = this.kind === 'snow';
    this.fall = towards(fell, snowing ? 1 : 0, dt / 5);
    // settles in a minute or so; melts more slowly in the dry than in rain
    this.cover = towards(this.cover, snowing ? 1 : 0, dt / (snowing ? 60 : this.kind === 'rain' || this.kind === 'storm' ? 20 : 45));
    if (this.kind === 'calima') this._spell += dt;
    const muddy = this.muddy, [falls, soaks] = muddy ? MUD : FALLS[this.kind];
    this.rain = towards(was, falls, dt / 5);
    this.storm = towards(dull, this.kind === 'storm' ? 1 : 0, dt / 7);
    this.ground = towards(this.ground, soaks, dt / (soaks > this.ground ? 9 : 40));
    this.dust = towards(dusty, this.kind === 'calima' ? 1 : 0, dt / 10);
    if (muddy) this.mud = Math.min(1, this.mud + this.rain * dt / 10);
    else if (this.rain > .5) this.mud = Math.max(0, this.mud - this.rain * dt / 30);
    this._clock += dt;
    wet.uTime.value = (wet.uTime.value + dt) % 600;
    // Gentle wind-gust modulation during rain, squalls in a storm.
    if (this.rain > 0) {
      const t = this._clock;
      const wave = .5 + .34 * Math.sin(t * .37) + .24 * Math.sin(t * .83 + 1.4) + .16 * Math.sin(t * 1.9 + 2.7);
      this.gust = this.rain * (clamp(.3 + .7 * wave, 0, 1) + this.storm * clamp(.35 + .4 * wave, 0, .8));
    } else this.gust = 0;
    // The dust comes on a warm wind from the south.
    if (this.dust) this.gust = Math.max(this.gust, this.dust * (.25 + .12 * Math.sin(this._clock * .29) + .08 * Math.sin(this._clock * .71 + 2)));
    if (this.rain > .65) {
      if (this._flashAge >= 0) this.glow(this._flashAge += dt);
      else {
        this.flash = this.bolt = 0;
        this._nextFlash -= dt;
        if (this._nextFlash <= 0) this.spark();
      }
    } else {
      this.flash = this.bolt = 0;
      this._flashAge = -1;
    }
    for (const r of this._rumbles) r.wait -= dt;
    while (this._rumbles[0]?.wait <= 0) { const { amp } = this._rumbles.shift(); if (this.rain > .3) this.thunder = Math.max(this.thunder, amp); }
    this.share();
    return this.rain !== was || this.storm !== dull || this.dust !== dusty || this.fall !== fell;
  }
  /** Sheet lightning far off, or in a storm mostly a bolt. */
  spark() {
    const n = ++this._flashCount, h = hash1(n), stormy = this.storm > .6;
    this._flashAge = 0;
    this._hit = stormy && !this.calm && !!this.strike && hash1(n * 2.3 + 5) < .72;
    const far = this._hit ? this.strike() : stormy ? 2600 + 1800 * h : 0;
    this._flashAmp = this._hit ? clamp(1.06 - far / 6000, .5, 1) : .55 + .3 * h;
    this._nextFlash = stormy ? 4 + 9 * hash1(n * 3.1 + 7) : 16 + 18 * hash1(n * 3.1 + 7);
    this._rumbles.push(far ? { wait: far / 343, amp: clamp(1.75 - far / 1500, .45, 1.5) } : { wait: 2.2 + 2.6 * hash1(n * 5.7 + 13), amp: .4 + .5 * h });
    this._rumbles.sort((a, b) => a.wait - b.wait);
  }
  glow(a) {
    if (this.calm) { this.flash = a < 1.6 ? .16 * Math.sin(a / 1.6 * Math.PI) ** 2 * this.rain : 0; if (a >= 1.6) this._flashAge = -1; return; }
    const p1 = Math.exp(-(((a - .055) / .045) ** 2)), p2 = .68 * Math.exp(-(((a - .21) / .09) ** 2)), tail = Math.max(0, 1 - a / .62) * .25;
    this.flash = a < .62 ? clamp((p1 + p2 + tail) * this._flashAmp, 0, 1) * this.rain : 0;
    this.bolt = this._hit && a < .62 ? clamp(p1 + p2 * 1.2 + tail * .8, 0, 1) : 0;
    if (a >= .62) this._flashAge = -1;
  }
}

/** For ground shaders: noise by place, and the rings that drops leave in standing water. */
export const noiseGLSL = 'float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }\n';
export const wetGLSL = `uniform float uWet,uRain,uTime; float pool,locWet;
vec2 rings(vec2 p){ vec2 s=vec2(0.); for(int i=0;i<2;i++){ vec2 q=p*(i==0?2.3:3.4)+float(i)*7.3, c=floor(q); float h=h2(c), a=fract(uTime*(.9+.5*h)+h*17.);
  vec2 o=fract(q)-.5-(vec2(h2(c+3.),h2(c+8.))-.5)*.4; float d=length(o), r=a*.36; s+=o/max(d,.01)*sin((d-r)*46.)*(1.-smoothstep(0.,.085,abs(d-r)))*(1.-a); } return s*uRain; }\n`;
/** The picture's alpha tells the finishing pass how much a spot mirrors: 1 is dry. */
export const mirrorGLSL = '#include <dithering_fragment>\nif(uWet>0.) gl_FragColor.a=1.-locWet*mix(.5,.98,pool);';

/** Falling drops: one draw, a box of streaks that travels with the eye. */
export function makeRain(scene, hi) {
  const N = hi ? 3200 : 1100, MOST = Math.round(N * 1.7), box = [26, 15, 26], g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(MOST * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1,0,0, 1,0,0, 1,1,0, -1,1,0]), 3)); g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = 0;
  const U = { uEye: { value: new THREE.Vector3() }, uFall: { value: new THREE.Vector3() }, uGo: { value: new THREE.Vector3() }, uTone: { value: new THREE.Color() }, uPx: { value: .001 }, uDry: { value: 0 },
    // The bus or tram one sits in: each piece's middle, heading, half width and half length, and floor height.
    uCab: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, uCabS: { value: Array.from({ length: 5 }, () => new THREE.Vector3()) } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 seed; uniform vec3 uEye,uFall,uGo; uniform float uPx,uDry; uniform vec4 uCab[5]; uniform vec3 uCabS[5]; varying float vA; varying vec2 vQ;
    void main(){ vec3 B=vec3(${box.map(v => v.toFixed(1)).join()}); vec3 p=mod(seed.xyz*B+uFall*(.9+.2*seed.w)-uEye,B)-B*.5+uEye;
      vec3 dir=normalize(uGo), to=p-uEye; float d=length(to), len=.22+.3*seed.w; vec3 side=normalize(cross(dir,to)+1e-5); float w=max(.0022,uPx*d*.62);
      vA=(.0022/w*.75+.25)*smoothstep(.7+uDry,2.2+uDry*.8,d)*(1.-smoothstep(9.,13.,d)); vQ=vec2(position.x,position.y);
      for(int i=0;i<5;i++){ vec2 c=p.xz-uCab[i].xy; if(uCabS[i].x>0. && abs(c.x*uCab[i].w-c.y*uCab[i].z)<uCabS[i].x && abs(c.x*uCab[i].z+c.y*uCab[i].w)<uCabS[i].y && p.y<uCabS[i].z+2.8) vA=0.; }
      gl_Position=projectionMatrix*viewMatrix*vec4(p+dir*len*(position.y-.5)+side*w*position.x,1.); }`,
    fragmentShader: `uniform vec3 uTone; varying float vA; varying vec2 vQ; void main(){ float a=vA*max(0.,1.-vQ.x*vQ.x)*smoothstep(0.,.35,vQ.y)*smoothstep(0.,.2,1.-vQ.y); gl_FragColor=vec4(uTone,a*.34);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 20; o.visible = false; scene.add(o);
  const fall = U.uFall.value, speed = new THREE.Vector3(1.1, -8.6, .5);
  return { mesh: o, /** No drop falls inside these: [x, z, yaw, half width, half length, floor]. */ set roofs(list) { U.uCabS.value.forEach((v, i) => { const r = list[i]; v.set(r?.[3] ?? 0, r?.[4] ?? 0, r?.[5] ?? 0); if (r) U.uCab.value[i].set(r[0], r[1], Math.sin(r[2]), Math.cos(r[2])); }); }, /** Under a roof no drop falls close by. */ set dry(on) { U.uDry.value = on ? 1.3 : 0; }, step(dt, rain, me, cam, haze, dark, height) {
    o.visible = rain > .02; if (!o.visible) return;
    const gust = wet.uGust.value;
    speed.set(1.1 + gust * 2.8, -8.6 - gust * 1.4, .5 + gust * 1.2);
    g.instanceCount = Math.ceil(N * rain * (1 + .7 * wet.uStorm.value));
    // Kept small, or the drops would jitter after a long shower.
    fall.addScaledVector(speed, dt); fall.set(fall.x % 2600, fall.y % 1500, fall.z % 2600);
    U.uEye.value.copy(cam.position);
    // A rider sees the drops come at them: the streaks lean with the speed.
    U.uGo.value.copy(speed); U.uGo.value.x -= Math.sin(me.yaw) * me.v * .8; U.uGo.value.z += Math.cos(me.yaw) * me.v * .8;
    U.uTone.value.copy(haze).multiplyScalar(1.5).addScalar(.05 + dark * .16 + wet.uFlash.value * .22);
    // mud falls darker and browner than water
    const mud = wet.uDust.value; U.uTone.value.r *= 1 - .3 * mud; U.uTone.value.g *= 1 - .46 * mud; U.uTone.value.b *= 1 - .6 * mud;
    U.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, height);
  } };
}
