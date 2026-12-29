/* Windows and front doors of Rome, drawn where the other city has photographs of its own. By eye, not from photographs.
   A house keeps one color of shutter, so each color has its set of letters: green o s w d a, brown R P G D A. See FRONTS in facts.js.
   Measures are hundredths of a sheet, y from the top, as in src/buildings/facadeSheets.js. */
const STONE = '#e6dcc6', SASH = '#e4ddcc', GREEN = '#46543f', BROWN = '#5f4936';
const raised = { h: 175, g: 205, t: 30 }, proud = { ...raised, h: 205 };
const LEDGE = ['rgba(0,0,0,.35)', 'rgba(0,0,0,0)'];

/** A window in its frame, with louvered shutters: folded back on the wall, closed, or closed with the lower flaps pushed out.
    top: gable, ledge, arch or none; door: down to the floor of a balcony; plain: a thin frame of plaster. */
const window = (wood, { top = 'none', door = false, plain = false } = {}) => ({ Tile, slats }, v) => {
  const t = new Tile(), x = 34, w = 32, y = plain ? 24 : 21, foot = door ? 98 : plain ? 73 : 77, h = foot - y, edge = plain ? 2 : 4, leaf = 15;
  t.r(x - edge, y - edge, w + edge * 2, h + edge, STONE, plain ? { h: 142, g: 215, t: 130 } : raised);
  t.glass(x, y, w, h, v); t.deep = [x, y, w, h, .22];
  for (const a of [0, w / 2 - 1, w - 2]) t.r(x + a, y, 2, h, SASH, { h: 88, g: 120 });
  t.r(x, y + h * .3, w, 1.6, SASH, { h: 88, g: 120 }); if (door) t.r(x, 82, w, 16, SASH, { h: 84, g: 130 });
  if (top === 'arch') t.p(c => { c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + 11); c.quadraticCurveTo(x + w / 2, y - 9, x, y + 11); }, STONE, raised);
  if (v === 0) for (const a of [x - edge - leaf + 1, x + w + edge - 1]) { slats(t, a, y - .5, leaf, h + 1, wood, door ? 38 : 29); t.shade(a, y + h + .5, leaf, 1.5, ...LEDGE); }
  else {
    const flap = v === 1 ? h * .34 : 0;
    for (const a of [0, w / 2 + .2]) slats(t, x + a, y, w / 2 - .2, h - flap, wood, door ? 30 : 22);
    if (flap) { t.shade(x, y + h - flap, w, 4, 'rgba(0,0,0,.6)', 'rgba(0,0,0,0)'); for (const a of [-.6, w / 2 + .2]) { t.r(x + a, y + h - flap + 3, w / 2 + .4, flap - 5, wood, { h: 190, g: 150 }); for (let i = 0; i < 9; i++) t.r(x + a + 1, y + h - flap + 3.6 + i * (flap - 5) / 9, w / 2 - 1.6, .7, 'rgba(255,255,255,.13)', { h: 200, g: 160 }); } }
  }
  if (top === 'gable' || top === 'ledge') {
    t.r(28, y - 8.5, 44, 3.4, STONE, proud); t.shade(28, y - 5.1, 44, 3, ...LEDGE);
    if (top === 'gable') { t.p(c => { c.moveTo(27, y - 8.5); c.lineTo(50, y - 18.5); c.lineTo(73, y - 8.5); }, STONE, { ...raised, h: 205 }); t.p(c => { c.moveTo(35, y - 9.8); c.lineTo(50, y - 16); c.lineTo(65, y - 9.8); }, '#d3c7ac', { ...raised, h: 160 }); }
  }
  if (!door) { t.r(x - edge - 3, foot, w + edge * 2 + 6, 3.2, STONE, plain ? { ...proud, h: 185 } : proud); t.shade(x - edge - 3, foot + 3.2, w + edge * 2 + 6, 3.6, ...LEDGE); if (!plain) for (const a of [x - edge, x + w]) t.r(a, foot + 3.2, 4, 4.6, STONE, raised); }
  return t;
};
/** Glass from side to side under a roller of wooden slats, as on blocks of flats since the thirties. */
const wide = ({ Tile, slats }, v) => {
  const t = new Tile(); t.shade(0, 0, 100, 16, 'rgba(0,0,0,.4)', 'rgba(0,0,0,.05)'); t.glass(14, 14, 72, 80, v); t.deep = [14, 14, 72, 80, .5];
  for (const x of [14, 37, 61, 83.6]) t.r(x, 14, 2.4, 80, '#e9e5da', { h: 90, g: 90 });
  const down = [9, 34, 80][v]; slats(t, 14, 14, 72, down, '#a98a5f', Math.round(down / 2)); t.shade(14, 14 + down, 72, 5, 'rgba(0,0,0,.45)', 'rgba(0,0,0,0)'); return t;
};
const set = wood => ({ gable: window(wood, { top: 'gable' }), framed: window(wood, { top: 'ledge' }), plain: window(wood, { plain: true }), door: window(wood, { door: true, top: 'ledge' }), arched: window(wood, { door: true, top: 'arch' }) });
const green = set(GREEN), brown = set(BROWN);
/** By the letters of OPEN in src/buildings/facadeSheets.js; the rest stay as they are for everybody. */
export const WINDOWS = {
  o: green.gable, s: green.framed, w: green.plain, d: green.door, a: green.arched,
  R: brown.gable, P: brown.framed, G: brown.plain, D: brown.door, A: brown.arched, U: wide,
};

