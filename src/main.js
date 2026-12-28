import {makeFlight} from './player/flight.js';
import { BUTTON_NAMES, RIDE_BUTTONS, idleRide, makeGamepad, rideBindings } from './player/gamepad.js';
import { activateControl, focusControl, gamepadControls, gamepadSettings, mapKeyboard, moveFocus } from './ui/gamepadUI.js';
import {graphicsURL,guardDevice,guardFrame} from './render/graphics.js';
import {aerial} from './buildings/aerial.js';
import {behind} from './render/behind.js';
import {spill} from './street/spill.js';
import {cityHour,moment,inhabited} from './buildings/business.js';
import {loadSignFonts} from './buildings/signStyle.js';
import {bringDisplays} from './buildings/city.js';
import { begin, ride as calm, settled } from './shared/later.js';
import {hinge} from './traffic/articulation.js';
import { setStands } from './transit/stands.js';
import {travel,switchTravel,limitSpeed,drive,driveScooter,integrateMove,resolveWalls,resolveWallImpact,resolveCarBump} from './player/travel.js';
import {strideAt} from './player/gait.js';
import {makeAranya} from './player/aranya.js';
import {playerModels,driverEye} from './player/player.js';
import {wheelGrade} from './traffic/rolling.js';
import {Guide,heading} from './player/tours.js';
import {Autopilot} from './player/autopilot.js';
import {makeFeedback,spotLink} from './ui/feedback.js';
import { soak } from './street/ground.js';
import { Weather, KINDS, makeRain, wet } from './sky/weather.js';
import { makeStorm, aim as aimBolt } from './sky/storm.js';
import { lampLevel, setBorders } from './street/lamps.js';
import { setTrades } from './buildings/shops.js';
import { arrival } from './player/arrival.js';
import { THREE, clamp, lerp, loadImages, NIMG, PHONE, REACH, SMALL } from './shared/util.js';
import { setPlaces, setUses, listed, nearby } from './buildings/places.js';
import { BELLS, PEAKS, START, STORE, WORDS } from '#city/facts';
import * as FACTS from '#city/facts';
import { TEMPLE, moving, setSeafront } from '#city/scenery';
import { land, H, TILE } from './shared/land.js';
import { Tiles, Solid } from './street/tiles.js';
import { buildFar, loadFar } from './buildings/far.js';
import { buildForest } from './nature/forest.js';
import { buildPort } from './street/port.js';
import { loadIndustry } from './buildings/factories.js';
import { setSeen } from './buildings/quarters.js';
import { setAges, agesSeen } from './buildings/ages.js';
import { setSkins, setUploader, skinStep, skinSettle } from './buildings/skin.js';
import { wind, lit, setBotany } from './nature/nature.js';
import { buildTraffic } from './traffic/life.js';
import { buildPeople } from './people/walkers.js';
import { loadModels } from './traffic/fleet.js';
import { loadPeople } from './people/crowd.js';
import { makeRider, R as WHEEL } from './player/scooter.js';
import { buildSky } from './sky/sky.js';
import { makePost } from './render/post.js';
import { rehearse } from './render/warm.js';
import { RETRO, blockSize, facets, retroPicture } from './render/retro.js';
import { makeSound } from './sound/sound.js';
import { makeRadio } from './ui/radio.js';
import { wireRadio } from './ui/radioPanel.js';
import { nearFirst } from './render/shroud.js';
import { Pace, MobileClock } from './render/pace.js';
import { DETAIL, MOBILE, pictureSize, floorScale } from './shared/detail.js';
import { makeMenu } from './ui/menu.js';
import { makeBench, steady, ROUTE } from './render/bench.js';
import { streetFinder, say, mini, bigMap } from './ui/ui.js';
import { formatDistance, recordTrail } from './ui/mapSearch.js';
import { loadWater } from './nature/water.js';
import { Courier, clock as minutes, euros } from './player/courier.js';
import { makeDoor } from './player/parcel.js';
import { wireModes } from './ui/modes.js';
import { makeSubway } from './subway/index.js';
import { makeRide } from './transit/ride.js';
import { advance } from './transit/transitClock.js';
import { seaProximity, parkProximity } from './sound/ambience.js';
let tours = [], front = null;
const COURIER = FACTS.COURIER, NOON = FACTS.NOON;
const BENCH = new URLSearchParams(location.search).has('bench'); if (BENCH) steady();
const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search);
const bar=$('#bar i');
function progress(p,label){
  bar.style.width=p*100+'%';
  if(label) $('#what').textContent=label;
}
// Yield to the browser between expensive stages, including cube faces.
async function step(p,label){
  progress(p,label);
  // A continuation inside rAF still runs before paint. Start the next
  // stage in a fresh task so its label is visible even on slow GPUs.
  if(!document.hidden) await new Promise(resolve=>requestAnimationFrame(resolve));
  await new Promise(resolve=>setTimeout(resolve,0));
}
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(STORE + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(STORE + k, JSON.stringify(v)); } catch { } } };
/** What the wheel and the eye run into. */
class Walls extends Solid {
  near(x, z, f) { const n = 8, I = Math.floor(x / n), J = Math.floor(z / n); for (let i = I - 1; i <= I + 1; i++) for (let j = J - 1; j <= J + 1; j++) { const l = this.m.get(i * 4096 + j); if (l) for (const s of l) f(s); } }
  /** Walls count only on their own level: those of the Rondas say how low and how high they stand (lo, hi), all others stand on the ground. */
  met(s, y, g) { return s.lo === undefined ? y > g - 2 && y < g + 4 : y > s.lo - .8 && y < s.hi; }
  out(p, r, y) { let hit = null; const g = H(p.x, p.z); y ??= g; for (let k = 0; k < 2; k++) this.near(p.x, p.z, s => { if (!this.met(s, y, g)) return; const [a, b, c, d] = s; const dx = c - a, dz = d - b, t = clamp(((p.x - a) * dx + (p.z - b) * dz) / (dx * dx + dz * dz || 1)), ex = p.x - a - dx * t, ez = p.z - b - dz * t, l = Math.hypot(ex, ez); if (l < r && l > 1e-5) { p.x += ex / l * (r - l); p.z += ez / l * (r - l); hit = [ex / l, ez / l]; } }); return hit; }
  ray(ax, az, bx, bz, y) { let t = 1; const g = H(ax, az); y ??= g; const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 6), seen = new Set(); for (let k = 0; k <= n; k++) this.near(lerp(ax, bx, k / n), lerp(az, bz, k / n), s => { if (seen.has(s)) return; seen.add(s); if (!this.met(s, y, g) || y > s.top - .6) return; const [a, b, c, d] = s, rx = bx - ax, rz = bz - az, sx = c - a, sz = d - b, q = rx * sz - rz * sx; if (Math.abs(q) < 1e-9) return; const u = ((a - ax) * sz - (b - az) * sx) / q, v = ((a - ax) * rz - (b - az) * rx) / q; if (u > 0 && u < t && v >= 0 && v <= 1) t = u; }); return t; } }
