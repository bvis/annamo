/* The inside of a bus or a tram, built only for the one somebody rides: in pieces that each follow their part of the vehicle. */
import { BUSES, TRAM } from '#city/facts';
import { THREE, ball, box, canvas, merge, rod, tint } from '../shared/util.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DOOR, SHAPES } from './rideLogic.js';

export const PIECES = {
  bus: [[-5.8, 5.8, 0]], bendy: [[-3.5, 5.8, 0], [-11.7, -3.5, -7.77]],
  tram: [[-16.4, -8.65, -14], [-8.65, -2.35, -5.5], [-2.35, 2.4, -.05], [2.4, 8.65, 5.5], [8.65, 16.4, 14]]
};
const TOP = 2.55, SILL = .92, HEAD = 2.12;
// A moulded part: a box with its edges rounded off, optionally leaning back.
const soft = (w, h, d, x, y, z, color, r = .03, lean = 0) => tint(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)).rotateX(lean).translate(x, y, z), color);
// Cabin surfaces carry their own light, from the lamps overhead, so that they look the same in any weather: brighter on top, darker low down and underneath.
function lit(g, floor, tile) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = n.getY(i), h = Math.min(1, Math.max(0, (p.getY(i) - floor) / 1.3));
    const k = ny > .6 ? .72 : ny < -.6 ? .55 : (nx > .6 ? .5 : .4) + .18 * h;
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
    uv[i * 2] = (Math.abs(ny) > .6 || nx <= .6 ? p.getX(i) : p.getZ(i)) / tile; uv[i * 2 + 1] = (Math.abs(ny) > .6 ? p.getZ(i) : p.getY(i)) / tile;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
/** A small repeating picture, drawn in greys and tints that the part's own colour multiplies. */
function weave(base, draw) {
  const c = canvas(256), g = c.getContext('2d'); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.fillStyle = base; g.fillRect(0, 0, 256, 256); draw(g, rnd);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const flecks = (g, rnd, n, colors, size) => { for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * size, 1 + rnd() * size); } };
// Speckled vinyl underfoot, grained panels with their joints, and the patterned moquette of the seats.
const floorCloth = () => weave('#d4d4d4', (g, r) => { flecks(g, r, 2600, ['#8e8e8e', '#f4f4f4', '#a9a9a9', '#6f6f6f'], 3); });
const panelling = () => weave('#f2f2f2', (g, r) => { flecks(g, r, 1800, ['#e2e2e2', '#fbfbfb', '#dadada'], 2); g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, 3, 256); g.fillStyle = '#fff'; g.fillRect(3, 0, 2, 256);
  for (const y of [8, 128]) for (const x of [12, 244]) { g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } });
const moquette = () => weave('#d8d8d8', (g, r) => { for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { const s = (y / 32) % 2 * 16;
    g.fillStyle = '#7c7c7c'; g.save(); g.translate(x + s + 8, y + 8); g.rotate(.79); g.fillRect(-6, -6, 12, 12); g.restore(); g.fillStyle = '#ffffff'; g.fillRect(x + s + 22, y + 20, 9, 4); g.fillStyle = '#9fc4ff'; g.fillRect(x + s + 4, y + 24, 5, 5); }
  flecks(g, r, 2400, ['#a8a8a8', '#f8f8f8', '#8a8a8a'], 2); });
const wheel = (x, y, z) => tint(new THREE.TorusGeometry(.21, .025, 8, 24).rotateX(-1.05).translate(x, y, z), '#181b1d');

