import { TRAM } from '#city/facts';
import { busMark } from './operators.js';
import { transitNow } from './transitClock.js';
/* The panels of a ride: what comes at a stop, the bar with the next stop, and the list of stops ahead. */
export const colorOf = (net, op) => net === 'tram' ? TRAM.mark : busMark(op);
const minutes = s => s < 45 ? 'now' : Math.round(s / 60) + ' min';
const part = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
/** A row to press. */
function button(parts, press) { const b = document.createElement('button'); b.type = 'button'; b.append(...parts); b.onclick = () => { b.blur(); press(); }; return b; }

export class RidePanels {
  constructor(el) { this.el = el; }
  hideStop() { this.el.stop.hidden = this.el.board.hidden = true; }
  hideRide() { this.el.bar.hidden = this.el.list.hidden = true; }
  /** The arrivals at a stop, drawn again only when they read differently. skip(row, seconds) is called to jump ahead to one. */
  arrivals({ net, stop }, rows, skip) {
    const { el } = this, now = transitNow(), text = JSON.stringify(rows.map(r => [r.line, r.to, minutes(r.wait)]));
    el.stop.hidden = false; el.stopName.textContent = stop.name || 'Stop';
    if (el.rows.dataset.text === text) return;
    el.rows.dataset.text = text;
    el.rows.replaceChildren(...rows.map(r => {
      const mark = part('i', r.line); mark.style.background = colorOf(net, r.op);
      const wait = r.wait > 45 ? minutes(r.wait) + (r.at - now > 45 ? ' · skip' : '') : 'now';
      const b = button([mark, part('span', r.to), part('small', wait)], () => skip(r, r.at - transitNow() - 12));
      b.setAttribute('aria-label', `Line ${r.line} to ${r.to}, ${minutes(r.wait)}. Skip the wait`); return b;
    }));
    if (!rows.length) el.rows.textContent = 'No more services for now';
  }
  /** `text` says which vehicle can be boarded, if any. */
  board(text) { this.el.board.hidden = !text; if (text) this.el.boardText.textContent = text; }
  bar(text, canLeave) { this.el.barText.textContent = text; this.el.out.hidden = !canLeave; }
  /** The stops ahead: [name, seconds until there, what to do]. */
  stops(rows) {
    this.el.list.hidden = false;
    this.el.listRows.replaceChildren(...rows.map(([name, seconds, press]) => button([name, part('small', minutes(seconds))], press)));
    if (!rows.length) this.el.listRows.textContent = 'This is the last stop';
  }
}