let recover;
async function boot(saved = {}) {
  const opt = { q: DETAIL, adapt: store.get('adapt', true), edges: store.get('edges', false), hour: +(Q.get('t') ?? (BENCH ? 16.8 : saved.hour ?? store.get('hour', 16.8))), mute: store.get('mute', false), traffic: true }, hi = opt.q === 'high';
  let view = $('#view');
  let renderer;
  if(Q.has('webgpu') && navigator.gpu && !RETRO){
    try {
      const {nativeRenderer}=await import('./render/gpu.js');
      renderer=await nativeRenderer(view);
      view=renderer.domElement;
    } catch(e){ console.warn('Using WebGL',e); }
  }
  const native=!!renderer;
  if(RETRO) facets();
  if(native) recover=guardDevice(renderer,reason=>{
    console.warn('WebGPU failed. Returning to WebGL 2.',reason);
    const url=graphicsURL(location.href,false);
    const {x,z,yaw,gy}=window.__game?.restart ?? saved.me ?? {};
    try {
      sessionStorage.setItem(STORE + 'again',JSON.stringify({me:x==null ? undefined : {x,z,yaw,gy},hour:opt.hour}));
      // Explicit start parameters would override the restored ride.
      if(window.__game && !BENCH){
        url.searchParams.delete('at');
        url.searchParams.delete('t');
      }
    } catch {}
    location.replace(url);
  });
  if(!native) try { renderer = new THREE.WebGLRenderer({ canvas: view, antialias: false, powerPreference: 'high-performance' }); } catch { $('#what').textContent = 'This browser can’t draw 3D (WebGL 2 is off or missing).'; return; }
  REACH.fullWebGL = hi && !native; REACH.hide = !!MOBILE && !native;
  REACH.k = MOBILE?.reach ?? (hi ? 1 : .7); REACH.light = !hi; if(!native) renderer.setOpaqueSort(nearFirst); renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = hi; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9; // only where the finishing touches of post.js cannot run
  // All that the first view is made of comes at once, together with the map. later.js brings the rest while the city is being built.
  let n=0;
  const gathered=Promise.all([loadSignFonts(),loadModels(),loadPeople(),loadWater(),loadFar(),
    loadImages(()=>++n)]);
  gathered.catch(()=>{}); // told where it is waited for
  await step(.02, 'Unfolding the map'); let busNames = []; const get = f => fetch('./world/' + f).then(r => { if (!r.ok) throw Error('missing ' + f); return r.json(); }), [city, heights, seenHouses, skins, trades, botany, border, metro, rails] = await Promise.all([get('city.json'), get('heights.json'), get('facades.json'), get('skins.json'), get('trades.json').catch(() => []),
    get('botany.json').catch(()=>({})), get('lights.json').catch(()=>({})), get('metro.json').catch(()=>[]), get('subway.json').catch(()=>[]), get('places.json').then(setPlaces).catch(() => {}), get('uses.json').then(setUses).catch(() => {}), get('ages.json').then(setAges).catch(() => {}), get('platforms.json').then(setStands).catch(() => {}), get('bus_names.json').then(d => { busNames = d; }).catch(() => {}), get('tours.json').then(t => { tours = t; }).catch(() => {}), get('seafront.json').then(d => { front = d; }).catch(() => {}), loadIndustry()]); land.load(heights); if (front) { land.split(front); setSeafront(front); } setSeen(seenHouses, agesSeen(seenHouses)); setSkins(skins); setTrades(trades); setBotany(botany); setBorders(border); city.metro=metro.slice(); city.busStops=busNames;
  setUploader(renderer); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .2, 9000), pace = new Pace(), solid = new Walls(), world = { scene, renderer, solid, metro, camera:cam }, tiles = new Tiles(world, city.tiles, hi), ground = { height: (x, z, y) => tiles.height(x, z, y), under: (x, z, y) => tiles.under(x, z, y), known: (x, z) => tiles.known(x, z), raised: (x, z) => tiles.raised(x, z) };
  const me = { x: START.x, y: 0, z: START.z, yaw: START.yaw, v: 0, steer: 0, lean: 0, pitch: 0, roll: 0, vy: 0, air: 0, h: 0, hands: 0, stand: 0, foot: 1, slip: 0, spin: 0, ...(saved.me ?? {}) }; if (Q.has('at')) [me.x, me.z, me.yaw = 0] = Q.get('at').split(',').map(Number); if (BENCH) Object.assign(me, { x: ROUTE.x, z: ROUTE.z, yaw: ROUTE.yaw }); if (!tiles.open(me.x, me.z)) Object.assign(me, START);
  const radius=hi?330:200;
  const release=aerial($('#atlas canvas'),tiles,me.x,me.z,radius,TILE);
  await step(.05,'Gathering stone, bark and asphalt');
  const count=setInterval(()=>progress(.05+n/NIMG*.25),100);
  try { await gathered; } finally { clearInterval(count); }
  bringDisplays(native);
  begin(native ? null : renderer);
  await step(.32, 'Raising the hills'); const far = world.far = buildFar(scene, city, hi, me), traffic = world.traffic = buildTraffic(scene, ground, solid, hi, stops=>{
    world.tramStops=stops;
    for(const {x,z,lines,name} of stops) if(tiles.open(x,z))
      city.metro.push([x,z,name,[...lines].sort(),'tram']);
  }), people = buildPeople(scene, ground, tiles, hi), sky = buildSky(scene, renderer, hi), rider = makeRider(scene, sky.probe), post = native ? renderer.finish(renderer,scene,cam,hi) : RETRO ? retroPicture(renderer, scene, cam) : makePost(renderer, scene, cam, hi, sky, wet), sound = makeSound(); sound.mute(opt.mute);
  let aranya;
  const selector=$('#travel');
  function chooseTravel(id){
    if(!Object.hasOwn(travel,id)) id='scooter';
    if(me.travel==='aranya' && me.h>.5) Object.assign(me,lastSafe); // from the roofs back to the street
    const terrace = me.roof && (id === 'foot' || id === 'glider');
    if (!terrace && (me.roof || me.travel === 'glider')) {
      if (me.roof) flight.descend();
      else flight.clear();
    }
    const height = me.h;
    switchTravel(me,id);
    if (terrace) me.h = height;
    if (id === 'glider') {
      if (pilot.on) { pilot.off(me); showPilot(); }
      if (!camMode) camMode = 1;
    }
    if (id !== 'glider') takeoff.hidden = true;
    if (!terrace) liftButton.hidden = instruments.hidden = true;
    selector.value=id;
    const swings=id==='aranya'; $('#lines').hidden=!swings;
    if(swings){ if(pilot.on){ pilot.off(me); showPilot(); } aranya.start(); if(camMode===0) camMode=1; } else tiles.aloft(!!me.roof);
    $('#travelLabel').textContent=id==='scooter'?'':' · '+travel[id].label;
  }
  const forest = world.forest = buildForest(scene, city, tiles, hi), port = world.port = buildPort(scene, city);
  await step(.36, 'Building towers'); let holy = null, temple = null; if (TEMPLE) { const [hx, hz] = TEMPLE.at; holy = new THREE.Group(); holy.position.set(hx, H(hx, hz), hz); holy.userData.at = [hx, hz]; scene.add(holy); temple = TEMPLE.build(holy, { push: ([a, b, c, d]) => solid.push([a + hx, b + hz, c + hx, d + hz]) }); }
  aranya = makeAranya({ tiles, solid, traffic, sound, stands: () => holy ? [holy, ...far.stands] : far.stands, say }); const player = playerModels(scene, traffic, rider, hi, sky.probe, aranya, cam.position);
  await step(.39,'Tracing the skyline');
  for(let i=0;i<400;i++){
    far.step(me.x,me.z);
    if(i%8===7) await new Promise(r=>setTimeout(r,0));
    if(i>60 && !far.left) break;
  }
  await step(.44,'Building the neighbourhood');
  await forest.loaded; // the first tiles need the woodland mask before they are built
  await tiles.settle(me.x,me.z,radius,p=>progress(.44+p*.27));
  await step(.72,'Fitting windows and balconies');
  await skinSettle(me.x,me.z);
  await step(.74,'Reticulating splines');
  me.y=me.gy=ground.height(me.x,me.z);
  const streets = streetFinder(tiles), allStreets = city.count, found = new Set(store.get('streets', [])), LAND = city.finds, seen = new Set(store.get('lands', []));
  let bench = null;
  let padRide = idleRide;
  const padLook = { x: 0, y: 0 };
  const key = {}, touch = { x: 0, y: 0, on: false, b: 0 }, look = { x: 0, y: 0 }; let mode = 'cover', shot = 0, camMode = +(Q.get('cam') ?? store.get('cam', 0)), T = 0, fly = 0, bare = false, trick = { k: '', t: 0 }, street = '', lastSafe = { x: me.x, z: me.z, yaw: me.yaw }, honk = 0, shake = 0;
  const cameraLook = { get x() { return look.x + padLook.x + (padRide.rear ? Math.PI : 0); }, get y() { return clamp(look.y + padLook.y, -.7, .5); } };
  const trail = store.get('trail', []), pinHud = $('#pinHud'), pinName = $('#pinName'), pinFar = $('#pinFar'); let pin = store.get('pin', null), guide = new Guide(tours, store.get('tour', null)); const setPin = p => { pin = p; store.set('pin', p); big.setPin(p); if (!p) pinHud.hidden = true; };
  if (guide.on) pin = guide.stop;
  const pilot = new Autopilot(solid, (...a) => traffic.light(...a), (...a) => traffic.lane(...a)), pilotButton = $('#pilot');
  const showPilot = () => { pilotButton.hidden = !guide.on && !pilot.on; pilotButton.setAttribute('aria-pressed', pilot.on); pilotButton.textContent = pilot.on ? 'Autopilot on' : 'Autopilot'; };
  const weather = new Weather();
  const flight = makeFlight({
    scene, tiles, blocks: aranya.blocks, solid, me, sound, weather, say, retry: returnToLaunch,
    onLand() {
      chooseTravel('foot');
      lastSafe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy };
    }
  });
  city.launches = flight.sites;
  const liftButton = $('#lift'), takeoff = $('#takeoff'), instruments = $('#flightInfo');
  chooseTravel(BENCH ? 'scooter' : Q.get('travel') ?? 'scooter');
  const follow = () => { store.set('tour', guide.state); setPin(guide.stop); showPilot(); };
  city.public = [...listed()];
  const jump = async (s, exact) => { // `exact`: just there, with this heading, even where no cars drive
    if (flight.elevated || flight.start) flight.clear();
    if (ride_.aboard) ride_.leave(1, true); ride_.hide(); if (below.on) surface(); big.close(); mode = 'wait'; if (!exact?.quiet) say(s[2] ? s[2].replace(/^\d+\s*-?\s*/, '') : 'Bike station', 'On our way there'); Object.assign(me, { v: 0, h: 0, vy: 0, pitch: 0, slip: 0, spin: 0 }); await tiles.settle(s[0], s[1], hi ? 300 : 180); await skinSettle(s[0], s[1], 4000); ride(s[0], s[1], s[2]); if (exact) { Object.assign(me, { x: s[0], z: s[1], yaw: exact.yaw ?? me.yaw, gy: undefined }); lastSafe = { x: me.x, z: me.z, yaw: me.yaw, gy: undefined }; } traffic.again(); people.again(); me.y = me.gy = tiles.height(me.x, me.z, me.gy); place(camMode, eye, aim); lamp=-1; post?.cut(); mode = 'ride'; };
  const big = bigMap(city, jump, { seen, trail, tours, guide, job: () => courier?.on ? { goal: courier.goal, leg: courier.leg, carrying: courier.carrying, parcel: courier.job.parcel } : null,
    slopeAt: flight.slopeAt,
    async onLaunch(site) {
      if (courier?.on) { say('Finish your parcel first'); return; }
      await jump([site.x,site.z,site.name], { yaw: site.yaw });
      chooseTravel('glider');
      if (site.custom && !flight.clearSlope(site)) {
        ride(site.x, site.z);
        me.y = me.gy = tiles.height(me.x, me.z, me.gy);
        resetCamera();
        say('Launch spot blocked', 'Try an open hillside');
        return;
      }
      resetCamera();
      say(site.name, site.roof ? 'Take the roof lift' : 'Face downhill and launch');
    },
    async onTour(id, at, there, auto = false) { // `there`: carried to the stop, not just shown the way; `auto`: and driven from it
      pilot.off(me); if (!id) { guide.end(); follow(); say('Tour ended'); return; }
      const s = guide.start(id, at); follow(); if (!there) { act.map(); say(guide.tour.name, `First to ${s.name}`); return; }
      await jump([s.x, s.z, s.name], { yaw: heading(guide.tour.legs[at]) }); if (auto) { if (me.travel === 'aranya' || me.travel === 'glider') chooseTravel('scooter'); pilot.start(null, me); } showPilot();
    }, open: (x, z) => tiles.open(x, z), pin, onPin: p => { if (guide.on) { guide.end(); pilot.off(me); store.set('tour', null); showPilot(); } pin = p; store.set('pin', p); if (p) say(p.name, 'Waypoint set'); else { pinHud.hidden = true; say('Waypoint cleared'); } }, onTrail: t => store.set('trail', t), onClose: () => act.map() });
  function ride(X, Z, name = '') { // onto the nearest road, along it: the one asked for if it has a name, and a street rather than what runs under it
    let b = 1e9, o = null; for (const e of traffic.streets()) for (let i = 1; i < e.p.length; i++) { const [ax, az] = e.p[i - 1], dx = e.p[i][0] - ax, dz = e.p[i][1] - az, l = Math.hypot(dx, dz); if (l < (e.ys ? 1 : 9)) continue; const t = clamp(((X - ax) * dx + (Z - az) * dz) / l / l, .15, .85), x = ax + dx * t, z = az + dz * t, d = Math.hypot(x - X, z - Z) + (tiles.tile(x, z) ? 0 : 500) + (name && e.name === name ? -60 : e.ys ? 12 : 0); if (d < b) { b = d; o = [x, z, Math.atan2(dx, -dz), e.ys ? lerp(e.ys[i - 1], e.ys[i], t) : undefined]; } } Object.assign(me, o ? { x: o[0], z: o[1], yaw: o[2] } : { x: X, z: Z }); me.gy = o?.[3]; lastSafe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy }; }
  const award = (t, s) => { if (t) say(t, s); }, act = {
    hop() {
      if (me.travel === 'glider') {
        if (mode === 'ride') { flight.launch(); if (flight.running) ride_.hide(); }
        return;
      }
      if (me.roof) return;
      if (ride_.aboard) { if (mode === 'ride') ride_.sit(); return; } if (me.travel==='aranya') return; if (me.travel!=='car' && me.h <= .01 && mode === 'ride') { me.vy = 2.7 + Math.min(1, Math.abs(me.v) / 10); me.h = .02; me.spin = 0; sound.thud(.4); } }, zip() { if (me.travel === 'aranya' && mode === 'ride') aranya.zipNow(); }, push() { if (me.travel === 'aranya' && mode === 'ride') aranya.pushNow(); }, bell() { if (me.travel === 'aranya') act.push(); else if(me.travel==='car') sound.honk(); else sound.bell(); }, view() { camMode = (camMode + 1) % 3; store.set('cam', camMode); say(VIEWS[camMode]); }, map() { if (big.on) { big.close(); mode = 'ride'; } else if (mode === 'ride') { mode = 'map'; big.open(below.on ? below.above() : me); } }, back() {
      if (mode !== 'ride') return;
      if (flight.start && me.travel === 'glider') return returnToLaunch('Back at launch');
      if (me.roof) return useLift();
      if (ride_.aboard) { ride_.leave(ride_.state.side); return; } Object.assign(me, lastSafe, { v: 0, h: 0, vy: 0, pitch: 0 }); say('Back on the street'); }, hide() { bare = !bare; document.body.classList.toggle('bare', bare); },
    stairs: () => me.roof || liftSite() ? useLift() : flight.elevated ? undefined : ride_.aboard ? ride_.state.cabin && (ride_.state.c.door > .75 ? ride_.leave(ride_.state.side) : say('Doors closed', 'Get off at the next stop')) : ride_.offer ? ride_.board() : descend(),
    stops() { if (mode === 'ride' && ride_.aboard) ride_.list(); },
    jobs() { if (mode === 'map') act.map(); if (mode === 'ride') act.menu(); if (mode === 'menu') { drawModes(play); pages.show('modes', true); } },
    async pilot() {
      if (mode !== 'ride' || bench || ride_.aboard) return;
      if (pilot.on) { pilot.off(me); showPilot(); say('Autopilot off', 'The wheel is yours'); return; }
      if (flight.elevated || me.travel === 'glider') { say('Choose street transport for autopilot'); return; }
      if (me.travel === 'aranya') { say('Autopilot', WORDS.swinger + ' finds the way alone. Choose another way to travel'); return; }
      if (!guide.on) { say('Autopilot', 'Pick a tour on the map first'); return; }
      const leg = guide.leg, far = leg ? Math.min(...leg.map((x, i) => i % 2 ? Infinity : Math.hypot(x - me.x, leg[i + 1] - me.z))) : Infinity, from = guide.tour.stops[Math.max(0, guide.at - 1)];
      let near = far; if (leg) for (let i = 2; i < leg.length; i += 2) { const dx = leg[i] - leg[i - 2], dz = leg[i + 1] - leg[i - 1], t = clamp(((me.x - leg[i - 2]) * dx + (me.z - leg[i - 1]) * dz) / (dx * dx + dz * dz || 1)); near = Math.min(near, Math.hypot(leg[i - 2] + dx * t - me.x, leg[i - 1] + dz * t - me.z)); }
      if (near > 25) await jump([from[1], from[2], from[0]], { yaw: heading(guide.tour.legs[Math.max(0, guide.at - 1)]) }); // off the route: from the last stop
      pilot.start(leg, me); showPilot(); say('Autopilot on', 'Steer or brake to take over');
    },
    time() {
      if (mode !== 'ride' && mode !== 'menu') return;
      chooseHour(dark >= .5 ? daytime : nighttime);
      if (mode === 'ride') say(out.textContent);
    },
    radio() { radio.on ? radio.off() : radio.play(); }, stationDown() { radio.turn(-1); }, stationUp() { radio.turn(1); },
    rain() { chooseWeather(KINDS[(KINDS.indexOf(weather.kind) + 1) % 3]); if (mode === 'ride') say({ clear: 'Clearing up', rain: 'Here comes the rain', storm: 'A thunderstorm is rolling in' }[weather.kind]); },
    menu() { if (bench) return; if (big.on) return act.map(); const on = mode !== 'menu'; if (mode === 'cover' || mode === 'fly' || mode === 'wait') return; mode = on ? 'menu' : 'ride'; $('#menu').hidden = !on; if (on) { $('#returnLabel').textContent = flight.start && me.travel === 'glider' ? 'Return to launch' : 'Return to the street'; feedback(); $('#finds').textContent = `${found.size} of ${allStreets} streets ridden, ${seen.size} of ${LAND.length} landmarks found.`; $('#camera').value = camMode; $('#display').checked = !bare; drawModes(play); pages.open(); $('#on').focus({ preventScroll: true }); } } };
  // Below ground only some of it makes sense.
  for (const k of ['hop', 'zip', 'push', 'bell', 'view', 'pilot', 'time', 'rain', 'back']) { const f = act[k]; act[k] = (...a) => below.on ? k === 'back' && mode === 'ride' ? below.back() : undefined : f(...a); }
  // The courier: its jobs in the menu, the parcel in the street and what is left of the time.
  let play = 'free', courier = null; const chip = $('#job'), parcelAt = makeDoor(scene);
  const drawModes = wireModes({ $, courier: () => courier, by: () => me.travel, here: () => below.on ? below.above() : me, choose: mode => choose(mode), drop: () => dropJob(),
    take(route) {
      if (me.flight || flight.running) { $('#jobHead').textContent = 'Land before taking a parcel'; return; }
      if (guide.on) { guide.end(); follow(); } if (pilot.on) { pilot.off(me); showPilot(); }
      if (me.roof) flight.descend();
      courier.take(route); if (me.travel === 'aranya' || me.travel === 'glider') chooseTravel('bike'); act.menu(); showJob(); say(`Pick up ${route.parcel}`, `${route.from.name}, ${route.from.street}`, 5200);
    } });
  function dropJob() { if (!courier?.on) return; courier.drop(); showJob(); }
  function showJob() {
    const g = courier?.goal; chip.hidden = !g; if (!g) return; const at = below.on ? below.above() : me, left = courier.left, late = left !== null && left < 0;
    chip.classList.toggle('late', late); chip.classList.toggle('hurry', left !== null && left >= 0 && left < 60);
    $('#jobTime').textContent = left === null ? '' : late ? '+' + minutes(-left) : minutes(left); $('#jobTo').textContent = g.name; $('#jobFar').textContent = `${courier.carrying ? late ? 'Late' : 'Deliver' : 'Pick up'} · ${formatDistance(Math.hypot(g.x - at.x, g.z - at.z))}`;
  }
  function errand() { // looked at a few times a second, above ground
    if (!courier?.on) return; const n = courier.step(me.x, me.z, me.v, me.travel); if (n?.stop) { if (T - (errand.t ?? -9) > 4) { errand.t = T; say('Slow down', courier.carrying ? 'Stop here to deliver' : 'Stop here to pick up'); } }
    else if (n?.got) { sound.bell(); say(`You have ${n.got.parcel}`, `${minutes(n.got.allowed)} min to ${n.got.to.name}`, 5200); }
    else if (n?.paid) { store.set('courier', courier.record); sound.bell(); say(n.late ? 'Delivered, but late' : n.record ? 'Delivered, your best time' : 'Delivered', `${minutes(n.paid.t)} min · ${euros(n.sum)}${n.tip ? `, ${euros(n.tip)} of it tip` : ''}. ${PHONE ? 'The menu has' : 'J shows'} more parcels`, 7000); }
    showJob();
  }
  const VIEWS = ['First person', 'Chase view', 'From above'], pages = makeMenu({ box: $('#menu'), resume() { document.activeElement?.blur(); act.menu(); }, map() { act.menu(); act.map(); } });
  VIEWS.forEach((name, i) => $('#camera').add(new Option(name, i))); $('#camera').addEventListener('change', e => { camMode = +e.target.value; store.set('cam', camMode); }); $('#display').addEventListener('change', act.hide);
  const radio = makeRadio({ station: store.get('station', undefined), volume: store.get('radioVolume', .6), changed: (...a) => panel(...a) }), panel = wireRadio(radio, { $, say, store, riding: () => mode === 'ride' }); radio.mute(opt.mute);
  $('#version span').textContent = __VERSION__;
  const feedback = makeFeedback(() => ({ version: __VERSION__, place: $('#here').textContent, link: spotLink(location.href, { ...me, hour: opt.hour }) }));
  const GO={foot:'on foot',bike:'by bicycle',scooter:'by scooter',car:'by car'};
  function changeTravel(id){
    if(below.on){ selector.value='foot'; say('On foot','Whatever you ride waits upstairs'); return; }
    if(ride_.aboard){ selector.value='foot'; say('On board','Get off first'); return; }
    if(bench || me.travel===id || !['menu','ride'].includes(mode)) return;
    if (me.flight || flight.running) { selector.value = me.travel; say('Land or return to launch first'); return; }
    if(courier && !courier.may(id)){ selector.value=me.travel; say('You have a parcel',id==='aranya' ? `${WORDS.swinger} takes no parcels` : `Go on ${GO[courier.job.by]} or on foot`); return; }
    chooseTravel(id);
    trick={k:'',t:0};
    look.x=look.y=0;
    place(camMode,eye,aim);
    post?.cut();
    if (id === 'glider') flightHint();
    else say(travel[id].label);
    if(id==='aranya') setTimeout(hint,1500);
  }
  selector.onchange=()=>{changeTravel(selector.value);selector.blur();};
  const K = { Space: 'hop', KeyB: 'bell', KeyV: 'view', KeyM: 'map', KeyR: 'back', KeyH: 'hide', KeyN: 'time', KeyP: 'pilot', KeyT: 'rain', KeyO: 'radio', KeyG: 'stairs', KeyJ: 'jobs', KeyL: 'stops', KeyE: 'zip', KeyF: 'push', Comma: 'stationDown', Period: 'stationUp', Escape: 'menu' };
  addEventListener('keydown', e => { if (bench || e.target.matches?.('input,select')) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && mode !== 'menu' && mode !== 'cover') e.preventDefault(); if (e.repeat || e.metaKey || e.ctrlKey) return; key[e.code] = 1; if (mode === 'fly') { fly = 99; return; } if (mode === 'cover') return;
    if(/^Digit[1-6]$/.test(e.code)){changeTravel(Object.keys(travel)[+e.code.at(-1)-1]);return;}
    if (mode === 'menu' && e.code !== 'Escape' && e.code !== 'KeyN' && e.code !== 'KeyT' && e.code !== 'KeyO') return; if (K[e.code]) act[K[e.code]](); }); addEventListener('keyup', e => { key[e.code] = 0; }); addEventListener('blur', () => { for (const k in key) key[k] = 0; });
  document.querySelectorAll('[data-do]').forEach(b => b.addEventListener('click', () => { act[b.dataset.do](); if (!padMode) b.blur(); }));
  // a thumb: slide to steer, up to ride harder, down to brake; a second thumb flicks up to hop. A mouse looks round.
  const ptr = new Map(); view.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button !== 0) return; view.setPointerCapture(e.pointerId); if (mode === 'fly') { fly = 99; return; } ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), main: e.pointerType !== 'mouse' && !touch.on, mouse: e.pointerType === 'mouse', X: e.clientX, Y: e.clientY }); if (e.pointerType !== 'mouse' && !touch.on) touch.on = true; });
  view.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; if (p.mouse && !(e.buttons & 1)) { ptr.delete(e.pointerId); return; } if (p.mouse) { look.x = clamp(look.x + (e.clientX - p.X) * .005, -2.8, 2.8); look.y = clamp(look.y + (e.clientY - p.Y) * .003, -.7, .5); } else if (p.main) { touch.x = clamp((e.clientX - p.x) / 80, -1, 1); touch.y = clamp((p.y - e.clientY) / 90, -1, 1); } else if (p.y - e.clientY > 45 && !p.did) { p.did = 1; act[me.travel === 'aranya' ? 'zip' : 'hop'](); } p.X = e.clientX; p.Y = e.clientY; });
  const lift = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (p?.main) { touch.on = false; touch.x = touch.y = 0; } if (e.type === 'pointerup' && p && !p.mouse && !p.main && performance.now() - p.t < 250 && !p.did) act.bell(); }; view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift);
  view.addEventListener('lostpointercapture', lift);
  function clearPointerInput() {
    ptr.clear();
    touch.on = false;
    touch.x = touch.y = 0;
    aranya.held = false;
    $('#swing').classList.remove('on');
  }
  addEventListener('blur', clearPointerInput);
  view.addEventListener('contextmenu', () => {
    clearPointerInput();
    for (const k in key) key[k] = 0;
    look.x = look.y = 0;
  });
  // Aranya's two buttons, for the other thumb.
  for (const [id, on] of [['#swing', v => { aranya.held = v; }], ['#zip', v => { if (v) act.zip(); }], ['#push', v => { if (v) act.push(); }]]) { const b = $(id), set = v => { b.classList.toggle('on', v); on(v); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => set(false)); b.addEventListener('contextmenu', e => e.preventDefault()); }
  // Buses and trams: wait at a stop, step in, ride and step out.
  const ride_ = makeRide({ scene, traffic, tiles, me, hi, say, sound, metro, names: busNames,
    el: Object.fromEntries(Object.entries({ board: 'board', boardText: 'board', stop: 'stop', stopName: 'stopName', rows: 'arrivals', bar: 'ride', barText: 'rideNext', out: 'rideOut', list: 'stops', listRows: 'stopRows' }).map(([k, id]) => [k, $('#' + id)])),
    onBoard() { if (pilot.on) { pilot.off(me); showPilot(); } stairs.hidden = true; door = null; spot.hidden = true; document.body.classList.add('aboard'); look.x = look.y = 0; },
    onLeave() { document.body.classList.remove('aboard'); lastSafe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy }; post?.cut(); },
    /** The clock of the buses has moved on: a delivery pays for it, and a long way ahead is built before it is shown. */
    async onSkip(seconds, moved) {
      courier?.tick(seconds); if (!moved) return;
      mode = 'wait'; await shade(true); traffic.again(); people.again(); ride_.step(0, steer(), camMode !== 0); traffic.update(.016, me, cam); ride_.step(0, steer(), camMode !== 0);
      await tiles.settle(me.x, me.z, hi ? 260 : 170); await skinSettle(me.x, me.z, 4000); lamp = -1; post?.cut(); mode = 'ride'; await shade(false);
    },
    travelFoot() { if (me.travel !== 'foot') chooseTravel('foot'); } });
  $('#board').addEventListener('click', e => { ride_.board(); e.currentTarget.blur(); });
  for (const [id, f] of [['#rideStops', () => ride_.list()], ['#rideSit', () => ride_.sit()], ['#rideOut', () => act.stairs()]]) $(id).addEventListener('click', e => { f(); e.currentTarget.blur(); });
  // The stairs to the metro. The picture goes dark for a moment, and the city stays as it was until one comes up again.
  const below = makeSubway({ renderer, cam, lines: rails, metro, hi, native }), stairs = $('#stairs'), dim = $('#dim'); let door = null;
  const shade = async on => { dim.classList.toggle('on', on); await new Promise(r => setTimeout(r, Q.has('still') ? 0 : 320)); };
  async function descend() {
    if (!door || mode !== 'ride' || below.on || bench) return; const k = door; mode = 'wait'; stairs.hidden = true; if (pilot.on) { pilot.off(me); showPilot(); }
    if (me.travel !== 'foot') chooseTravel('foot'); await shade(true); Object.assign(me, { x: k.front[0], z: k.front[1], yaw: k.look, gy: undefined, v: 0, h: 0, vy: 0 }); lastSafe = { x: me.x, z: me.z, yaw: me.yaw }; look.x = look.y = 0;
    below.enter(door); door = null; document.body.classList.add('below'); const p = below.station; here.textContent = street = p.spec.name; sound.below(true); mode = 'ride'; say(p.spec.name, p.line.line + ` · ${WORDS.towards} ` + p.line.ways.map(w => w.stops.at(-1)[0].split(' | ')[0]).join(' / ')); await shade(false);
  }
  async function ascend(k) {
    mode = 'wait'; const name = below.station.spec.halls?.[k.e] ?? below.station.spec.name; await shade(true); surface(); look.x = look.y = 0; await jump([...k.front, ''], { yaw: k.look, quiet: true }); say(name, 'Back on the street'); await shade(false);
  }
  /** Along a passage to another line. */
  async function change(l) { mode = 'wait'; await shade(true); below.change(l); here.textContent = street = l.name; mode = 'ride'; say(l.name, 'Now at ' + l.line.line); await shade(false); }
  const surface = () => { below.leave(); document.body.classList.remove('below'); street = ''; sound.below(false); cam.near = .2; };
  stairs.addEventListener('click', () => { act.stairs(); stairs.blur(); });
  function resetCamera() {
    look.x = look.y = padLook.x = padLook.y = 0;
    place(camMode, eye, aim);
    post?.cut();
    ui = 0;
  }
  function liftSite() {
    if (below.on || ride_.aboard || flight.elevated || courier?.on || me.h > .1) return null;
    return me.travel === 'foot' || me.travel === 'glider' ? flight.near() : null;
  }
  async function useLift() {
    if (mode !== 'ride' || flight.running) return;
    const site = liftSite();
    if (!site && !me.roof) return;
    mode = 'wait';
    liftButton.hidden = takeoff.hidden = true;
    if (pilot.on) { pilot.off(me); showPilot(); }
    await shade(true);
    if (site) {
      ride_.hide();
      flight.ascend(site);
      say(site.name, me.travel === 'glider' ? 'Turn to aim, then launch' : 'Choose Hang glider to fly');
    } else {
      flight.descend();
      say('Back on the street');
    }
    resetCamera();
    mode = 'ride';
    await shade(false);
  }
  async function returnToLaunch(reason) {
    const from = flight.start;
    if (!from || mode !== 'ride') return;
    if (reason !== 'Back at launch') { sound.thud(.65); vibrate(.5, 120); }
    const entry = from.exit ?? from;
    await jump([entry.x,entry.z,''], { yaw: entry.yaw, quiet: true });
    flight.restore(from);
    resetCamera();
    say(reason, 'Ready to launch');
  }
  function flightHint() {
    const launch = padMode ? BUTTON_NAMES[padOptions.bindings.hop] : PHONE ? 'Launch' : 'Space';
    say('Hang glider', launch + ' to launch from a roof or steep slope' + (city.launches.length ? ' · Search “launch” on the map' : ''));
  }
  function flightHud() {
    if (me.travel !== 'glider' && me.travel !== 'foot') return;
    const site = liftSite(), glider = me.travel === 'glider';
    liftButton.hidden = !(site || me.roof) || flight.running;
    if (!liftButton.hidden) {
      const label = me.roof ? 'Lift down' : 'Roof lift';
      if (label !== liftButton.textContent) liftButton.textContent = label;
    }
    takeoff.hidden = !glider || !!me.flight || flight.running || !flight.canLaunch();
    const f = me.flight;
    instruments.hidden = !f && !me.roof;
    if (f) {
      const rate = (me.vy > 0 ? '+' : '') + me.vy.toFixed(1);
      const warning = f.stalled ? ' · Stall' : me.h < 6 && me.vy < 0 ? ' · Flare' : '';
      instruments.textContent = Math.round(me.h) + ' m above ground · ' + rate + ' m/s' + warning;
    } else if (me.roof) instruments.textContent = Math.round(me.h) + ' m above ground';
  }
  const steer = () => { const p = padRide; return { go: Math.max(p.go, key.KeyW || key.ArrowUp ? 1 : 0, touch.on ? clamp(.75 + touch.y) : 0), brake: Math.max(p.brake, key.KeyS || key.ArrowDown ? 1 : 0, touch.on && touch.y < -.45 ? 1 : 0), turn: clamp((key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + p.x + touch.x, -1, 1), boost: p.stand || key.ShiftLeft || key.ShiftRight || (touch.on && touch.y > .55) }; };
  /** A moment below ground: walk, listen, draw. */
  function under(dt) {
    if (mode === 'ride') { T += dt; courier?.tick(dt); const k = below.step(dt, steer(), opt.hour); if (k) return void (k.front ? ascend(k) : change(k)); const n = below.news; if (n?.place) { here.textContent = street = n.place; const q = below.above(); tiles.settle(q.x, q.z, 190); /* the map above, and a quicker way up */ } else if (n) { say(n.title, n.text); if (n.stop ?? n.soon) sound.announce(n.stop ?? n.soon, !!n.stop); } if (!ptr.size) { const q = Math.exp(-dt * (Math.abs(below.you.v) > .3 ? 1.6 : 0)); look.x *= q; look.y *= q; } if ((ui -= dt) < 0) { ui = .12; mini(mc, tiles, below.above(), city.docks, city.metro, courier?.goal ?? pin, null); showJob(); sp.textContent = Math.round(Math.abs(below.you.v) * 3.6); } }
    sound.rain(0, 0, 0, 0); sound.street(false, me, [], opt.hour, heard); sound.motor(0, 0, 0, false, 'foot'); if (below.on) sound.metro(below.noise);
    if (resizePending) { size(); resizePending = false; } if (mode !== 'map' && below.on) { below.eye(cameraLook); below.draw(dark); }
  }
  let resizePending=false;
  let sceneHeight=1;
  const size = () => {
    const w=Math.max(1,innerWidth), h=Math.max(1,innerHeight);
    pace.min=MOBILE ? .5 : floorScale(devicePixelRatio);
    const {ratio,scale}=pictureSize(w,h,devicePixelRatio,(opt.adapt ? pace.scale : 1),MOBILE,bench?.watch.dots);
    const output=RETRO ? 1/blockSize(w,h) : post?.resize ? ratio : ratio*scale;
    if(renderer.getPixelRatio()!==output) renderer.setPixelRatio(output);
    if(view.width!==Math.floor(w*output) || view.height!==Math.floor(h*output)) renderer.setSize(w,h,false);
    sceneHeight=Math.max(1,Math.floor(h*(RETRO ? output : ratio*scale)));
    post?.resize?.(scale);
    cam.aspect=w/h;
    cam.updateProjectionMatrix();
  };
  size(); addEventListener('resize', () => { resizePending=true; });
  // Lamp emission and surface lighting change only with the sun.
  let dark = 0;
  const drops = makeRain(scene, hi), storm = makeStorm(scene), ahead = new THREE.Vector3();
  weather.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  weather.strike = () => { cam.getWorldDirection(ahead); const p = aimBolt(cam.position, ahead); storm.strike(p); wet.uBolt.value.set(p.x - cam.position.x, 260, p.z - cam.position.z).normalize(); return p.dist; };
  function chooseWeather(kind) { weather.set(kind); $('#weather').value = weather.kind; if (!bench) store.set('weather', weather.kind); }
  // Lamps and signs come on by night, and under a storm's dark sky.
  function shine() {
    const v = sky.set(opt.hour, weather.rain, weather.storm), glow = Math.max(v, .75 * weather.storm);
    lampLevel.value = glow;
    lit.bulb.emissiveIntensity = glow * 4;
    dark = glow;
    rider.lights(glow);
    traffic.lights(Math.max(glow, .45 * weather.rain));
    if (temple) {
      temple.userData.flood(glow);
      temple.userData.star.material.emissiveIntensity = .05 + glow * 2.2;
      temple.userData.cross.material.emissiveIntensity = .04 + glow * 1.1;
    }
    return v;
  }
  const clock = $('#hour'), out = $('#hourt'), lightButton = $('#light');
  let daytime = store.get('daytime', 16.8), nighttime = store.get('nighttime', 22);
  function setHour(h) {
    cityHour.value = opt.hour = world.hour = h;
    const v = shine();
    const minutes = Math.round(h * 60);
    out.textContent = [Math.floor(minutes / 60) % 24, minutes % 60].map(n => String(n).padStart(2, '0')).join(':');
    clock.value = h;
    clock.setAttribute('aria-valuetext', out.textContent);
    const isNight = v >= .5;
    if (isNight) nighttime = h;
    else daytime = h;
    const action = isNight ? 'Switch to day' : 'Switch to night';
    lightButton.classList.toggle('night', isNight);
    lightButton.setAttribute('aria-label', action);
    lightButton.title = action + ' (N)';
    $('#switchTime').textContent = action;
  }
  function chooseHour(h) {
    setHour(h);
    store.set('hour', h);
    store.set('daytime', daytime);
    store.set('nighttime', nighttime);
  }
  // A gun that marks noon, where the city has one: it goes off when the clock is moved on to twelve or past it.
  let fired = -1e9;
  function noon(was, h) {
    if (!NOON || was >= 12 || h < 12 || h > 13 || performance.now() - fired < 8000) return;
    fired = performance.now(); const far = Math.hypot(me.x - NOON.at[0], me.z - NOON.at[1]);
    setTimeout(() => sound.gun(clamp(1.1 - far / 5000)), far / 343 * 1000); say(NOON.says); // sound takes its time
  }
  clock.addEventListener('input', () => { const was = opt.hour; chooseHour(+clock.value); noon(was, opt.hour); });
  weather.set(Q.has('storm') ? 'storm' : Q.has('rain') ? 'rain' : BENCH ? 'clear' : store.get('weather', store.get('rain', false)), true); $('#weather').value = weather.kind; $('#weather').onchange = e => chooseWeather(e.target.value);
  setHour(opt.hour);
  // One mode at a time: free, courier or zombies.
  function choose(mode) {
    play = mode; if (mode !== 'courier') dropJob(); if (mode === 'zombies' && ride_.aboard) ride_.leave(1);
    if (people.zombies !== (mode === 'zombies')) {
      people.zombies = !people.zombies;
      if(people.zombies) people.clearExtras();
      traffic.setQuiet(people.zombies,me);
      if (!people.zombies) people.again();
    }
    drawModes(play);
    if (mode === 'courier' && !courier) get('courier.json').then(plan => { courier ??= new Courier(plan, store.get('courier', null)); drawModes(play); }).catch(() => { $('#jobHead').textContent = 'No parcels today'; });
  }
  people.zombies = Q.has('zombies');
  traffic.setQuiet(people.zombies,me);
  if (!COURIER) $('#courierMode').remove();
  if (people.zombies) play = 'zombies'; else if (COURIER && Q.has('courier') && !BENCH) choose('courier'); drawModes(play);
  let lastThud = -1;
  people.impact = () => {
    if(T-lastThud>.09) { sound.thud(1); shake=Math.max(shake,.08); lastThud=T; }
  };
  // Detail is built in from the start, so a change needs the city built again, at the same spot.
  const engine=$('#webgpu'), quality=$('#quality');
  engine.checked=native;
  quality.value=DETAIL;
  const looks=$('#looks'), look1990=RETRO?'retro':'today';
  looks.value=look1990;
  if(RETRO || !navigator.gpu || (Q.has('webgpu') && !native)){
    engine.disabled=true;
    $('#gpuHelp').textContent=RETRO ? 'The 1990s look runs on WebGL 2.' : 'WebGPU is unavailable here. Running WebGL 2.';
  }
  const changed=()=>{ $('#re').hidden=quality.value===DETAIL && engine.checked===native && looks.value===look1990; };
  looks.onchange=()=>{ store.set('retro',looks.value==='retro'); changed(); };
  engine.onchange=changed;
  quality.onchange=()=>{ store.set('q',quality.value); changed(); };
  $('#re').addEventListener('click', () => { const { x, z, yaw, gy } = flight.elevated ? flight.exit : me; try { sessionStorage.setItem(STORE + 'again', JSON.stringify({ me: { x, z, yaw, gy }, hour: opt.hour })); } catch { } const u = new URL(location); if(quality.value!==DETAIL) u.searchParams.delete('q'); for (const k of ['at', 't']) u.searchParams.delete(k); if(looks.value!==look1990) u.searchParams.delete('retro');
    const target=graphicsURL(u,engine.checked);
    target.href===location.href ? location.reload() : location.replace(target); });
  $('#adapt').checked = opt.adapt; $('#adapt').addEventListener('change', e => { opt.adapt = e.target.checked; store.set('adapt', opt.adapt); resizePending = true; });
  // Only Mobile draws without smooth edges unless asked to.
  $('#edgesRow').hidden = !post?.smooth; $('#edges').checked = opt.edges; post?.smooth?.(opt.edges);
  $('#edges').addEventListener('change', e => { opt.edges = e.target.checked; store.set('edges', opt.edges); post.smooth(opt.edges); });
  $('#mute').checked = !opt.mute; $('#mute').addEventListener('change', e => { store.set('mute', !e.target.checked); sound.mute(!e.target.checked); radio.mute(!e.target.checked); });
  if (PHONE) $('dl').innerHTML = [['Hold', 'Throttle'], ['Slide left, right', 'Steer'], ['Slide up', 'Run, sprint or boost'], ['Slide down', 'Brake'], ['2nd thumb flick', 'Hop'], ['2nd thumb tap', 'Horn']].map(([a, b]) => `<div><dt style="min-width:9em">${a}</dt><dd>${b}</dd></div>`).join('');
  const gamepad = makeGamepad(() => {
    try { return navigator.getGamepads?.(); } catch { return []; }
  });
  const padOptions = gamepadSettings($, store, { dead: 14, look: 100, rumble: true }, RIDE_BUTTONS, BUTTON_NAMES, rideBindings);
  const cover = $('#cover'), mapBox = $('#map'), menuBox = $('#menu'), stopList = $('#stops'), benchBox = $('#bench');
  const search = $('#mapSearch'), padKeys = $('#padKeys'), keyboard = mapKeyboard(padKeys, search, $('#mapHits'));
  const shortcuts = [['#lift', 'stairs'], ['#takeoff', 'hop'], ['#stairs span', 'stairs'], ['#board', 'stairs'], ['#rideOut', 'stairs'], ['#rideStops', 'wheel'], ['#pilot', 'pilot']];
  // The game updates these labels during the ride. Keep the prompts in attributes.
  $('#resetRide').addEventListener('click', () => { act.menu(); act.back(); });
  let padMode = false, direction = '', repeatAt = 0, lastPadScreen = '', driveReady = true, rumbleAt = 0;
  let padFocused = document.hasFocus();
  addEventListener('focus', () => { padFocused = true; });
  addEventListener('blur', () => { padFocused = false; gamepad.disarm(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) gamepad.disarm(); });
  function padPrompts() {
    for (const [selector, action] of shortcuts) {
      $(selector).setAttribute('data-pad-shortcut', BUTTON_NAMES[padOptions.bindings[action]]);
    }
  }
  padPrompts();
  menuBox.addEventListener('change', padPrompts);
  $('#padReset').addEventListener('click', padPrompts);
  function padInput(on) {
    if (padMode === on) return;
    padMode = on;
    document.body.classList.toggle('gamepad', on);
    if (!on) $('#padReticle').hidden = true;
  }
  function useDesktopInput() {
    padInput(false);
    // Browsers may require a keyboard or pointer gesture before they allow audio.
    const audio = sound.level.c;
    if (audio?.state === 'suspended' && !opt.mute) audio.resume().catch(() => {});
  }
  addEventListener('pointerdown', useDesktopInput);
  addEventListener('keydown', useDesktopInput, { capture: true });
  function vibrate(strength, duration) {
    if (!padMode || !padOptions.rumble || last < rumbleAt) return;
    rumbleAt = last + duration;
    gamepad.rumble(clamp(strength), duration);
  }
  function navigatePad(root, now, rx, ry, spatial) {
    const horizontal = Math.abs(rx) >= Math.abs(ry);
    const next = gamepad.held(12) ? 'up' : gamepad.held(13) ? 'down'
      : gamepad.held(14) ? 'left' : gamepad.held(15) ? 'right'
      : horizontal && Math.abs(rx) > .42 ? rx < 0 ? 'left' : 'right'
      : !horizontal && Math.abs(ry) > .42 ? ry < 0 ? 'up' : 'down' : '';
    if (next && (next !== direction || now >= repeatAt)) {
      moveFocus(root, next, spatial);
      repeatAt = now + (next === direction ? 115 : 325);
    }
    direction = next;
  }
  function pollGamepad(now, dt) {
    const dead = padOptions.dead / 100;
    if (gamepad.poll(dead, padFocused && !document.hidden)) {
      $('#padStatus').textContent = gamepad.connected ? 'Gamepad connected' : 'Gamepad disconnected. Press a button to reconnect.';
      if (!gamepad.connected) padInput(false);
      if (mode === 'ride' && !bench) say(gamepad.connected ? 'Gamepad connected' : 'Gamepad disconnected');
    }
    if (gamepad.active) padInput(true);
    const x = gamepad.axis(0, dead), y = gamepad.axis(1, dead);
    const rx = gamepad.axis(2, dead), ry = gamepad.axis(3, dead);
    const go = gamepad.value(7), brake = gamepad.value(6);
    const screen = !benchBox.hidden ? 'results' : mode === 'ride' && !stopList.hidden ? 'stops' : mode;
    const driving = screen === 'ride' && !bench;
    const pressed = gamepad.pressed, binding = padOptions.bindings;
    if (lastPadScreen !== screen) {
      direction = '';
      if (go > .05 || brake > .05 || x || gamepad.held(binding.hop)) driveReady = false;
    }
    if (go <= .05 && brake <= .05 && !x && !gamepad.held(binding.hop)) driveReady = true;
    if (lastPadScreen !== screen) {
      if (screen !== 'map') keyboard.close();
      lastPadScreen = screen;
    }
    padRide = idleRide;
    const pan = 1 - Math.exp(-dt * 13);
    const sensitivity = padMode && driving && driveReady ? padOptions.look / 100 : 0;
    padLook.x = lerp(padLook.x, rx * 2 * sensitivity, pan);
    padLook.y = lerp(padLook.y, ry * .54 * sensitivity, pan);
    $('#padReticle').hidden = !padMode || screen !== 'map' || keyboard.on;
    if (!padMode || !gamepad.connected) return;

    if (screen === 'cover') {
      const credits = cover.querySelector('details[open]');
      if (pressed(0)) activateControl(cover, $('#go'));
      else if (credits && pressed(1)) {
        credits.open = false;
        focusControl($('#go'));
      } else navigatePad(cover, now, rx, ry, false);
    } else if (screen === 'fly') {
      if (pressed(0) || pressed(9)) fly = 99;
    } else if (screen === 'menu') {
      const section = menuBox.querySelector('section:not([hidden])');
      const inPage = section.contains(document.activeElement) || !$('#on').getClientRects().length;
      if (pressed(9)) act.menu();
      else if (pressed(1)) { if (inPage) pages.back(); else act.menu(); }
      else if (pressed(0)) {
        const picked = activateControl(inPage ? section : menuBox.querySelector('nav'));
        if (picked?.matches('[data-to]')) pages.enter();
      } else navigatePad(inPage ? section : menuBox.querySelector('nav'), now, rx, ry, false);
    } else if (screen === 'map') {
      if (pressed(8) || pressed(9)) act.map();
      else if (keyboard.on) {
        if (pressed(1)) keyboard.done();
        else if (pressed(0)) activateControl(padKeys);
        else navigatePad(padKeys, now, rx, ry, true);
      } else if (pressed(1)) act.map();
      else if (pressed(2)) { big.pickCenter(); focusControl($('#mapPin')); }
      else if (pressed(3)) big.recenter(below.on ? below.above() : me);
      else {
        if (x || y) big.pan(x, y, dt);
        if (go !== brake) big.zoom(Math.exp((go - brake) * dt * 2));
        if (pressed(0)) {
          const picked = activateControl(mapBox, search);
          if (picked === search) keyboard.open();
          else if (picked?.closest('#mapTours, #mapHits') && !$('#mapPick').hidden) focusControl($('#mapAuto').hidden ? $('#mapPin') : $('#mapAuto'));
        } else navigatePad(mapBox, now, rx, ry, true);
      }
    } else if (screen === 'stops' || screen === 'results') {
      const stops = screen === 'stops', root = stops ? stopList : benchBox;
      if (stops && (pressed(1) || pressed(binding.wheel) || pressed(binding.menu))) ride_.list(false);
      else if (pressed(0)) activateControl(root);
      else navigatePad(root, now, rx, ry, !stops);
    } else if (driving) {
      const held = action => gamepad.held(binding[action]);
      if (driveReady) padRide = { go, brake, x, y, stand: held('stand'), skid: held('skid'), wheel: held('wheel'), hands: held('hands'), hop: held('hop'), rear: held('rear') };
      const wheelAction = ride_.aboard ? 'stops' : me.travel === 'aranya' ? 'zip' : '';
      const actions = [
        ['menu', 'menu'], ['map', 'map'], ['stairs', 'stairs'], ['wheel', wheelAction],
        ['hop', 'hop'], ['bell', 'bell'], ['view', 'view'], ['pilot', 'pilot'],
        ['stationDown', 'stationDown'], ['stationUp', 'stationUp']
      ];
      const action = actions.find(([button, name]) => name && pressed(binding[button]))?.[1];
      if (action) {
        act[action]();
        if (mode !== 'ride' || !stopList.hidden) padRide = idleRide;
        if (action === 'map' && mode === 'map') focusControl(search);
        if (action === 'stops') focusControl(gamepadControls(stopList)[0]);
      }
    }
  }
  function physics(dt) {
    const p = padRide, go = Math.max(p.go, key.KeyW || key.ArrowUp ? 1 : 0, touch.on ? clamp(.75 + touch.y) : 0), brake = Math.max(p.brake, key.KeyS || key.ArrowDown ? 1 : 0, touch.on && touch.y < -.45 ? 1 : 0), turn = clamp((key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + p.x + touch.x, -1, 1), st = p.stand || key.ShiftLeft || key.ShiftRight || (touch.on && touch.y > .55), skid = p.skid || key.KeyC, wh = p.wheel || key.KeyX, air = me.h > .01, up = ground.raised(me.x, me.z), v = Math.abs(me.v);
    const id = me.travel, profile = travel[id];
    if (flight.elevated) {
      const pitch = touch.on ? -touch.y : p.y + brake - go;
      flight.step(dt, { go, brake, turn, boost: st, pitch: clamp(pitch, -1, 1) }, opt.hour);
      return;
    }
    if (id === 'aranya') {
      shake = Math.max(shake, aranya.step(me, dt, { turn, go: touch.on && touch.y > -.3 ? 1 : go, brake, pace: touch.on ? clamp((touch.y - .12) / .6) : p.go ? p.go * (p.stand ? 1 : .6) : st ? 1 : 0, hold: !!(key.Space || p.hop), haul: !!st }));
      if (me.h < .05 && !solid.out({ x: me.x, z: me.z }, .5, me.gy)) lastSafe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy };
      sound.motor(aranya.swing.speed, 0, 0, false, id); return;
    }
    if (pilot.on && !air) {
      physics.grab = Math.abs(turn) > .4 || brake > .4 ? (physics.grab ?? 0) + dt : 0;
      if (physics.grab > .12) { pilot.off(me); showPilot(); say('Autopilot off', 'The wheel is yours'); }
    }
    if (pilot.on) {
      if (!air) pilot.step(me, dt, { ...profile, fast: st || p.go > .5 || key.KeyW || key.ArrowUp, cars: traffic.cars.filter(c => c.x < 1e5).map(c => [c, traffic.kinds[c.m]]).concat(traffic.trams.bodies.map(c => [c, { w: c.w, l: 2 * c.half }])) });
      if (!pilot.on) { showPilot(); }
    } else if (id !== 'scooter') {
      me.braking = brake > .1;
      if (!air) drive(me, dt, go, brake, turn, st, { skid, wet: weather.ground, up });
    } else {
      driveScooter(me, dt, { go, brake, turn, boost: st, skid, wheel: wh, hands: !!(p.hands || key.KeyZ) }, { air, up, wet: weather.ground });
    }
    const nm = Math.abs(me.pitch) > .32 ? (me.pitch > 0 ? 'Wheelie' : 'Stoppie') : me.hands ? 'No hands' : air ? 'Air' : v > 3 && Math.abs(me.slip) > (id === 'car' ? .22 : .3) ? (id === 'car' ? 'Drift' : 'Skid') : ''; if (nm !== trick.k) { if (trick.t > .7 && trick.k) { const sp = Math.round(Math.abs(me.spin) / Math.PI) * 180; award(trick.k === 'Air' && sp ? sp + '° spin' : trick.k, `${trick.t.toFixed(1)} s`); } trick = { k: nm, t: 0 }; } trick.t += dt;
    const ox = me.x, oz = me.z, a = me.yaw;
    integrateMove(me, dt);
    const hit = pilot.ghost ? null : resolveWalls(me, solid);
    if (hit) {
      const imp = resolveWallImpact(me, hit, dt);
      if (imp > 3) { sound.thud(clamp(imp / 8, .35, 1)); shake = Math.max(shake, clamp(imp / 28, .12, .3)); vibrate(imp / 14, 150); }
    }
    for (const c of traffic.cars) if (c.honk && T - honk > .7) { honk = T; sound.horn(c, me, c.honk); c.honk = ''; }
    if (!pilot.ghost) for (const vehicle of traffic.cars.concat(traffic.trams.bodies)) for(let c=vehicle;c;c=c.trailer) {
      const shift=c.trailer?(6-hinge)/2:0;
      const rx = me.x - c.x, rz = me.z - c.z; if (Math.abs(rx) + Math.abs(rz) > 14 || Math.abs((c.y ?? vehicle.y ?? me.y) - me.y) > 2.5) continue;
      const k = traffic.kinds[c.m] ?? c, s = Math.sin(c.yaw), q = Math.cos(c.yaw), X = rx * q - rz * s, Z = rx * s + rz * q + shift, extent = id === 'car' ? 1.02 : 0,
        hw = k.w / 2 + profile.width / 2 + extent * Math.abs(Math.sin(c.yaw + a)),
        hl = (c.half ?? k.l / 2) - shift + profile.width / 2 + extent * Math.abs(Math.cos(c.yaw + a));
      if (Math.abs(X) < hw && Math.abs(Z) < hl && me.h < 1.2) {
        const px = hw - Math.abs(X), pz = hl - Math.abs(Z); let lx = 0, lz = 0;
        if (px < pz) lx = Math.sign(X || 1) * px; else lz = Math.sign(Z || 1) * pz;
        const wx = lx * q + lz * s, wz = -lx * s + lz * q, wl = Math.hypot(wx, wz) || 1;
        me.x += wx; me.z += wz;
        const imp = resolveCarBump(me, wx / wl, wz / wl);
        if (imp > 2.2) { sound.thud(clamp(imp / 8, .4, 1)); shake = Math.max(shake, clamp(imp / 26, .14, .32)); vibrate(imp / 14, 150); }
      }
    }
    const t = tiles.tile(me.x, me.z); if (!t) { me.x = ox; me.z = oz; me.v *= .5; me.lat = 0; if (!tiles.open(ox + Math.sin(a) * 12, oz - Math.cos(a) * 12) && T - (physics.e ?? -9) > 4) { physics.e = T; say('The edge of the city', WORDS.edge); } }
    const gy = ground.height(me.x, me.z, me.gy); if (air || me.vy) { me.vy -= 9.8 * dt; me.h += me.vy * dt - (gy - (me.gy ?? gy)); if (me.h <= 0) { if (me.vy < -2) { sound.thud(.8); shake = Math.min(.2, -me.vy * .03); vibrate(-me.vy / 16, 95); } me.h = 0; me.vy = 0; } } { const s = Math.sin(me.yaw) * .65, c = Math.cos(me.yaw) * .65, g = Math.atan2(ground.height(me.x + s, me.z - c, gy) - ground.height(me.x - s, me.z + c, gy), 1.3); me.tilt = lerp(me.tilt ?? 0, air ? 0 : g, 1 - Math.exp(-dt * 10)); if (!air && id !== 'foot' && id !== 'glider') me.v -= Math.sin(clamp(g, -.25, .25)) * (go ? 1.6 : 4.2) * dt * (Math.abs(me.v) > .3 || Math.abs(g) > .06 && !brake && v > .05 ? 1 : 0); } me.gy = gy; me.deck = Math.abs(gy - H(me.x, me.z)) > 1.2; me.y = gy + Math.max(0, me.h); const d = Math.hypot(me.x - ox, me.z - oz) * Math.sign(me.v); me.v = limitSpeed(id, me.v);
    me.roll += id === 'scooter' ? d / WHEEL : d;
    if (id === 'foot' || id === 'glider') me.stride += d / strideAt(v);
    me.pedaling = id === 'bike' && (pilot.on ? !me.braking : go > 0 && !brake) && me.v > 0;
    if (me.pedaling) me.stride += d / 5.5;
    me.foot = v < .35; if (!hit && v > 2 && Math.abs(me.pitch) < .1 && !up) lastSafe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy }; sound.motor(Math.abs(me.v), go, brake, me.stand || (id === 'car' && st), id === 'glider' ? 'foot' : id, Math.abs(me.slip ?? 0));
  }
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), over = { a: new THREE.Vector3(), b: new THREE.Vector3() };
  function place(m, e, l) {
    if (me.travel === 'aranya' && mode !== 'cover' && mode !== 'fly') return aranya.place(m, me, cameraLook, e, l, key.KeyQ);
    if (me.travel === 'glider' && flight.elevated) {
      const yaw = me.yaw + cameraLook.x + (key.KeyQ ? Math.PI : 0);
      const s = Math.sin(yaw), c = Math.cos(yaw);
      if (m === 0) {
        const pitch = (me.flight?.angle ?? 0) - cameraLook.y;
        e.set(me.x, me.y + 1.25, me.z);
        l.set(me.x + s, e.y + Math.tan(clamp(pitch, -1.35, 1.35)), me.z - c);
      } else {
        const d = m === 1 ? 12 : 24;
        const height = (m === 1 ? 4.7 : 16) + d * cameraLook.y;
        e.set(me.x - s*d, me.y + height, me.z + c*d);
        e.y = Math.max(e.y, H(e.x,e.z) + 2);
        l.set(me.x + s*5, me.y + 1 + me.vy * .35, me.z - c*5);
      }
      return;
    }
    const chaseDrift = m === 1 && me.v > 2 ? (me.slip ?? 0) * (me.travel === 'car' ? .55 : .35) : 0;
    const yaw = me.yaw + chaseDrift + (key.KeyQ ? Math.PI : 0) + cameraLook.x, s = Math.sin(yaw), c = Math.cos(yaw), fs = Math.sin(me.yaw), fc = Math.cos(me.yaw);
    if (m === 0 && me.travel !== 'scooter') {
      const foot = me.travel === 'foot' || me.travel === 'glider', bike = me.travel === 'bike', car = me.travel === 'car';
      const offset = foot ? 0 : -.28;
      const bob = foot ? Math.sin(me.stride * 4 * Math.PI) * Math.min(.038, Math.abs(me.v) * .012) : 0;
      e.set(me.x + fs * offset, me.y + (foot ? 1.64 : 1.57) + bob, me.z - fc * offset);
      if (car) driverEye(me, e);
      const slope = (car ? me.carGrade?.pitch : null) ?? me.tilt ?? 0;
      const pitch = (bike ? -.27 : -.12) + slope * .8 + (car ? (me.dive ?? 0) * .6 : 0) - cameraLook.y;
      l.set(e.x + s * Math.cos(pitch) * 5, e.y + Math.sin(pitch) * 5, e.z - c * Math.cos(pitch) * 5);
    }
    else if (m === 0) { const bob = (.0015 * Math.sin(me.roll * .57) + .0007 * Math.sin(me.roll * 1.7)) * Math.min(1, Math.abs(me.v) / 6); e.set(me.x + fs * -.405, me.y + 1.425 + bob + Math.max(0, me.pitch) * .25, me.z - fc * -.405); const p = -.213 + (me.pitch || (me.dive ?? 0)) * .55 + (me.tilt ?? 0) * .8 - cameraLook.y; l.set(e.x + s * Math.cos(p) * 5, e.y + Math.sin(p) * 5, e.z - c * Math.cos(p) * 5); }
    else { const spd = Math.abs(me.v), car = me.travel === 'car', d = m === 1 ? (car ? 5.3 + Math.min(1.3, spd * .04) : 4.2 + Math.min(.6, spd * .025)) : 13, h = (m === 1 ? (car ? 2.3 : 2.05) : 10) + cameraLook.y * d * .7; let ex = me.x - s * d, ez = me.z + c * d; const t = Math.max(.12, solid.ray(me.x, me.z, ex, ez, me.gy) - .06); ex = lerp(me.x, ex, t); ez = lerp(me.z, ez, t); const roof = ground.under(me.x, me.z, me.y) || ground.under(ex, ez, me.y); e.set(ex, Math.max(me.y + Math.min(roof ? 2.6 : 99, lerp(1.7, Math.max(.4, h), t)), ground.height(ex, ez, me.y) + .5), ez); l.set(me.x + s * 2.8, me.y + (car ? 1.25 : 1.35), me.z - c * 2.8); }
  }
  // Where the opening flight goes: past every roof between here and the rider, and round the landmarks that are not houses.
  function chart() {
    const back = Math.min(170, over.a.distanceTo(A) * .3), knee = [me.x - Math.sin(me.yaw) * back, me.z + Math.cos(me.yaw) * back], line = [];
    for (let i = 0; i <= 40; i++) { const k = i / 40; line.push([(1 - k) ** 2 * over.a.x + 2 * k * (1 - k) * knee[0] + k * k * A.x, (1 - k) ** 2 * over.a.z + 2 * k * (1 - k) * knee[1] + k * k * A.z]); }
    const round = (x, z, r, h) => ({ y: H(x, z) + h, ring: Array.from({ length: 10 }, (_, i) => [x + r * Math.cos(i * .628), z + r * Math.sin(i * .628)]) });
    over.to = A.clone();
    over.path = arrival(over.a.toArray(), A.toArray(), me.yaw, [...far.roofs(line, 20), ...PEAKS.map(p => round(...p))], H);
  }
  let ry = 0; function camera(dt) {
    if (mode === 'cover') { const a = 2.45 + T * .02; eye.set(me.x + Math.sin(a) * 650, H(me.x, me.z) + 300, me.z - Math.cos(a) * 650); aim.set(me.x, H(me.x, me.z) + 45, me.z); cam.fov = 46; cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(aim); }
    else if (mode === 'fly') { fly += dt / 7; const t = clamp(fly), k = t * t * t * (t * (t * 6 - 15) + 10); place(camMode, A, B); if (!over.path) chart(); eye.fromArray(over.path(k)).addScaledVector(eye.clone().subVectors(A, over.to), k); aim.lerpVectors(over.b, B, clamp(k * 1.25 - .25)); cam.fov = lerp(46, camMode ? 60 : 66, k); cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(aim); if (fly >= 1) { mode = 'ride'; document.body.classList.add('riding'); hint(); } }
    else { place(camMode, A, B); if (camMode === 0) { eye.copy(A); aim.copy(B); } else { if (me.travel === 'aranya') { const [x, y, z] = aranya.swing.v; for (const q of [eye, aim]) { q.x += x * dt; q.y += y * dt; q.z += z * dt; } } const k = 1 - Math.exp(-dt * (me.travel === 'car' ? 8.5 : me.travel === 'aranya' ? 5 : 7)); eye.lerp(A, k); aim.lerp(B, 1 - Math.exp(-dt * 12)); } if (shake > 0) { shake = Math.max(0, shake - dt); eye.y += Math.sin(T * 70) * shake * .06; } cam.fov = lerp(cam.fov, (camMode ? 58 : 66) + Math.min(11, Math.abs(me.v) * .33), 1 - Math.exp(-dt * 3)); cam.position.copy(eye); ry = lerp(ry, camMode === 0 ? me.lean * (me.travel === 'car' ? .45 : .31) : 0, 1 - Math.exp(-dt * 8)); cam.up.set(0, 1, 0); cam.lookAt(aim); cam.rotateZ(-ry); if (pilot.view) { const w = 1 - Math.exp(-dt * 1.6), a = Math.atan2(pilot.view.x - me.x, me.z - pilot.view.z) - me.yaw; look.x = lerp(look.x, clamp(Math.atan2(Math.sin(a), Math.cos(a)), -2.2, 2.2), w); look.y = lerp(look.y, camMode === 2 ? 0 : -.2, w); } else if (!ptr.size) { const q = Math.exp(-dt * (me.v > 1 ? 1.6 : 0)); look.x *= q; look.y *= q; } }
    cam.near = mode === 'cover' || (mode === 'fly' && fly < .7) ? 3 : .2; cam.updateProjectionMatrix(); }
  const HINT = PHONE ? ['Hold and slide a thumb to ride and steer', 'Flick up with a second thumb to hop', 'Tap the little map to open the big one'] : ['W for the throttle, A and D to steer, S to brake', 'Shift for full power, Space to hop', 'X for a wheelie, C to skid, B for the horn', 'V changes the view, M opens the map']; const LINES = PHONE ? ['Hold a thumb to walk, slide it up to run', 'Walls work the same: just keep going up', 'Hold Swing with the other thumb, let go to fly', 'Zip pulls you up to a roof', 'Push gives you a shove in mid-air'] : ['W to walk, Shift to run, up walls too', 'Walk over a roof edge to climb down', 'Hold Space to swing, let go to fly', 'Keep holding and the next line comes by itself', 'E pulls you to a roof, Shift hauls the line in', 'F pushes you on in mid-air'];
  function hint() { if (me.travel === 'glider') return flightHint(); if (padMode) {
    const bound = action => BUTTON_NAMES[padOptions.bindings[action]];
    say(me.travel === 'aranya' ? 'Hold ' + bound('hop') + ' to swing' : 'RT / R2 to move · Left stick to steer',
      bound('map') + ' opens the map · ' + bound('menu') + ' pauses');
    return;
  } const list = me.travel === 'aranya' ? LINES : HINT; list.forEach((h, i) => setTimeout(() => mode === 'ride' && !bare && !padMode && me.travel !== 'glider' && !me.roof && (me.travel === 'aranya') === (list === LINES) && say(h), 700 + i * 4200)); }
  $('#go').addEventListener('click', () => { sound.start(); document.body.classList.add('gone'); view.focus({ preventScroll: true }); eye.copy(cam.position); over.path = null; over.a.copy(cam.position); over.b.set(me.x, H(me.x, me.z) + 45, me.z); if (bench) { camMode = 0; mode = 'ride'; document.body.classList.add('riding'); return; } mode = 'fly'; fly = Q.has('nofly') ? 1 : matchMedia('(prefers-reduced-motion: reduce)').matches ? .97 : 0; });
  const heard = { trees: 0, tables: 0, sea: 0, park: 0, bells: m => Math.max(.08, ...BELLS.map(b => clamp(1.15 - Math.hypot(m.x - b[0], m.z - b[1]) / 450))) }, hear = () => { heard.cafe = null; let nearest = 16; let a = 0, b = 0; for (const t of tiles.ready) { if (tiles.far(t.i, t.j, me.x, me.z) > 28) continue; const x = me.x - t.ox, z = me.z - t.oz; for (const q of t.W.trees) if (Math.abs(q[0] - x) < 22 && Math.abs(q[1] - z) < 22) a++; for (const q of t.tables) { const d = Math.hypot(q[0] - x, q[2] - z); if (d < nearest) { nearest = d; heard.cafe = { x: t.ox + q[0], z: t.oz + q[2] }; } if (d < 28) b += 1 - d / 28; } } heard.trees = clamp(a / 10); heard.tables = clamp(b / 3); heard.sea = seaProximity(me.x, me.z); heard.park = parkProximity(me.x, me.z, me.y, heard.trees); heard.dog = people.pack.all.reduce((b, d) => !b || Math.hypot(d.x - me.x, d.z - me.z) < Math.hypot(b.x - me.x, b.z - me.z) ? d : b, null); heard.flock = people.birds.nearest(me); };
  const mc = $('#mini'), sp = $('#speed'), here = $('#here'), spot = $('#spot'); let ui = 0, last = performance.now(), cull = 9;
  sky.probe.hide = on => { player.hide(on); if (on) drops.mesh.visible = false; else drops.mesh.visible = weather.rain > .02; };
  let lamp = -1; const lens = () => { const y = H(cam.position.x, cam.position.z), high = cam.position.y - y > 40; return high ? [me.x, H(me.x, me.z) + 70, me.z] : [me.x + Math.sin(me.yaw) * 1.5, me.y + 2.6, me.z - Math.cos(me.yaw) * 1.5]; };
  let above = 0; // metres between a flyer and the ground, eased so that neither a roof's edge nor a return to it makes the haze jump
  function picture(dt) {
    above += ((flight.elevated ? me.h : 0) - above) * (1 - Math.exp(-dt * 1.5));
    cam.getWorldDirection(A); const l = Math.hypot(A.x, A.z) || 1, low = cam.position.y - me.y < 25; sky.follow(me, cam.position, low ? [A.x / l, A.z / l] : [0, 0], above, Math.min(me.x - city.rect[0], me.z - city.rect[1], city.rect[2] - me.x, city.rect[3] - me.z)); sky.waves.step(cam, sceneHeight); if (!native) renderer.shadowMap.needsUpdate = true; // in every picture: what moves would leave an older shadow behind and flicker
    if(native){
      // WebGPU schedules shadows per light. Only the main view refreshes them.
      const shadow=sky.sun.shadow;
      shadow.autoUpdate=shadow.needsUpdate=false;
      if(mode==='ride' && camMode===0) sky.probe.update(me,cam);
      shadow.needsUpdate=true;
    }
    if (!native && (lamp !== opt.hour || mode === 'wait')) { lamp = opt.hour; renderer.shadowMap.needsUpdate = true; sky.U.lod.value = 4; sky.U.disc.value = 0; sky.probe.now(...lens()); sky.probe.now(...lens()); } else if(!native) { sky.U.lod.value = 4; sky.U.disc.value = 0; sky.probe.step(...lens()); }
    sky.U.lod.value = 0; sky.U.disc.value = 1; if (post) post.draw(me, dt, dark); else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
  }
  const fps = $('#fps');
  let sampleStart = null, frames = 0, shelter = 0; // shelter: 1 in a tunnel, where it does not rain
  document.addEventListener('visibilitychange', () => { sampleStart = null; });
  const frameClock=MOBILE && !BENCH && !Q.has('still') ? new MobileClock() : null;
  const frame=native ? guardFrame(tick,recover) : tick;
  function tick(now,first=false) {
    if(frameClock && !first){
      if(mode!=='ride') frameClock.reset();
      else if(!frameClock.due(now)){ requestAnimationFrame(frame); return; }
    }
    // Use real frame intervals, independent of the capped simulation step.
    if (mode !== 'ride' || document.hidden) sampleStart = null;
    else if (sampleStart === null) { sampleStart = now; frames = 0; fps.textContent = ''; }
    else {
      frames++;
      if (now - sampleStart >= 1000) {
        fps.textContent = Math.round(frames * 1000 / (now - sampleStart)) + (native ? ' FPS · WebGPU' : ' FPS');
        sampleStart = now;
        frames = 0;
      }
    }
    const interval = now - last, raw = Math.min(.25, interval / 1000), dt = Math.min(.05, raw); last = now; pollGamepad(now, dt); const live = mode === 'ride' || mode === 'fly' || mode === 'cover';
    if (below.on) { under(dt); if (!first && !Q.has('still')) requestAnimationFrame(frame); return; }
    // While the clouds draw in, the light follows a little each frame. The street's own reflections catch up through the probe.
    if (live || mode === 'menu') { if (weather.step(dt)) { shine(); sky.probe.seen = null; } soak(weather.ground); storm.step(weather.bolt, cam, sceneHeight); sound.rain(live ? weather.rain * (1 + .6 * weather.storm) * (1 - .85 * shelter) : 0, weather.ground, mode === 'ride' ? Math.abs(me.v) : 0, weather.gust); const th = weather.consumeThunder(); if (th && live) sound.thunder(th); }
    const watch = mode === 'ride' ? bench?.watch : null; watch?.begin(bench.second); watch?.at('logic');
    if (live) { T += dt; moment.value = wind.value = T; inhabited.value = traffic.quiet ? 0 : 1; moving(T); sky.U.t.value = T; if (mode === 'ride') { const n = Math.ceil(dt / (Math.abs(me.v) > 13 ? .01 : .017)); if (bench) bench.place(me, tiles); else if (!ride_.aboard) for (let i = 0; i < n && mode === 'ride'; i++) physics(dt / n); courier?.tick(dt); } if (!watch?.still) { traffic.update(dt, me, cam); if (mode === 'ride' && !bench && !flight.elevated) ride_.step(dt, steer(), camMode !== 0); people.update(dt, me, cam); } tiles.signals(traffic.phase); }
    else if (ride_.aboard && (mode === 'menu' || mode === 'map')) advance(-Math.min(1, (now - (tick.was ?? now)) / 1000)); // a paused ride waits
    tick.was = now;
    watch?.at('streets');
    if (mode !== 'wait') { const s = clamp(Math.abs(me.v) / 6) * 160 + Math.max(0, Math.abs(me.v) - 13) * 9; const working = tiles.step(me.x, me.z, raw>.025 ? 1.4 : hi ? 3.4 : 2.6, [Math.sin(me.yaw) * s*Math.sign(me.v), -Math.cos(me.yaw) * s*Math.sign(me.v)]); if (bench && mode === 'ride') { bench.sample(interval, working); if (bench.left !== ui) { ui = bench.left; sp.textContent = Math.round(3.6 * ROUTE.speed); here.textContent = `Speed test, ${ui} s left`; } } if (!(T * 60 % 2 | 0)) far.step(me.x, me.z, above); else forest.step(me.x, me.z); }
    watch?.at('logic');
    spill(tiles,me,traffic.cars,dark); parcelAt.update(courier?.goal, ground.height, me, T);
    me.carGrade = me.travel === 'car' && !ride_.aboard && me.h < .02
      ? wheelGrade((x, z) => ground.height(x, z, me.gy), me.x, me.z, -me.yaw, 'fiat5', traffic.kinds.fiat5.w)
      : null;
    rider.brake(mode === 'ride' && (me.braking || Math.abs(me.v) < .2)); player.loaded = !!courier?.carrying; player.update(me, dt, ride_.aboard || camMode === 0 && mode !== 'cover' && !(mode === 'fly' && (!over.path || eye.distanceTo(over.to) > 1.7))); if (!(mode === 'ride' && ride_.eye(cam, camMode, cameraLook))) camera(dt); else if (!ptr.size) { const q = Math.exp(-dt * (Math.abs(ride_.state.you.v) > .3 ? 1.6 : 0)); look.x *= q; look.y *= q; } drops.dry = ride_.aboard ? camMode === 0 : camMode === 0 && me.travel === 'car' && mode !== 'cover' && mode !== 'fly'; { const p = cam.position; shelter += ((mode === 'ride' && ground.under(p.x, p.z, me.gy ?? me.y) ? 1 : 0) - shelter) * (1 - Math.exp(-dt * 6)); } drops.roofs = ride_.roofs(); drops.step(dt, weather.rain * (1 - shelter), mode === 'ride' ? me : { yaw: 0, v: 0 }, cam, sky.U.haze.value, dark, sceneHeight); const f = me;
    if (++cull > 8) { cull = 0; hear(); for (const c of world.cyclists?.list ?? []) if (c.ring) { c.ring = false; if (mode === 'ride') sound.ring(c, me); } const x = cam.position.y > 90 ? f.x : cam.position.x, z = cam.position.y > 90 ? f.z : cam.position.z; tiles.update(x, z); skinStep(x, z); port.step(x, z); }
    if (people.birds.rose) { if (live) sound.flutter(people.birds.rose, me); people.birds.rose = null; }
    sound.street(mode === 'ride' || mode === 'fly' && fly > .5, me, traffic.cars, opt.hour, heard, traffic.rail, traffic.quiet, people.P, people.zombies);
    if (mode === 'ride' && !bench && (ui -= dt) < 0) { ui = .12; flightHud(); if (!ride_.aboard) { const n = flight.elevated ? null : below.near(me.x, me.z); if (n !== door) { door = n; stairs.hidden = !n; if (n) stairs.querySelector('b').textContent = n.name; } } if (!ride_.aboard) { const n = me.deck ? null : nearby(me.x, me.z, spot.hidden ? null : spot.textContent); spot.hidden = !n; if (n && n !== spot.textContent) spot.textContent = n; } if (!flight.elevated && recordTrail(trail, me.x, me.z)) store.set('trail', trail); if (!ride_.aboard) errand(); else showJob(); mini(mc, tiles, me, city.docks, city.metro, courier?.goal ?? pin, courier?.leg ?? guide.leg); const stop = !flight.elevated && guide.step(me.x, me.z, pilot.on ? pilot.ended(me, 9) ? 12 : 5 : undefined); if (stop) { if (pilot.on) pilot.arrive(stop.done ? null : guide.leg, stop.sight); say(stop.done ? stop.name + ' · tour complete' : stop.name, stop.done ? stop.note : `${stop.note}. Next: ${stop.next.name}`, 5200); follow(); } if (pin) { const pd = Math.hypot(pin.x - me.x, pin.z - me.z); if (!flight.elevated && !guide.on && pd < 35) { say(pin.name, 'Arrived'); setPin(null); } else { pinName.textContent = (pin.step ? pin.step + ' ' : '★ ') + pin.name; pinFar.textContent = formatDistance(pd); pinHud.hidden = false; } } else pinHud.hidden = true; sp.textContent = Math.round((me.travel === 'aranya' ? aranya.swing.speed : Math.abs(me.v)) * 3.6); const s = streets(me.x, me.z, me.deck ? me.gy : null); if (flight.elevated) { here.textContent = me.roof?.name ?? s ?? ''; street = ''; } else if (s && s !== street) { street = s; here.textContent = s; if (!found.has(s)) { found.add(s); store.set('streets', [...found]); } } for (const [n, x, z, r] of LAND) if (!flight.elevated && !seen.has(n) && Math.hypot(me.x - x, me.z - z) < r) { seen.add(n); store.set('lands', [...seen]); say(n, `Landmark ${seen.size} of ${LAND.length}`); } }
    // Resizing clears the WebGL drawing buffer. Always redraw in the same frame.
    if (opt.adapt && mode === 'ride' && !bench && !Q.has('fix')) { if (frameClock?.rate!==30 && pace.step(raw)) resizePending = true; }
    if(mode!=='map' && mode!=='wait'){
      if(resizePending){ size(); resizePending=false; }
      watch?.at('draw');
      picture(dt);
    }
    watch?.end();
    if (!first && !Q.has('still')) requestAnimationFrame(frame); }
  cam.layers.enable(SMALL);
  // Put the camera at the actual cover position before capturing the
  // environment. The first frame can then reuse it without a second bake.
  camera(0);
  sky.follow(me,cam.position);
  sky.U.lod.value=4;
  sky.U.disc.value=0;
  await step(.76,'Lighting the sky');
  const vantage=lens();
  if(native) await settled(); // WebGPU gets every picture before it first draws
  if(!native) sky.probe.prime(...vantage);
  await step(.8,'Shading the streets');
  const rehearsed=native ? null : rehearse(scene,[...traffic.cast(),...people.cast()]);
  if(post) await post.warm();
  else await renderer.compileAsync(scene,cam);
  if(!native){
    await step(.86,'Catching reflections');
    for(const face of sky.probe.capture(...vantage)) await step(.86+.015*face);
  }
  lamp=opt.hour;
  await step(.97,'Opening the city');
  last=performance.now();
  tick(last,true);
  rehearsed?.();
  if(post && !native) world.shaders=o=>post.warm(o);
  await step(1);
  document.body.classList.add('ready');
  // Keep the map behind the first real aerial view until it has faded in.
  const clear=()=>{ release(); $('#atlas')?.remove(); };
  if(weather.calm) clear();
  else setTimeout(clear,950);
  if (BENCH) { $('#cover h1').textContent = 'Speed test'; $('#where').textContent = `One minute ${ROUTE.speed ? 'along ' + ROUTE.street + ' on a fixed route' : 'at the starting point'}. Keep this page in view and leave the controls alone.`; $('#go').textContent = 'Start the test'; } $('#go').disabled = false; window.__game = { behind, settled, fit: () => { resizePending = true; }, get restart() { return flight.elevated ? flight.exit : me; }, onboard: ride_, aranya, below, ascend, descend, weather, me, post, picture, sky, sound, tiles, far, forest, port, city, solid, H, ride, guide, pilot, radio, big, choose, get courier() { return courier; }, parcelAt, cam, scene, renderer, act, key, setHour, frame, traffic, people, set mode(m) { mode = m; if (m === 'ride') document.body.classList.add('gone', 'riding'); }, get mode() { return mode; }, set cam3(v) { camMode = v; eye.set(0, 0, 0); }, snapCam() { place(camMode, eye, aim); cam.fov = camMode ? 60 : 66; } }; if (!Q.has('still')) requestAnimationFrame(frame);
  calm(renderer);
  let arrived = 0; settled().then(() => { arrived = performance.now(); if (!native) sky.probe.seen = null; }); // the town far off looks different in the reflections now
  if (BENCH) bench = makeBench(window.__game, { get arrived() { return arrived; }, version: __VERSION__, edges: !!post?.smooth && opt.edges, quality: MOBILE ? 'Mobile' : hi ? 'Full' : 'Lighter', ready: performance.now(), rain: weather.on, why: Q.has('why') && (Q.get('why') || 'all') });
  $('#speedtest').addEventListener('click', () => { const u = graphicsURL(new URL(location.pathname, location.href),native); u.searchParams.set('bench', ''); u.searchParams.set('q', opt.q); location.assign(u); });
  window.claude?.hot?.snapshot?.(() => ({ hour: opt.hour, me: { x: me.x, z: me.z, yaw: me.yaw } }));
}
const go = d => boot(d).catch(e => { if(recover) return recover(e); console.error(e); $('#what').textContent = 'Something failed while building the city: ' + e.message; }); const hot = window.claude?.hot; const again = () => { try { const v = JSON.parse(sessionStorage.getItem(STORE + 'again')); sessionStorage.removeItem(STORE + 'again'); return v; } catch { return null; } }; hot?.ready ? hot.ready(go) : go(hot?.data ?? again() ?? {});