export function buildCabin(scene, kind) {
  const shape = SHAPES[kind], tram = kind === 'tram', floor = shape.floor, w = shape.half;
  const trim = tram ? '#dfe3e2' : '#d9d5cc', seat = tram ? TRAM.seat : BUSES.seat, rail = '#e5b32a';
  const maps = [panelling(), floorCloth(), moquette()];
  const [paint, ground, cloth] = maps.map(map => new THREE.MeshBasicMaterial({ map, vertexColors: true }));
  const lamp = new THREE.MeshBasicMaterial({ color: '#f4f6ee', toneMapped: false }), dark = new THREE.MeshStandardMaterial({ color: '#1c2325', roughness: .3 });
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .25, emissive: '#6b4a00', emissiveIntensity: .45 });
  const glass = new THREE.MeshStandardMaterial({ color: '#9fc4c9', roughness: .05, metalness: .3, transparent: true, opacity: .13, depthWrite: false });
  const root = new THREE.Group(), doors = [], pieces = [];
  const sheet = canvas(512, 128), g = sheet.getContext('2d'), map = new THREE.CanvasTexture(sheet); map.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  PIECES[kind].forEach(([from, to, mid], n, all) => {
    const group = new THREE.Group(), parts = [], lights = [], bars = [], panes = [], under = [], fabric = [], z = a => mid - a; root.add(group);
    // A box from a0 to a1 along the vehicle, between heights y0 and y1 over the floor.
    const slab = (a0, a1, y0, y1, u, wide, color, into = parts) => { if (a1 - a0 > .01) into.push(box(wide, y1 - y0, a1 - a0, u, floor + (y0 + y1) / 2, z((a0 + a1) / 2), color)); };
    // A round bar between two places given as [u, height, a].
    const bar = (p, q, r = .018, color = rail, into = bars) => into.push(rod([p[0], floor + p[1], z(p[2])], [q[0], floor + q[1], z(q[2])], r, color));
    const round = (a, y, u, wide, high, long, color, r, lean, into = parts) => into.push(soft(wide, high, long, u, floor + y, z(a), color, r, lean));
    const inside = list => list.filter(a => a > from && a < to), doorsHere = inside(shape.doors), clear = a => doorsHere.every(d => Math.abs(a - d) > DOOR + .06);
    slab(from, to, -.08, 0, 0, w * 2 + .12, '#6d7276', under);
    slab(from, to, 0, .004, 0, .66, '#8b9094', under);
    slab(from, to, TOP, TOP + .07, 0, w * 2 + .12, trim);
    // The air duct down the middle, with its vents, and the sloping covers over the windows.
    round((from + to) / 2, TOP - .035, 0, .62, .07, to - from - .1, '#eeece6', .03);
    for (let a = from + .8; a < to - .4; a += 1.1) for (let k = 0; k < 4; k++) slab(a + k * .07, a + k * .07 + .03, TOP - .075, TOP - .069, 0, .34, '#8d9193');
    for (const side of [-1, 1]) {
      const open = shape.doors.filter(d => d > from && d < to && (tram || side > 0)).sort((a, b) => a - b); let at = from;
      for (const end of [...open.map(d => [d - DOOR, d + DOOR]), [to, to]]) {
        slab(at, end[0], 0, SILL, side * (w + .04), .08, trim);
        slab(at, end[0], 0, .14, side * (w - .01), .03, '#3c4042');
        slab(at, end[0], SILL - .04, SILL + .03, side * (w - .015), .05, '#8b9093');
        if (end[0] - at > .1) {
          // Windows with their rubber frames, and the small opening pane along the top.
          const n = Math.max(1, Math.round((end[0] - at) / 1.45)), wide = (end[0] - at) / n;
          for (let i = 0; i <= n; i++) slab(Math.max(at, at + i * wide - .045), Math.min(end[0], at + i * wide + .045), SILL, HEAD, side * (w + .03), .09, '#262b2d');
          slab(at, end[0], SILL, SILL + .05, side * (w + .03), .09, '#262b2d'); slab(at, end[0], HEAD - .05, HEAD, side * (w + .03), .09, '#262b2d');
          slab(at, end[0], 1.82, 1.84, side * (w + .02), .05, '#262b2d');
          panes.push(box(.008, HEAD - SILL, end[0] - at, side * (w + .05), floor + (SILL + HEAD) / 2, z((at + end[0]) / 2)));
        }
        at = end[1];
      }
      slab(from, to, HEAD, TOP, side * (w + .04), .08, trim);
      round((from + to) / 2, HEAD + .17, side * (w - .09), .2, .3, to - from - .2, '#e7e4dd', .08);
      // Posters and the strip with the line's stops.
      for (let a = from + 1, i = 0; a < to - 1.2; a += 2.1, i++) if (clear(a) && clear(a + .9)) {
        slab(a, a + .9, HEAD + .06, HEAD + .27, side * (w - .195), .006, ['#f4f1e8', '#1f6f8b', '#e8a33d', '#f4f1e8'][i % 4]);
        for (let k = 0; k < 7; k++) slab(a + .08 + k * .11, a + .12 + k * .11, HEAD + .15, HEAD + .19, side * (w - .2), .006, i % 4 % 3 ? '#fff' : '#c0272d');
      }
      bar([side * .48, 1.95, from + .3], [side * .48, 1.95, to - .3]);
      // Both ends turn up into the ceiling.
      for (const a of [from + .3, to - .3]) { bar([side * .48, 1.95, a], [side * .48, TOP, a]); bars.push(ball(.022, side * .48, floor + 1.95, z(a), rail)); }
      for (let a = from + .6; a < to - .4; a += 1.6) bar([side * .48, 1.95, a], [side * .48, TOP, a], .012);
      // Straps to hang on to.
      for (let a = from + .9; a < to - .8; a += .55) if (!clear(a) || tram) { bar([side * .48, 1.95, a], [side * .48, 1.79, a], .009, '#2d3133', parts); parts.push(tint(new THREE.TorusGeometry(.055, .012, 6, 14).rotateY(Math.PI / 2).translate(side * .48, floor + 1.74, z(a)), '#d8d8d2')); }
      if (to - from > 1) lights.push(box(.11, .02, to - from - .5, side * .5, floor + TOP - .02, z((from + to) / 2), '#fff'));
    }
    // Upright poles with their stop buttons, at every other row of seats.
    inside(shape.seats).forEach((a, i) => { if (i % 2 || !clear(a + .42)) return; const u = i % 4 ? .5 : -.5; bar([u, 0, a + .42], [u, TOP, a + .42]); round(a + .42, 1.3, u, .08, .12, .07, '#c22b2f', .02); round(a + .385, 1.3, u, .04, .04, .02, '#f4f1e8', .008); });
    for (const d of shape.doors.filter(d => d > from && d < to)) for (const side of tram ? [-1, 1] : [1]) {
      for (const e of [-1, 1]) {
        bar([side * (w - .14), 0, d + e * (DOOR + .05)], [side * (w - .14), TOP, d + e * (DOOR + .05)], .022);
        bar([side * (w - .14), .95, d + e * (DOOR + .05)], [side * (w - .02), .95, d + e * (DOOR + .12)], .016);
      }
      slab(d - DOOR, d + DOOR, .004, .012, side * (w - .08), .16, '#e5b32a'); slab(d - DOOR, d + DOOR, 2.14, 2.3, side * (w - .04), .1, '#3a3f42');
      slab(d - .05, d + .05, 2.19, 2.25, side * (w - .095), .01, '#59d47a');
      // The card reader beside the door.
      round(d - DOOR - .05, 1.12, side * (w - .24), .14, .26, .11, '#e9b21f', .025); round(d - DOOR - .05, 1.18, side * (w - .315), .02, .09, .07, '#1d2b33', .006);
      const leaves = [-1, 1].map(e => { const leaf = new THREE.Group();
        const frame = merge([box(.04, .1, DOOR, 0, .06, 0, '#41484b'), box(.04, .1, DOOR, 0, 2.06, 0, '#41484b'), box(.04, 2.1, .06, 0, 1.05, -DOOR / 2 + .03, '#41484b'), box(.04, 2.1, .06, 0, 1.05, DOOR / 2 - .03, '#41484b')]);
        leaf.add(new THREE.Mesh(lit(frame, 0, 1.2), paint)); group.add(leaf); leaf.position.set(side * (w + .04), floor, z(d + e * DOOR / 2)); leaf.userData = { at: z(d + e * DOOR / 2), way: -e }; return leaf; });
      doors.push({ side, leaves });
    }
    const shell = tram ? '#c9ced0' : '#56595d', stripe = tram ? '#8fc7a9' : '#e4777b';
    for (const a of inside(shape.seats)) for (const side of [-1, 1]) {
      const u = side * (w - .36);
      round(a, .42, u, .56, .1, .46, seat, .045, 0, fabric); round(a, .355, u, .58, .05, .48, shell, .02);
      round(a - .25, .78, u, .54, .6, .09, shell, .045, -.1); round(a - .2, .76, u, .46, .5, .06, seat, .03, -.1, fabric);
      for (const k of [-.11, 0, .11]) round(a - .162, .79, u + k, .025, .34, .01, stripe, .004, -.1);
      // The grab handle on the back, and the leg that carries the seat from the wall.
      const x = u - side * .22; bar([x, 1.04, a - .28], [x, 1.17, a - .29], .014); bar([x, 1.17, a - .29], [x + side * .2, 1.17, a - .29], .014); bar([x + side * .2, 1.17, a - .29], [x + side * .2, 1.06, a - .28], .014);
      slab(a - .06, a + .06, .06, .34, side * (w - .1), .16, '#44484a'); bar([u, .34, a], [side * (w - .04), .1, a], .025, '#6c7275');
    }
    if (n === 0 && !tram || tram && (n === 0 || n === all.length - 1)) {
      // The ends: the driver's end looks out through a windscreen, the far one of a bus is closed.
      for (const [a, out] of [[to, n === all.length - 1 || !tram], [from, tram && n === 0]]) {
        if (!out) continue; const d = a === to ? -1 : 1;
        slab(a - .06, a + .06, 0, .98, 0, w * 2, '#2a2f31'); slab(a - .06, a + .06, 2.2, TOP, 0, w * 2, trim);
        for (const u of [-w, -.06, w]) slab(a - .05, a + .05, .98, 2.2, u, .07, '#2a2f31');
        // The dashboard with its screens, the steering wheel, the driver's seat and the half screen behind it.
        round(a + d * .28, .9, 0, w * 1.9, .22, .42, '#24292b', .09); round(a + d * .47, .98, -.55, .34, .13, .06, '#101416', .02, -.3 * d); slab(a + d * .5, a + d * .51, .95, 1.02, -.62, .08, '#5fd08a');
        const at = a === to ? to - .75 : from + .75, side = d < 0 ? -1 : 1;
        parts.push(wheel(side * .55, floor + .98, z(at - d * .42))); bar([side * .55, .97, at - d * .42], [side * .55, .7, at - d * .55], .03, '#181b1d', parts);
        round(at, .42, side * .55, .5, .11, .46, '#24292b', .05); round(at + d * .25, .82, side * .55, .48, .72, .1, '#24292b', .05, -.08 * d * -1); round(at + d * .27, 1.27, side * .55, .24, .18, .09, '#24292b', .04);
        bar([side * .55, 0, at], [side * .55, .37, at], .06, '#44484a', parts);
        slab(at + d * .42, at + d * .46, 0, 1.05, side * .72, .9, '#3a3f42'); panes.push(box(.9, .8, .008, side * .72, floor + 1.45, z(at + d * .44)));
        bar([side * .26, 0, at + d * .44], [side * .26, TOP, at + d * .44], .022);
        for (const k of [-.92, .92]) { bar([k * w, 1.55, a + d * .1], [k * w * 1.12, 1.75, a - d * .12], .015, '#181b1d', parts); }
      }
    }
    // The back of a bus: a wall up to the sill and a window above it.
    if (!tram && n === all.length - 1) {
      slab(from - .06, from + .06, 0, 1.15, 0, w * 2, trim); slab(from - .06, from + .06, 2.05, TOP, 0, w * 2, trim);
      for (const u of [-w + .1, w - .1]) slab(from - .06, from + .06, 1.15, 2.05, u, .2, '#262b2d');
      panes.push(box(w * 2 - .4, .9, .008, 0, floor + 1.6, z(from)));
    }
    // The folds of the joint in a bendy bus.
    if (kind === 'bendy') for (const a of n ? [to - .09, to - .23] : [from + .09, from + .23]) {
      for (const side of [-1, 1]) slab(a - .05, a + .05, 0, TOP, side * (w - .02), .1, '#2b2f31');
      slab(a - .05, a + .05, TOP - .1, TOP, 0, w * 2, '#2b2f31');
    }
    for (const [list, m, tile] of [[parts, paint, 1.2], [under, ground, .7], [fabric, cloth, .32]]) if (list.length) group.add(new THREE.Mesh(lit(merge(list), floor, tile), m));
    if (bars.length) group.add(new THREE.Mesh(merge(bars), metal));
    if (panes.length) group.add(new THREE.Mesh(merge(panes), glass));
    if (lights.length) group.add(new THREE.Mesh(merge(lights), lamp));
    pieces.push({ from, to, mid, group });
  });
  // The screens with the next stop hang under the ceiling.
  for (const p of pieces.filter((_, i) => kind !== 'tram' ? i === 0 : i === 1 || i === 3)) {
    const at = p.mid + (kind === 'tram' ? 0 : 2);
    for (const turn of [0, Math.PI]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.05, .26), board); s.position.set(0, floor + 2.3, p.mid - at + (turn ? -.02 : .02)); s.rotation.y = turn; p.group.add(s); }
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.12, .32, .03), dark); back.position.set(0, floor + 2.3, p.mid - at); p.group.add(back);
  }
  let shown = '';
  scene.add(root);
  return {
    pieces, root,
    pose(frames) { for (const p of pieces) { const f = frames.find(f => Math.abs(f.mid - p.mid) < 1.5) ?? frames[0], s = Math.sin(f.yaw), c = Math.cos(f.yaw), l = p.mid - f.mid; p.group.position.set(f.x - s * l, f.y, f.z - c * l); p.group.rotation.y = f.yaw; Object.assign(p, { x: p.group.position.x, y: f.y, z: p.group.position.z, yaw: f.yaw }); } },
    open(k, sides) { for (const d of doors) for (const leaf of d.leaves) { const q = sides.includes(d.side) ? k : 0; leaf.position.z = leaf.userData.at + leaf.userData.way * q * DOOR * .92; } },
    show(line, text, color) {
      if (shown === line + text) return; shown = line + text;
      g.fillStyle = '#0d1113'; g.fillRect(0, 0, 512, 128); g.fillStyle = color; g.fillRect(10, 14, 112, 100);
      g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = 'bold 54px sans-serif'; g.fillText(line, 66, 66, 100);
      g.textAlign = 'left'; g.fillStyle = '#ffbc43'; g.font = 'bold 46px sans-serif'; g.fillText(text, 140, 66, 360); map.needsUpdate = true;
    },
    dispose() { scene.remove(root); root.traverse(o => o.geometry?.dispose()); for (const m of [paint, ground, cloth, metal, glass, lamp, dark, board, ...maps]) m.dispose(); map.dispose(); }
  };
}
