import { clock, euros, fee, limit } from '../player/courier.js';
import { ordinary } from '../player/travel.js';
import { formatDistance } from './mapSearch.js';
/* The page "Modes" of the menu: one of them at a time, and the courier's jobs below. `courier()` is null until its plan has come. */
export function wireModes({ $, courier, by, here, choose, take, drop }) {
  const inputs = [...document.querySelectorAll('#modes input')], board = $('#jobs'), list = $('#jobList'), head = $('#jobHead'), sum = $('#jobSum'), more = $('#jobMore'), quit = $('#jobQuit');
  const el = (tag, text, box) => { const e = document.createElement(tag); e.textContent = text; box?.append(e); return e; };
  for (const i of inputs) i.addEventListener('change', () => { if (i.checked) choose(i.value); });
  const ride = () => ordinary(by()) ? by() : 'bike';
  function draw(mode) {
    for (const i of inputs) i.checked = i.value === mode;
    board.hidden = mode !== 'courier'; if (board.hidden) return;
    const c = courier(); list.textContent = ''; more.hidden = !c || c.on; quit.hidden = !c?.on; sum.textContent = '';
    if (!c) { head.textContent = 'Looking for parcels…'; return; }
    if (c.record.done) sum.textContent = `${c.record.done} delivered, ${euros(c.record.earned)} earned.`;
    if (c.on) { const j = c.job; head.textContent = c.carrying ? `On your way with ${j.parcel}` : 'Your next parcel'; sum.textContent = `${c.carrying ? `To ${j.to.name}, ${j.to.street}. ${c.left >= 0 ? clock(c.left) + ' left.' : 'It is late, but still expected.'} The map does not take you anywhere until it is delivered.` : `Pick up ${j.parcel} at ${j.from.name}, ${j.from.street}. The clock starts there.`}`; return; }
    const w = ride(), at = here(); head.textContent = 'Parcels near you';
    for (const r of c.offers(at.x, at.z)) {
      const b = document.createElement('button'), best = c.best(r, w); b.type = 'button'; b.className = 'job';
      el('b', `${r.from.name} → ${r.to.name}`, b);
      el('span', `${r.from.parcel[0].toUpperCase() + r.from.parcel.slice(1)} · ${formatDistance(r.m)} · ${clock(limit(r.m, w))} min · ${euros(fee(r.m))} and tip`, b);
      el('span', `Pickup ${formatDistance(Math.hypot(r.from.x - at.x, r.from.z - at.z))} from here${best ? ` · best ${clock(best)}` : ''}`, b);
      b.addEventListener('click', () => take({ ...r, parcel: r.from.parcel })); list.append(b);
    }
  }
  more.addEventListener('click', () => { courier()?.more(); draw('courier'); });
  quit.addEventListener('click', () => { drop(); draw('courier'); });
  return draw;
}
