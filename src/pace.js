/* Automatic on mobile, optional elsewhere: how sharp the picture is drawn while riding. The aim is an even 60 a second. When
   pictures come slower, the game draws fewer dots, and looks whether that helped. If it did not, because the phone saves power or
   something else holds it up, the sharpness comes back: a blurred picture that is no faster helps nobody. */
const STEP = .12, LOOK = 1.2, SMOOTH = .0178, FINE = .0195, SLOW = .03; // seconds: how long to look, and how long a frame takes
export class Pace {
  scale = 1; min = .5; // never softer than this
  constructor() { this.rest = 12; this.rose = false; this.sum = this.n = this.still = this.wait = 0; this.from = null; this.patience = 60; this.skip = false; }
  /** One frame of `raw` seconds. Says whether the scale has changed. */
  step(raw) { const was = this.scale; this.look(raw); return this.scale !== was; }
  look(raw) {
    if (raw > .12) return; // a hitch, or a pause: says nothing about the picture
    this.wait -= raw; this.sum += raw; this.n++;
    if (this.sum < LOOK) return;
    const mean = this.sum / this.n; this.sum = this.n = 0;
    if (this.skip) { this.skip = false; return; } // the moment after a change is not typical
    if (mean < SMOOTH) { // after a while, try a sharper one
      this.from = null; this.rose = false; this.still += LOOK;
      if (this.scale < 1 && this.still > this.rest) { this.rose = true; this.set(this.scale + STEP); }
      return;
    }
    this.still = 0;
    if (mean < FINE) return;
    if (this.rose) { this.rose = false; this.rest = Math.min(600, this.rest * 3); this.set(this.scale - STEP); return; } // too sharp after all
    // Two steps draw some 40 % fewer dots. If that gains nothing, dots are not what holds it up.
    if (this.from?.steps === 2) {
      const { from } = this; this.from = null;
      if (mean > from.mean * .93) { this.set(from.scale); this.wait = this.patience; this.patience = Math.min(600, this.patience * 2); return; }
    }
    // 40 a second and sharp beats 60 and blurred.
    if (this.wait > 0 || this.scale <= this.min || this.scale < (mean > SLOW ? .53 : .77)) return;
    this.from ??= { mean, scale: this.scale, steps: 0 }; this.from.steps++;
    this.set(this.scale - STEP);
  }
  set(v) { this.scale = Math.min(1, Math.max(this.min, v)); this.skip = true; this.still = 0; }
}

// Use deadlines rather than counting refreshes on 60/90/120 Hz displays.
// Try 60 again periodically so a busy junction can't cap the whole ride.
export class MobileClock {
  next=0;
  rate=60;
  reset(){ this.next=this.count=this.start=0; this.rate=60; }
  due(now){
    if(now<this.next-1) return false;
    if(!this.next || now-this.next>250){
      this.reset();
      this.start=this.next=now;
    } else {
      this.count++;
      const elapsed=now-this.start;
      if(elapsed>=(this.rate===60?4000:15000)){
        const before=this.rate;
        if(this.rate===30) this.rate=60;
        else if(this.count*1000/elapsed<38) this.rate=30;
        if(before!==this.rate) this.next=now;
        this.start=now;
        this.count=0;
      }
    }
    const step=1000/this.rate;
    this.next+=step;
    if(this.next<=now) this.next=now+step;
    return true;
  }
}
