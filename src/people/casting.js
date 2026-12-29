import { HOSPITAL, LABEL, listed } from '../buildings/places.js';
import { hospitalRoute } from '../traffic/neighbours.js';
import { CROWD } from './crowd.js';
import { ownerBody } from './dogs.js';
import { variants as BODIES } from './poses.js';
/* Which body a walker has, a number in CROWD.list: first the adults, of whom the first BODIES know how to stand and wait, then the medic, then children. */
export class Casting {
  constructor() {
    const list = CROWD.list; this.count = list.length;
    this.children = list.filter(p => !p.child).length;
    this.medic = list.findIndex(p => p.name.startsWith('Medical_'));
    this.adults = this.medic < 0 ? this.children : this.medic;
    this.hospitals = [...listed()].filter(place => place[3] === LABEL[HOSPITAL]);
  }
  /** Whoever leads a dog, by `r` from 0 to 1. */
  owner(r) { return ownerBody(r) % this.adults; }
  /** The friend of a walker: a child half the time. */
  companion(r) { return this.children < this.count && r < .5 ? this.children + Math.floor(2 * r * (this.count - this.children)) : Math.floor((r * 2 % 1) * BODIES); }
  first(r, { lead, dog, two }) {
    if (dog) return this.owner(r);
    return lead ? this.companion(r) : r * (two ? BODIES : this.adults) | 0;
  }
  /** Another body of the same sort. */
  again(q) {
    if (CROWD.list[q.w].child) return this.children + Math.floor(Math.random() * (this.count - this.children));
    if (q.mate || q.lead) return Math.random() * BODIES | 0;
    return q.dog ? this.owner(Math.random()) : Math.random() * this.adults | 0;
  }
  /** Cast only solo walkers on short loops beside a hospital. Recheck when a distant walker moves to a new block, never mid-stride. */
  hospital(q, round) {
    if (this.medic < 0 || q.mate || q.dog) return;
    if (q.w === this.medic) q.w = Math.floor(Math.random() * this.adults);
    if (Math.random() < .25 && hospitalRoute(round, this.hospitals)) q.w = this.medic;
  }
}
