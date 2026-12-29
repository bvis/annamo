import { clock, euros } from '../player/courier.js';
import { PHONE } from '../shared/util.js';
import { formatDistance } from './mapSearch.js';

/** The parcel on its way: where to and how much time is left, and what is said about it.
    `courier()` is null until its plan has come; `here()` is where the rider is on the map. */
export function makeDelivery({ $, courier, me, here, store, sound, say }) {
  const chip = $('#job'), time = $('#jobTime'), to = $('#jobTo'), far = $('#jobFar');
  let warned = -9;
  function show() {
    const c = courier(), goal = c?.goal;
    chip.hidden = !goal;
    if (!goal) return;
    const at = here(), left = c.left, late = left !== null && left < 0;
    chip.classList.toggle('late', late);
    chip.classList.toggle('hurry', left !== null && left >= 0 && left < 60);
    time.textContent = left === null ? '' : late ? '+' + clock(-left) : clock(left);
    to.textContent = goal.name;
    const errand = !c.carrying ? 'Pick up' : late ? 'Late' : 'Deliver';
    far.textContent = `${errand} · ${formatDistance(Math.hypot(goal.x - at.x, goal.z - at.z))}`;
  }
  function paid(c, n) {
    store.set('courier', c.record);
    sound.bell();
    const title = n.late ? 'Delivered, but late' : n.record ? 'Delivered, your best time' : 'Delivered';
    const tip = n.tip ? `, ${euros(n.tip)} of it tip` : '';
    say(title, `${clock(n.paid.t)} min · ${euros(n.sum)}${tip}. ${PHONE ? 'The menu has' : 'J shows'} more parcels`, 7000);
  }
  return {
    show,
    drop() {
      if (!courier()?.on) return;
      courier().drop();
      show();
    },
    /** Looked at a few times a second, above ground. `now` is the time of the game in seconds. */
    step(now) {
      const c = courier();
      if (!c?.on) return;
      const n = c.step(me.x, me.z, me.v, me.travel);
      if (n?.stop) {
        if (now - warned > 4) { warned = now; say('Slow down', c.carrying ? 'Stop here to deliver' : 'Stop here to pick up'); }
      } else if (n?.got) {
        sound.bell();
        say(`You have ${n.got.parcel}`, `${clock(n.got.allowed)} min to ${n.got.to.name}`, 5200);
      } else if (n?.paid) paid(c, n);
      show();
    }
  };
}
