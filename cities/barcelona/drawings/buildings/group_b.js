import { block, box, entrance } from './kit.js';
import { rotonda, blaugrana, blauPorch, gel, claretCrown, claretFront, congressos } from './group_b_extra.js';
/* Notable buildings, group b. By the number of the house on the map. */

/* La Rotonda: ochre stucco with carved stone round the windows over a stone ground floor, a wavy painted top, the tower on the corner. */
const laRotonda = (w, units) => block(w, units, {
  wall: { skin: 'render', color: '#d99f3f', trim: '#e3d9c4', window: 'arch', balcony: true, iron: '#7d8574', w: 3.3, h: 4.1 },
  ground: { skin: 'stone', color: '#b9ac94', trim: '#d8cdb6', open: 'arch', w: 3.8, h: 4.4 },
  crown: { type: 'cornice', color: '#e3d9c4' }, roof: { color: '#b5785a' },
  extra: rotonda,
});

/* L'Illa Diagonal, Moneo and Solà-Morales 1993, from a photograph: a long stepped block of pale granite, an even grid of small dark
   windows and a dark glazed foot. */
const illa = (w, units) => block(w, units, {
  wall: { skin: 'stone', color: '#d3cdc4', trim: '#bdb7ae', window: 'small', iron: '#3f4449', glass: '#1c2b3d', w: 2.1, h: 3.4 },
  ground: { skin: 'panels', color: '#43433f', trim: '#d3cdc4', open: 'glass', iron: '#2e3234', w: 5.4, h: 5.2, plinth: '#77736b' },
  crown: { type: 'parapet', color: '#d3cdc4' }, roof: { color: '#aba79d' },
  part: u => u.area < 90 && u.h > 29 ? { ground: null, wall: { skin: 'panels', color: '#c9c4bb', window: 'none' }, crown: { type: 'none' } } : {},
  doors: [{ x: -2160, z: -795, width: 14, height: 5, text: "L'ILLA DIAGONAL", board: { bg: '#d3cdc4', ink: '#3d3d3a', h: 1.3 }, canopy: { out: 2, color: '#6d7377' }, frame: '#5d6468' }],
});

/* The palaces of Barça by the Camp Nou. */
const palau = (w, units) => { blaugrana(w, units); const porch = units.reduce((a, u) => u.area < a.area ? u : a), door = entrance(w, [porch.ring], { x: -3398, z: 280, width: 9, height: 3, text: 'PALAU BLAUGRANA', board: { bg: '#004d98', ink: '#f4f1e8', h: .9 }, frame: '#4a525a', at: 3.4 }); if (door) blauPorch(w, door.F, door.u, porch.base - w.base); };
const icePalace = (w, units) => { gel(w, units); entrance(w, units.map(u => u.ring), { x: -3478, z: 182, width: 7, height: 3.2, text: 'PALAU DE GEL', board: { bg: '#004d98', ink: '#ffffff', h: 1.1 }, frame: '#8e979f', canopy: { out: 1.8, color: '#a50044' }, at: 3.7 }); };

/* Col·legi Claret and the church of the Immaculate Heart of Mary: brick with stone dressings, a tiled dome, the church's front. */
const claret = (w, units) => block(w, units, {
  wall: { skin: 'brick', color: '#ab6a4c', trim: '#ddcba4', window: 'arch', w: 3.2, h: 3.8, band: [.2, '#ddcba4'] },
  ground: { skin: 'stone', color: '#c2ac84', trim: '#ddcba4', open: 'grille', w: 3.6, h: 4.2 },
  crown: { type: 'cornice', color: '#ddcba4' }, roof: { color: '#a9593f' },
  part: u => u.h < 8 ? { wall: { skin: 'brick', color: '#a46348', window: 'none', w: 4, h: 3 }, ground: null, crown: { type: 'parapet', color: '#ddcba4' }, roof: { color: '#b9a58a' } } : u.h > 21 && u.area < 100 ? { wall: { skin: 'brick', color: '#ab6a4c', window: 'pair', w: 3, h: 3.5 }, roof: { type: 'tile', rise: 2.2 } } : {},
  extra: (w, units) => {
    claretCrown(w, units, 468, -2655);
    // the church's own front, at the south-east end of its nave, towards the street it is named for
    claretFront(w, { x: 488.4, z: -2631.6, yaw: .813 }, units[0].base - w.base);
  },
});

export const BUILDINGS = {
  2356993: { build: laRotonda },
  2881012: { build: illa },
  2684164: { build: congressos },
  942931: { build: palau },
  8077782: { build: icePalace },
  3023869: { build: claret },
};
