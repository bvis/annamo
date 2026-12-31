import { Sheet } from '../../../src/landmarks/kit.js';
import { once } from '../../../src/landmarks/once.js';
/* The terminals of the airport, on the outlines of the land registry and at the heights of the laser survey: walls of glass between slim
   posts and pale floors under flat white roofs. Drawn by eye. */
const glass = once(() => {
  const s = new Sheet(6, 8, 48); s.tall = true; s.r(0, 0, 6, 8, '#d9dcda');
  for (const y of [0, 4]) { s.r(0, y + .35, 6, 3.3, '#3f6274'); s.r(0, y + 2.6, 6, .5, '#567c8d'); for (let i = 0; i < 4; i++) s.r(i * 1.5, y + .35, .09, 3.3, '#aeb8bc'); }
  return s;
});
export function terminal(w, units) {
  w.clad(units, glass(), u => u.h).roofs(units, u => u.h, '#e4e3dd');
}
