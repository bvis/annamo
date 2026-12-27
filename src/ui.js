import { COAST, METRO, SEA_EAST, TRAM, WORDS } from '#city/facts';
import { canvas } from './util.js';
import { TILE } from './land.js';
import { buildPlaces, searchPlaces, nearestLabel, formatDistance } from './mapSearch.js';
import { nearestStop } from './tours.js';
const $ = s => document.querySelector(s), short = n => WORDS.short.reduce((s, [a, b]) => s.replace(a, b), n);
export const MS = 1.5;
/** One tile of the little map. */
const LANE = { t: '#f1c15c66', o: '#f1c15c', b: '#eeb545', m: '#dcd3bd' };
/** The Rondas on the map: yellow as on paper, and pale where they run through a tunnel. */
function drawDecks(g, deck, kinds) { if (!deck) return; const v = deck.v, s = MS * .01; for (const k of kinds) { g.beginPath(); for (const [a, b, c, q] of deck.tri) if (q === k) { g.moveTo(v[a] * s, v[a + 1] * s); g.lineTo(v[b] * s, v[b + 1] * s); g.lineTo(v[c] * s, v[c + 1] * s); g.closePath(); } g.fillStyle = LANE[k]; g.fill(); if (k !== 't') { g.lineWidth = .4; g.strokeStyle = LANE[k]; g.stroke(); } } }
// Past SEA_EAST an empty square is sea, but not north of where the coast ends: there lies the next town.
const SEA_NORTH = Math.min(...COAST.map(p => p[1])) - 400;
export function drawTile(W, ox, oz, deck) { const s = MS, c = canvas(TILE * s), g = c.getContext('2d'), P = r => { g.beginPath(); for (let i = 0; i < r.length; i += 2) g.lineTo(r[i] * s, r[i + 1] * s); }, F = (r, f) => { P(r); g.closePath(); g.fillStyle = f; g.fill(); }; if (W.floor) { g.fillStyle = W.pond.some(([, y]) => y < 10) || ox > SEA_EAST && oz > SEA_NORTH ? '#8fc0cf' : '#e9e4d8'; g.fillRect(0, 0, c.width, c.height); W.floor.forEach(p => F(p[0], '#fbf8f1')); } else { g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, c.width, c.height); } W.raised.forEach(p => { F(p[0], '#e7e1d5'); p.slice(1).forEach(h => F(h, '#fbf8f1')); }); W.green.forEach(([k, p]) => F(p[0], ['pitch', 'court', 'hard', 'padel', 'playground'].includes(k) ? '#e3c7a6' : ['pavers', 'smooth', 'band'].includes(k) ? '#eae4d9' : k.startsWith('setts') ? '#f1ebdf' : k.startsWith('rubber') ? '#e3c7a6' : ['sand', 'beach', 'gravel', 'earth'].includes(k) ? '#f0dfb4' : '#b9cf9b')); W.pond.forEach(([p]) => F(p[0], '#8fc0cf')); drawDecks(g, deck, 'mo'); W.units.forEach(u => F(u.rings[0], '#cdb9a0')); drawDecks(g, deck, 'tb'); g.lineWidth = 1.3 * s; g.strokeStyle = '#3c8f5a'; g.setLineDash([4 * s, 2.5 * s]); W.cycle.forEach(l => { P(l); g.stroke(); }); g.setLineDash([]);
  const done = {}; g.fillStyle = '#5a5148'; g.font = `600 ${8.5 * s}px "Hanken Grotesk", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [n, L] of W.names) for (const p of L) for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz); if (l < 70 || done[n]) continue; done[n] = 1; let a = Math.atan2(dz, dx); if (Math.abs(a) > Math.PI / 2) a += Math.PI; g.save(); g.translate((p[i] + p[i + 2]) / 2 * s, (p[i + 1] + p[i + 3]) / 2 * s); g.rotate(a); g.lineWidth = 3 * s; g.strokeStyle = '#fbf8f1'; g.strokeText(short(n), 0, 0); g.fillText(short(n), 0, 0); g.restore(); } return c; }
/** The road of the Rondas, or the tunnel, at a height of its own. */
function roadAt(tiles, x, z, y) {
  let best = 9, name = '';
  for (const t of tiles.ready) { if (!t.deck || tiles.far(t.i, t.j, x, z) > 200) continue; const X = x - t.ox, Z = z - t.oz; // these roads reach far into the next square
    for (const e of t.W.edges) { const p = e[5], ys = e[8]; if (!ys || !e[4]) continue;
      for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], k = Math.max(0, Math.min(1, ((X - p[i]) * dx + (Z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(X - p[i] - dx * k, Z - p[i + 1] - dz * k); if (d < best && Math.abs(ys[i / 2] + (ys[i / 2 + 1] - ys[i / 2]) * k - y) < 2.5) { best = d; name = e[4]; } } } }
  return name;
}
/** The street under the wheels. */
export function streetFinder(tiles) { return (x, z, y = null) => { const own = y === null ? '' : roadAt(tiles, x, z, y); if (own) return own; let b = 26, w = ''; for (const t of tiles.ready) { if (tiles.far(t.i, t.j, x, z) > 26) continue; const X = x - t.ox, Z = z - t.oz; for (const [n, L] of t.W.names) for (const p of L) for (let i = 0; i + 3 < p.length; i += 2) { const a = p[i], c = p[i + 1], dx = p[i + 2] - a, dz = p[i + 3] - c, k = Math.max(0, Math.min(1, ((X - a) * dx + (Z - c) * dz) / (dx * dx + dz * dz || 1))), q = Math.hypot(X - a - dx * k, Z - c - dz * k); if (q < b) { b = q; w = n; } } } return w; }; }
export const say = (t, small = '', ms = 2600) => { const e = $('#tell'); e.textContent = t; if (small) { const s = document.createElement('small'); s.textContent = small; e.append(s); } e.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), ms); };
const arrow = g => { g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#17181a'; g.fill(); }, dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function starMark(g, x, y, r, found) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 - Math.PI / 2, rad = i % 2 ? r * .44 : r;
    if (i) g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  g.closePath();
  g.fillStyle = found ? '#ebb114' : '#9c8f81';
  g.strokeStyle = found ? '#3b2b04' : '#fff';
  g.lineWidth = Math.max(1.2, r * .22);
  g.fill(); g.stroke();
  g.restore();
}
function pinMark(g, x, y, r, active) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.arc(0, -r * 1.15, r * .78, Math.PI * .15, Math.PI * .85, true);
  g.lineTo(0, 0);
  g.closePath();
  g.fillStyle = active ? '#f0b418' : '#1c1815';
  g.strokeStyle = '#fff';
  g.lineWidth = Math.max(1.8, r * .22);
  g.fill(); g.stroke();
  g.fillStyle = active ? '#1c1815' : '#fff';
  dot(g, 0, -r * 1.15, r * .27);
  g.restore();
}
function metroMark(g,x,y,r,tram=false) {
  g.save();
  g.translate(x,y);
  if(METRO.turned) g.rotate(Math.PI/4);
  g.fillStyle=tram?TRAM.mark:'#ce1425';g.fillRect(-r,-r,r*2,r*2);
  g.strokeStyle='white';g.lineWidth=r*.16;g.strokeRect(-r,-r,r*2,r*2);
  if(METRO.turned) g.rotate(-Math.PI/4);
  g.font='900 '+r*1.52+'px system-ui';g.fillStyle='white';
  g.textAlign='center';g.textBaseline='middle';g.fillText(tram?'T':'M',0,0);
  g.restore();
}
/** The way of a tour: a light edge under a strong line. */
function wayLine(g, legs, at, w) {
  g.save(); g.lineCap = g.lineJoin = 'round';
  for (const [color, k] of [['#fffaf0', 1.9], ['#1f6fd6', 1]]) { g.strokeStyle = color; g.lineWidth = w * k; g.beginPath(); for (const l of legs) for (let i = 0; i < l.length; i += 2) { const [x, y] = at(l[i], l[i + 1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
  g.restore();
}
function stopMark(g, x, y, r, n, state) {
  g.save(); g.fillStyle = state === 'next' ? '#f0b418' : state === 'done' ? '#8d9aa8' : '#1f6fd6'; g.strokeStyle = '#fff'; g.lineWidth = r * .24; dot(g, x, y, r); g.stroke();
  g.fillStyle = state === 'next' ? '#1c1815' : '#fff'; g.font = `800 ${r * 1.15}px "Hanken Grotesk", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, y + r * .05); g.restore();
}
export function mini(cv, tiles, me, stations, metro, pin = null, leg = null) {
  const g = cv.getContext('2d'), n = cv.width, z = 1.15;
  g.save(); g.clearRect(0, 0, n, n); g.beginPath(); g.arc(n / 2, n / 2, n / 2, 0, 7); g.clip();
  g.fillStyle = '#e9e4d8'; g.fillRect(0, 0, n, n);
  g.translate(n / 2, n * .62); g.rotate(-me.yaw); g.scale(z, z);
  for (const t of tiles.at.values()) if (t.map && tiles.far(t.i, t.j, me.x, me.z) < 190) g.drawImage(t.map, t.ox - me.x, t.oz - me.z, TILE + .4, TILE + .4);
  if (leg) wayLine(g, [leg], (x, y) => [x - me.x, y - me.z], 6);
  g.fillStyle = '#d8232a'; for (const q of stations) if (Math.abs(q[0] - me.x) + Math.abs(q[1] - me.z) < 260) dot(g, q[0] - me.x, q[1] - me.z, 5);
  for(const [x,z,,,kind] of metro) if(Math.hypot(x-me.x,z-me.z)<160) {
    g.save(); g.translate(x-me.x,z-me.z);g.rotate(me.yaw);metroMark(g,0,0,8,kind==='tram');g.restore();
  }
  let pinEdge = null;
  if (pin) {
    const dx = pin.x - me.x, dz = pin.z - me.z;
    const c = Math.cos(-me.yaw), s = Math.sin(-me.yaw);
    const sx = n / 2 + (dx * c - dz * s) * z, sy = n * .62 + (dx * s + dz * c) * z;
    const ox = sx - n / 2, oy = sy - n / 2, rad = n / 2 - 14;
    if (Math.hypot(ox, oy) < rad) {
      g.save(); g.translate(dx, dz); g.rotate(me.yaw); pinMark(g, 0, 0, 12, true); g.restore();
    } else {
      pinEdge = Math.atan2(oy, ox);
    }
  }
  g.restore();
  if (pinEdge !== null) {
    const r = n / 2 - 14;
    g.save();
    g.translate(n / 2 + Math.cos(pinEdge) * r, n / 2 + Math.sin(pinEdge) * r);
    g.rotate(pinEdge + Math.PI / 2);
    g.beginPath(); g.moveTo(0, -11); g.lineTo(9, 8); g.lineTo(-9, 8); g.closePath();
    g.fillStyle = '#f0b418'; g.strokeStyle = '#17181a'; g.lineWidth = 3; g.fill(); g.stroke();
    g.restore();
  }
  g.save(); g.translate(n / 2, n * .62); arrow(g); g.restore();
}
/** The whole city on paper: in pieces (tools/pieces.py), with search, waypoints, landmarks and ridden trail. */
export function bigMap(city, go, opts = {}) {
  const box = $('#map'), cv = $('#map canvas'), g = cv.getContext('2d'), [X0, Z0, X1, Z1] = city.rect, paper = city.paper, sheets = new Map();
  const searchEl = $('#mapSearch'), hitsEl = $('#mapHits'), hintEl = $('#mapHint'), hint = hintEl?.textContent;
  const pickEl = $('#mapPick'), pickName = $('#mapPickName'), pickMeta = $('#mapPickMeta');
  const autoBtn = $('#mapAuto'), goBtn = $('#mapGo'), pinBtn = $('#mapPin'), dropBtn = $('#mapDrop');
  let me, view = { x: 0, z: 0, k: 1 }, busy = 0, places = null, metroLen = -1, hits = [], hiIdx = -1, picked = null, shown = null, pin = opts.pin ?? null;
  const ptr = new Map(), stations = city.docks, marks = [], findMarks = [];
  const catalog = () => { if (!places || metroLen !== (city.metro?.length ?? 0)) { metroLen = city.metro?.length ?? 0; places = buildPlaces(city); } return places; };
  const forget = name => {
    const entry = sheets.get(name);
    if (!entry) return;
    clearTimeout(entry.retry);
    entry.image.onload = entry.image.onerror = null;
    sheets.delete(name);
  };
  /** Draw only the visible part, even when the whole sheet would span thousands of pixels. */
  const sheet = (name, [a, b, c, d]) => {
    const [x, y] = scr(a, b), w = (c - a) * view.k + .5, h = (d - b) * view.k + .5;
    const left = Math.max(0, x), top = Math.max(0, y);
    const width = Math.min(cv.width, x + w) - left, height = Math.min(cv.height, y + h) - top;
    if (width <= 0 || height <= 0) return false;
    let entry = sheets.get(name);
    if (!entry) {
      const image = new Image();
      entry = { image, ready: false, delay: 500, retry: 0 };
      sheets.set(name, entry);
      const load = () => { image.src = `./world/${name}.webp`; };
      image.onload = () => { entry.ready = true; entry.failed = false; draw(); };
      image.onerror = () => {
        entry.failed = true;
        entry.retry = setTimeout(() => {
          entry.retry = 0;
          if (!box.hidden) load();
          else forget(name);
        }, entry.delay);
        entry.delay = Math.min(8000, entry.delay * 2);
        draw();
      };
      load();
    }
    if (!entry.ready) return false;
    const image = entry.image, sx = image.naturalWidth / w, sy = image.naturalHeight / h;
    g.drawImage(image, (left - x) * sx, (top - y) * sy, width * sx, height * sy, left, top, width, height);
    return true;
  };
  /** Keep an overview beneath the sharp pieces, and use the pieces if the overview cannot load. */
  const sheetsInSight = () => {
    if (!paper) { for (const a of [0, 1]) for (const b of [0, 1]) sheet(`map-${a}_${b}`, [X0 + (X1 - X0) / 2 * a, Z0 + (Z1 - Z0) / 2 * b, X0 + (X1 - X0) / 2 * (a + 1), Z0 + (Z1 - Z0) / 2 * (b + 1)]); return; } // a world with the four sheets of before
    const overview = sheet('paper', city.rect), seen = new Set(['paper']);
    if (view.k * (X1 - X0) > paper.over * 1.6 || !overview && sheets.get('paper')?.failed) {
      const [a, b] = worldAt(0, 0), [c, d] = worldAt(cv.width, cv.height);
      paper.rects.forEach((r, n) => {
        if (r[2] <= a || r[0] >= c || r[3] <= b || r[1] >= d) return;
        const name = `paper-${n % paper.nx}_${Math.floor(n / paper.nx)}`;
        seen.add(name);
        sheet(name, r);
      });
    }
    for (const name of sheets.keys()) if (sheets.size > 13 && !seen.has(name)) forget(name);
  };
  const fit = () => {
    const w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight);
    // Keep the 2D backing store within a 4K framebuffer, even on high-DPI displays.
    const r = Math.min(2, devicePixelRatio || 1, 4096 / Math.max(w, h), Math.sqrt(3840 * 2160 / (w * h)));
    const width = Math.max(1, Math.floor(w * r)), height = Math.max(1, Math.floor(h * r));
    if (cv.width !== width) cv.width = width;
    if (cv.height !== height) cv.height = height;
    return width / w;
  };
  const scr = (x, z) => [cv.width / 2 + (x - view.x) * view.k, cv.height / 2 + (z - view.z) * view.k];
  const worldAt = (sx, sy) => [view.x + (sx - cv.width / 2) / view.k, view.z + (sy - cv.height / 2) / view.k];
  const lim = () => { const r = cv.width / cv.clientWidth; view.k = Math.max(Math.min(cv.width / ((X1 - X0) * .9), cv.height / ((Z1 - Z0) * .94)), Math.min(5 * r, view.k)); view.x = Math.max(X0, Math.min(X1, view.x)); view.z = Math.max(Z0, Math.min(Z1, view.z)); };
  const draw = () => { if (busy || box.hidden) return; busy = requestAnimationFrame(() => { busy = 0; if (!box.hidden) paint(); }); };
  const samePin = p => !!(pin && p && Math.hypot(pin.x - p.x, pin.z - p.z) < 8);
  // Guided tours: a row of names under the search; a tap lays the route on the map.
  const tours = opts.tours ?? [], guide = opts.guide, toursEl = $('#mapTours'), stopMarks = [];
  const chips = tours.map(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t.name; /* not append(text): some Safari extensions stop on it */ const s = document.createElement('span'); s.textContent = `${t.km} km`; b.append(s); b.addEventListener('click', () => shown === t && picked?.tour ? showPick(null) : showTour(t)); toursEl?.append(b); return b; });
  const markChips = () => chips.forEach((b, i) => { b.classList.toggle('on', tours[i] === shown); b.classList.toggle('going', !!guide?.on && guide.tour === tours[i]); });
  /** With a parcel the map only shows the way; and as long as there is a job, tours wait. */
  const job = () => opts.job?.() ?? null, keep = () => { const j = job(); if (!j || !(j.carrying || picked?.tour || picked?.kind === 'launch')) return; goBtn.disabled = true; goBtn.textContent = j.carrying ? 'No jumps with a parcel' : 'Deliver first'; if (autoBtn) autoBtn.hidden = true; if (picked?.tour) { pinBtn.hidden = true; } };
  /** Pointer taps jump to stations. The gamepad crosshair previews them before travelling. */
  const visit = (s, sub, preview) => {
    if (!preview && !job()?.carrying) return go(s);
    showPick({ name: s[2]?.replace(/^\d+\s*-?\s*/, '') || sub, x: s[0], z: s[1], kind: 'stop', sub });
  };
  function showTour(t, focus = true) {
    shown = t; const X = [], Z = []; for (const l of t.legs) for (let i = 0; i < l.length; i += 2) { X.push(l[i]); Z.push(l[i + 1]); }
    if (focus) { const r = cv.width / Math.max(1, cv.clientWidth), x = [Math.min(...X), Math.max(...X)], z = [Math.min(...Z), Math.max(...Z)]; view.k = Math.min((cv.width - 90 * r) / (x[1] - x[0]), Math.max(cv.height - 380 * r, cv.height * .4) / (z[1] - z[0])); view.x = (x[0] + x[1]) / 2; view.z = (z[0] + z[1]) / 2 - 20 * r / view.k; lim(); }
    if (hitsEl) hitsEl.hidden = true;
    const going = guide?.on && guide.tour === t, near = me ? nearestStop(t, me.x, me.z) : 0; picked = { tour: t, going, near };
    pickName.textContent = t.name; pickMeta.textContent = going ? `Next: ${guide.stop.name} · stop ${guide.stop.step}` : `${t.about} · ${t.stops.length} stops, ${t.km} km`;
    pinBtn.hidden = false; goBtn.disabled = false; goBtn.textContent = going ? 'Go to next stop' : 'Start at stop 1'; pinBtn.classList.remove('on'); pinBtn.textContent = going ? 'End tour' : near ? `Join at stop ${near + 1}` : 'Ride to stop 1';
    if (autoBtn) autoBtn.hidden = false;
    keep(); pickEl.hidden = false; markChips(); chips[tours.indexOf(t)]?.scrollIntoView({ inline: 'center', block: 'nearest' }); draw();
  }
  const showPick = p => {
    picked = p;
    if (!p) shown = guide?.on ? guide.tour : null;
    markChips();
    if (autoBtn) autoBtn.hidden = true;
    if (!p || !pickEl) { if (pickEl) pickEl.hidden = true; draw(); return; }
    pickName.textContent = p.name;
    const dist = me ? formatDistance(Math.hypot(p.x - me.x, p.z - me.z)) : '';
    const bits = [p.sub, dist].filter(Boolean);
    if (p.kind === 'landmark' && opts.seen?.has(p.name)) bits.push('Found');
    pickMeta.textContent = bits.join(' · ');
    const isPinned = samePin(p); pinBtn.hidden = false;
    pinBtn.textContent = isPinned ? 'Clear pin' : 'Set pin';
    pinBtn.classList.toggle('on', isPinned);
    const inBounds = !opts.open || opts.open(p.x, p.z);
    goBtn.disabled = !inBounds;
    goBtn.textContent = inBounds ? 'Ride here' : 'Outside city';
    if (p.kind === 'launch') goBtn.textContent = p.roof ? 'Go to lift' : 'Go to launch';
    keep();
    pickEl.hidden = false;
    draw();
  };
  const focusPlace = p => {
    const r = cv.width / Math.max(1, cv.clientWidth);
    view.x = p.x; view.z = p.z; view.k = Math.max(view.k, .85 * r); lim();
    if (hitsEl) hitsEl.hidden = true;
    showPick(p);
  };
  const renderHits = () => {
    if (!hitsEl) return;
    hitsEl.innerHTML = '';
    if (!hits.length) { hitsEl.hidden = true; return; }
    hits.forEach((p, idx) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = idx === hiIdx ? 'on' : '';
      const label = document.createTextNode(p.name);
      const sub = document.createElement('span');
      const d = me ? formatDistance(Math.hypot(p.x - me.x, p.z - me.z)) : '';
      sub.textContent = [p.sub, d].filter(Boolean).join(' · ');
      b.append(label, sub);
      b.addEventListener('click', () => { searchEl.value = p.name; focusPlace(p); });
      li.append(b); hitsEl.append(li);
    });
    hitsEl.hidden = false;
  };
  if (city.launches?.length && toursEl && searchEl) {
    const launches = document.createElement('button');
    launches.type = 'button';
    launches.textContent = '△ Launch sites';
    launches.addEventListener('click', () => {
      showPick(null);
      searchEl.value = 'launch';
      searchEl.dispatchEvent(new Event('input'));
      hitsEl?.querySelector('button')?.focus({ preventScroll: true });
    });
    toursEl.prepend(launches);
  }
  if (searchEl) {
    searchEl.addEventListener('input', () => {
      const q = searchEl.value.trim();
      hits = q ? searchPlaces(catalog(), q, 8, me) : [];
      hiIdx = hits.length ? 0 : -1;
      if (hintEl) hintEl.hidden = !!q;
      renderHits();
    });
    searchEl.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); hiIdx = (hiIdx + 1) % hits.length; renderHits(); }
      else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); hiIdx = (hiIdx + hits.length - 1) % hits.length; renderHits(); }
      else if (e.key === 'Enter' && hits.length) { e.preventDefault(); const p = hits[Math.max(0, hiIdx)]; searchEl.value = p.name; focusPlace(p); searchEl.blur(); }
      else if (e.key === 'Escape') {
        e.preventDefault();
        if (searchEl.value) { searchEl.value = ''; hits = []; hiIdx = -1; if (hintEl) hintEl.hidden = false; renderHits(); }
        else { searchEl.blur(); opts.onClose?.(); }
      }
    });
  }
  autoBtn?.addEventListener('click', () => { if (picked?.tour) opts.onTour?.(picked.tour.id, picked.going ? Math.max(0, guide.at - 1) : 0, true, true); });
  goBtn?.addEventListener('click', () => { if (picked?.tour) opts.onTour?.(picked.tour.id, picked.going ? guide.at : 0, true); else if (picked?.kind === 'launch') opts.onLaunch(picked); else if (picked) go([picked.x, picked.z, picked.name]); });
  pinBtn?.addEventListener('click', () => {
    if (!picked) return;
    if (picked.tour) { if (picked.going) { opts.onTour?.(null); showTour(picked.tour, false); } else opts.onTour?.(picked.tour.id, picked.near, false); return; }
    pin = samePin(picked) ? null : { x: picked.x, z: picked.z, name: picked.name };
    opts.onPin?.(pin);
    showPick(picked);
  });
  dropBtn?.addEventListener('click', () => showPick(null));
  // The path ridden so far: cleared with one tap, and back with another while the map stays open.
  const trail = opts.trail ?? [], trailBtn = $('#mapTrail'); let cleared = null;
  const showTrail = () => { if (trailBtn) { trailBtn.hidden = !cleared && trail.length < 2; trailBtn.textContent = cleared ? 'Bring my path back' : 'Clear my path'; } draw(); };
  trailBtn?.addEventListener('click', () => {
    if (cleared) { trail.splice(0, trail.length, ...cleared); cleared = null; } else cleared = trail.splice(0);
    opts.onTrail?.(trail); showTrail();
  });
  const paint = () => {
    if (g.isContextLost?.()) return;
    const r = cv.width / cv.clientWidth, k = view.k, W = cv.width, H = cv.height, seenBox = (x, y, m) => x > -m && y > -m && x < W + m && y < H + m;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#8fc0cf'; g.fillRect(0, 0, W, H);
    { const [a, b] = scr(X1, Z1); g.fillStyle = '#eae6da'; g.fillRect(0, 0, Math.min(a, W), Math.min(b, H)); }
    sheetsInSight();
    // Ridden trail breadcrumb line
    if (trail.length > 1) {
      g.save();
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [color, w] of [['rgba(255,250,242,.75)', 5 * r], ['rgba(216,35,42,.72)', 2.4 * r]]) {
        g.strokeStyle = color; g.lineWidth = w; g.beginPath();
        let down = false;
        for (const pt of trail) {
          if (!pt) { down = false; continue; }
          const [px, py] = scr(pt[0], pt[1]);
          if (down) g.lineTo(px, py); else { g.moveTo(px, py); down = true; }
        }
        g.stroke();
      }
      g.restore();
    }
    if (shown) wayLine(g, shown.legs, scr, 4.5 * r);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const text = (t, x, y, a, s, c) => { g.save(); g.translate(x, y); g.rotate(a); g.font = `700 ${s}px "Hanken Grotesk", system-ui, sans-serif`; g.lineWidth = s * .28; g.strokeStyle = '#fbf8f1'; g.strokeText(t, 0, 0); g.fillStyle = c; g.fillText(t, 0, 0); g.restore(); };
    const far = k < .42 * r, put = [];
    if (!far) for (const [n, x, z, a, l] of city.streets) { const [p, q] = scr(x, z), t = short(n), s = 12.5 * r; if (!seenBox(p, q, 90) || l * k < t.length * s * .52) continue; if (put.some(o => Math.hypot(o[0] - p, o[1] - q) < 46 * r)) continue; put.push([p, q]); text(t, p, q, a, s, '#5a5148'); }
    const col = '#8a3b2c';
    if (k < 1.1 * r) { const put = []; for (const [n, x, z] of city.hoods) { const [p, q] = scr(x, z), s = 14 * r; if (!seenBox(p, q, 60) || put.some(o => Math.abs(o[0] - p) < 105 * r && Math.abs(o[1] - q) < 20 * r)) continue; put.push([p, q]); const w = n.split(' '), h = Math.ceil(w.length / 2), two = n.length > 16 ? [w.slice(0, h).join(' '), w.slice(h).join(' ')] : [n]; two.forEach((t, i) => text(t, p, q + (i - (two.length - 1) / 2) * s * 1.05, 0, s, col)); } }
    const R = Math.max(2.2, Math.min(9, 5 * k / r)) * r;
    for (const s of stations) { const [x, y] = scr(s[0], s[1]); if (!seenBox(x, y, 20)) continue; g.fillStyle = '#d8232a'; dot(g, x, y, R); if (R > 5 * r) { g.lineWidth = 2 * r; g.strokeStyle = '#fff'; g.stroke(); } }
    marks.length = 0; findMarks.length = 0;
    const labeled = new Set(), captions = [];
    for (const station of city.metro) {
      const [x, y] = scr(station[0], station[1]);
      if (!seenBox(x, y, 20)) continue;
      if (marks.some(([a, b, s]) => Math.hypot(a - x, b - y) < (s[2] === station[2] ? 88 : 24) * r)) continue;
      marks.push([x, y, station]);
      metroMark(g, x, y, (far ? 6 : 9) * r, station[4] === 'tram');
      if (far || labeled.has(station[2])) continue;
      const title = station[2] + ' · ' + station[3].join(' '), half = title.length * 3.6 * r;
      for (const ty of [y + 22 * r, y - 22 * r]) {
        if (ty < 8 * r || ty > H - 8 * r || x < half || x > W - half) continue;
        if (captions.some(([a, b, w]) => Math.abs(a - x) < w + half && Math.abs(ty - b) < 18 * r)) continue;
        text(title, x, ty, 0, 12 * r, station[4] === 'tram' ? TRAM.ink : '#741421');
        captions.push([x, ty, half]);
        labeled.add(station[2]);
        break;
      }
    }
    // Landmarks: gold stars once found, muted markers before discovery.
    for (const [name, lx, lz] of city.finds ?? []) {
      const [x, y] = scr(lx, lz);
      if (!seenBox(x, y, 24)) continue;
      const discovered = !!opts.seen?.has(name);
      starMark(g, x, y, (far ? 6.5 : 9) * r, discovered);
      findMarks.push([x, y, { name, x: lx, z: lz, kind: 'landmark', sub: 'Landmark' }]);
      if (!far) {
        const half = name.length * 3.4 * r;
        for (const ty of [y - 18 * r, y + 18 * r]) {
          if (ty < 8 * r || ty > H - 8 * r || x < half || x > W - half) continue;
          if (captions.some(([a, b, w]) => Math.abs(a - x) < w + half && Math.abs(ty - b) < 18 * r)) continue;
          text(name, x, ty, 0, 11.5 * r, discovered ? '#785400' : '#5e5347');
          captions.push([x, ty, half]);
          break;
        }
      }
    }
    for (const site of city.launches ?? []) {
      const [x, y] = scr(site.x, site.z);
      if (!seenBox(x, y, 20)) continue;
      g.fillStyle = '#006555';
      dot(g, x, y, 12 * r);
      g.strokeStyle = '#fff'; g.lineWidth = 2 * r; g.stroke();
      g.fillStyle = '#fff'; g.font = 'bold ' + 16 * r + 'px system-ui';
      g.fillText(site.roof ? '↕' : '△', x, y);
    }
    stopMarks.length = 0;
    if (shown) {
      const going = guide?.on && guide.tour === shown, last = shown.stops.length - 1, loop = Math.hypot(shown.stops[0][1] - shown.stops[last][1], shown.stops[0][2] - shown.stops[last][2]) < 60;
      shown.stops.forEach(([name, sx, sz, note], i) => { if (loop && i === last && !(going && guide.at === last)) return; const [px, py] = scr(sx, sz); if (!seenBox(px, py, 30)) return; stopMark(g, px, py, 11 * r, i + 1, !going ? '' : i < guide.at ? 'done' : i === guide.at ? 'next' : ''); stopMarks.push([px, py, { name, x: sx, z: sz, kind: 'stop', sub: note }]); });
    }
    { const j = job(); if (j) { if (j.leg) wayLine(g, [j.leg], scr, 4.5 * r); const [px, py] = scr(j.goal.x, j.goal.z); if (seenBox(px, py, 36)) pinMark(g, px, py, 16 * r, true); } }
    if (pin && !pin.tour) { const [px, py] = scr(pin.x, pin.z); if (seenBox(px, py, 36)) pinMark(g, px, py, 14 * r, true); }
    if (picked && !picked.tour && !samePin(picked) && !(job() && Math.hypot(job().goal.x - picked.x, job().goal.z - picked.z) < 8)) { const [px, py] = scr(picked.x, picked.z); if (seenBox(px, py, 36)) pinMark(g, px, py, 12 * r, false); }
    const [x, y] = scr(me.x, me.z); g.save(); g.translate(x, y); g.rotate(me.yaw); g.scale(r * 1.15, r * 1.15); arrow(g); g.restore();
  };
  const zoom = (f, cx = cv.width / 2, cy = cv.height / 2) => { const x = view.x + (cx - cv.width / 2) / view.k, z = view.z + (cy - cv.height / 2) / view.k; view.k *= f; lim(); view.x = x - (cx - cv.width / 2) / view.k; view.z = z - (cy - cv.height / 2) / view.k; lim(); draw(); }, at = e => { const b = cv.getBoundingClientRect(), r = cv.width / cv.clientWidth; return [(e.clientX - b.left) * r, (e.clientY - b.top) * r]; };
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button !== 0) return; const [x, y] = at(e); ptr.set(e.pointerId, { x, y, moved: 0 }); if (ptr.size > 1) for (const p of ptr.values()) p.moved = 99; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const [x, y] = at(e); if (ptr.size === 1) { view.x -= (x - p.x) / view.k; view.z -= (y - p.y) / view.k; p.moved += Math.abs(x - p.x) + Math.abs(y - p.y); lim(); draw(); } else { const o = [...ptr.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(p.x - o.x, p.y - o.y), b = Math.hypot(x - o.x, y - o.y); if (a > 5) zoom(b / a, (x + o.x) / 2, (y + o.y) / 2); } p.x = x; p.y = y; });
  const pickAt = (x, y, preview = false) => {
    const r = cv.width / cv.clientWidth;
    if (hitsEl) hitsEl.hidden = true;
    for (const site of city.launches ?? []) {
      const [sx, sy] = scr(site.x, site.z);
      if (Math.hypot(sx - x, sy - y) < 14 * r) return showPick(site);
    }
    for (const [a, b, s] of stopMarks) if (Math.hypot(a - x, b - y) < 16 * r) return showPick(s);
    for (const [a, b, s] of marks) if (Math.hypot(a - x, b - y) < 15 * r) return visit(s, s[4] === 'tram' ? WORDS.tram : 'Metro', preview);
    let n = null, m = 22 * r;
    for (const s of stations) { const [a, c] = scr(s[0], s[1]), q = Math.hypot(a - x, c - y); if (q < m) { m = q; n = s; } }
    if (n) return visit(n, WORDS.bikes, preview);
    for (const [a, b, f] of findMarks) if (Math.hypot(a - x, b - y) < 18 * r) return showPick(f);
    if (pin) { const [px, py] = scr(pin.x, pin.z); if (Math.hypot(px - x, py - y) < 22 * r) return showPick({ ...pin, sub: 'Waypoint' }); }
    const [wx, wz] = worldAt(x, y);
    showPick(opts.slopeAt?.(wx,wz) ?? { name: nearestLabel(city, wx, wz), x: wx, z: wz, kind: 'spot', sub: 'Street' });
  };
  const up = e => {
    const p = ptr.get(e.pointerId); ptr.delete(e.pointerId);
    if (p && e.type !== 'pointercancel' && p.moved <= 10 * cv.width / cv.clientWidth) pickAt(...at(e));
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('lostpointercapture', e => ptr.delete(e.pointerId));
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), ...at(e)); }, { passive: false });
  cv.addEventListener('contextrestored', draw);
  let ratio = 1;
  addEventListener('resize', () => {
    if (box.hidden) return;
    const next = fit();
    view.k *= next / ratio;
    ratio = next;
    lim(); draw();
  });
  return {
    open(p) {
      me = p; box.hidden = false; ratio = fit(); view = { x: p.x, z: p.z, k: .55 * ratio }; lim();
      if (searchEl) { searchEl.value = ''; hits = []; hiIdx = -1; }
      if (hitsEl) hitsEl.hidden = true;
      if (hintEl) hintEl.hidden = false;
      cleared = null; showTrail();
      const j = job(); if (hintEl) hintEl.textContent = j?.carrying ? `Deliver ${j.parcel} · no jumping until then` : hint;
      if (j) showPick({ ...j.goal, kind: 'stop', sub: (j.carrying ? 'Deliver here' : 'Pick up here') + ' · ' + j.goal.street }); else if (guide?.on) showTour(guide.tour, false); else showPick(pin ? { ...pin, sub: 'Waypoint' } : null);
      draw();
    },
    close() { box.hidden = true; if (hitsEl) hitsEl.hidden = true; },
    setPin(p) { pin = p; if (!box.hidden) draw(); },
    zoom,
    pan(x, y, dt) {
      const rate = 440 * dt * (cv.width / cv.clientWidth) / view.k;
      view.x += x * rate;
      view.z += y * rate;
      lim(); draw();
    },
    pickCenter() {
      paint(); // refresh hit targets after a pan, even before the next canvas repaint
      pickAt(cv.width / 2, cv.height / 2, true);
    },
    recenter(p) { view.x = p.x; view.z = p.z; lim(); draw(); },
    get on() { return !box.hidden; }
  };
}