/** The portone: two tall leaves of panelled wood in travertine, the one to walk through a little ajar in none. */
const portone = (wood, { arch = false, blocks = false, light = false } = {}) => t => {
  const x = 28, w = 44, y = arch ? 34 : 20, dark = 'rgba(20,12,6,.5)', way = c => { c.moveTo(x, 100); c.lineTo(x, y); if (arch) c.arc(50, y, w / 2, Math.PI, 0); else c.lineTo(x + w, y); c.lineTo(x + w, 100); };
  if (blocks) for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const long = i % 2 ? 13 : 17; t.r(s < 0 ? x - long : x + w, 5 + i * 7.9, long, 7.3, STONE, { h: 185, g: 205, t: 40 }); }
  else { t.r(x - 9, 10, w + 18, 90, STONE, raised); t.r(x - 13, 6, w + 26, 5, STONE, proud); t.shade(x - 13, 11, w + 26, 4, ...LEDGE); }
  if (arch && blocks) for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + (i + .06) / 9), b = Math.PI * (1 + (i + .94) / 9), R = w / 2; t.p(c => { c.arc(50, y, R + (i === 4 ? 13 : 9.5), a, b); c.arc(50, y, R, b, a, true); }, STONE, { h: i === 4 ? 215 : 188, g: 205, t: 40 }); }
  t.p(way, wood, { h: 92, g: 120 });
  t.c.save(); t.c.beginPath(); way(t.c); t.c.clip();
  if (light) { const top = arch ? y : y + 16; t.r(x, arch ? y - w / 2 : y, w, arch ? w / 2 : 16, '#232c30', { h: 70, g: 30 }); for (let i = 1; i < 8; i++) { if (arch) { t.c.strokeStyle = '#191b1a'; t.c.lineWidth = 1; t.c.beginPath(); t.c.moveTo(50, y); t.c.lineTo(50 + 24 * Math.cos(Math.PI * (1 + i / 8)), y + 24 * Math.sin(Math.PI * (1 + i / 8))); t.c.stroke(); } else t.r(x + i * w / 8 - .4, y, .8, 16, '#191b1a', { h: 90 }); } t.r(x, top - 1, w, 3, wood, { h: 130, g: 130 }); }
  const from = light ? (arch ? y + 3 : y + 20) : arch ? y - 10 : y + 3, rows = 4, tall = (97 - from) / rows;
  for (let i = 0; i < 2; i++) for (let k = 0; k < rows; k++) { const X = x + 3 + i * (w / 2 - .5), Y = from + k * tall, W = w / 2 - 6, T = tall - 2.6; t.r(X, Y, W, T, dark, { h: 70, g: 130 }); t.r(X + 1, Y + 1, W - 2, T - 2, wood, { h: 112, g: 115 }); t.r(X + 1, Y + 1, W - 2, .5, 'rgba(255,235,205,.28)', { h: 120, g: 110 }); }
  t.c.restore();
  t.r(49.6, arch ? (light ? y : y - w / 2) : light ? y + 18 : y, .8, 100, 'rgba(0,0,0,.75)', { h: 40 }); t.shade(x, arch ? y - w / 2 : y, w, 7, 'rgba(0,0,0,.5)', 'rgba(0,0,0,0)');
  for (const s of [-1, 1]) t.p(c => c.arc(50 + s * 3.4, 66, 1.3, 0, 7), '#b8954e', { h: 200, g: 60 }); // brass knobs
  t.r(x, 97, w, 3, '#cfc6b2', { h: 150, g: 160 });
  // brass bell plate, and the number on marble
  t.r(x + w + 3, 58, 4, 11, '#b8954e', { h: 200, g: 70 }); for (let i = 0; i < 6; i++) t.r(x + w + 3.7, 59.2 + i * 1.6, 2.6, .8, '#4a3a1c', { h: 180 });
  t.r(x - 8, 40, 6.4, 5, '#f2efe7', { h: 200, g: 90 }); t.c.fillStyle = '#2b2b2b'; t.c.textAlign = 'center'; t.c.font = 'bold 4px serif'; t.c.fillText(String(17 + wood.charCodeAt(2) % 60), x - 4.8, 44);
};
/** The way into a block of the fifties: glass and brass between slabs of marble. */
const lobby = t => {
  t.r(12, 10, 76, 90, '#8c8a80', { h: 160, g: 60 }); for (const [a, b] of [[14, 30], [46, 18], [71, 24]]) t.r(a, b, 10, .5, 'rgba(255,255,255,.35)', { h: 160, g: 60 }); t.r(8, 6, 84, 5, '#d8d3c6', proud); t.shade(8, 11, 84, 4, ...LEDGE);
  t.glass(25, 18, 50, 80, 0); t.deep = [25, 18, 50, 80, .4]; for (const x of [25, 49, 73]) t.r(x, 18, 2, 80, '#a8864a', { h: 130, g: 55 }); t.r(25, 34, 50, 2, '#a8864a', { h: 130, g: 55 }); t.r(25, 94, 50, 4, '#a8864a', { h: 130, g: 55 });
  for (const x of [45.5, 53]) t.r(x, 56, 1.4, 14, '#d1b06a', { h: 200, g: 40 }); t.r(79, 55, 5, 13, '#b8954e', { h: 200, g: 70 });
};
export const DOORS = {
  doo1: portone('#3f4a3a', { arch: true, blocks: true }), doo2: portone('#5a3d28', { light: true }), doo3: portone('#4b3323', { arch: true, light: true, blocks: true }),
  doo4: portone('#6d4a2d'), doo5: portone('#57402f', { arch: true, light: true }), doo6: lobby,
};
