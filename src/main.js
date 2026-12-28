import {makeFlight} from './player/flight.js';
import { makeControls } from './player/controls.js';
import { makeGamepadPlay } from './ui/gamepadPlay.js';
import {graphicsURL,guardDevice,guardFrame} from './render/graphics.js';
import {aerial} from './buildings/aerial.js';
import {behind} from './render/behind.js';
import {spill} from './street/spill.js';
import {cityHour,moment,inhabited} from './buildings/business.js';
import {loadSignFonts} from './buildings/signStyle.js';
import {bringDisplays} from './buildings/city.js';
import { begin, ride as calm, settled } from './shared/later.js';
import {hinge} from './traffic/articulation.js';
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
import { lampLevel } from './street/lamps.js';
import { arrival } from './player/arrival.js';
import { THREE, clamp, lerp, loadImages, NIMG, PHONE, REACH, SMALL } from './shared/util.js';
import { listed, nearby } from './buildings/places.js';
import { PEAKS, START, WORDS } from '#city/facts';
import * as FACTS from '#city/facts';
import { TEMPLE, moving } from '#city/scenery';
import { H, TILE } from './shared/land.js';
import { Tiles } from './street/tiles.js';
import { buildFar, loadFar } from './buildings/far.js';
import { buildForest } from './nature/forest.js';
import { buildPort } from './street/port.js';
import { setUploader, skinStep, skinSettle } from './buildings/skin.js';
import { wind, lit } from './nature/nature.js';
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
import { Courier } from './player/courier.js';
import { makeDoor } from './player/parcel.js';
import { keepRide, keptRide, store } from './shared/store.js';
import { cityFile, loadCity } from './street/cityFiles.js';
import { Walls } from './street/walls.js';
import { nearestRoad } from './traffic/nearestRoad.js';
import { makeHearing } from './sound/hearing.js';
import { makeNoonGun } from './sound/noonGun.js';
import { makeDayClock } from './ui/dayClock.js';
import { makeDelivery } from './ui/delivery.js';
import { wirePictureSettings } from './ui/pictureSettings.js';
import { wireModes } from './ui/modes.js';
import { makeSubway } from './subway/index.js';
import { makeRide } from './transit/ride.js';
import { advance } from './transit/transitClock.js';
const COURIER = FACTS.COURIER;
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
    keepRide({me:x==null ? undefined : {x,z,yaw,gy},hour:opt.hour});
    // Explicit start parameters would override the restored ride.
    if(window.__game && !BENCH){
      url.searchParams.delete('at');
      url.searchParams.delete('t');
    }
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
  await step(.02, 'Unfolding the map'); const { city, metro, rails, tours, busNames } = await loadCity();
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
    if(me.travel==='aranya' && me.h>.5) Object.assign(me,trip.safe); // from the roofs back to the street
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
      if (!trip.view) trip.view = 1;
    }
    if (id !== 'glider') takeoff.hidden = true;
    if (!terrace) liftButton.hidden = instruments.hidden = true;
    selector.value=id;
    const swings=id==='aranya'; $('#lines').hidden=!swings;
    if(swings){ if(pilot.on){ pilot.off(me); showPilot(); } aranya.start(); if(trip.view===0) trip.view=1; } else tiles.aloft(!!me.roof);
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
  let trick = { k: '', t: 0 }, honk = 0;
  // Where the ride stands. The parts of the game share this.
  const trip = {
    mode: 'cover', // cover, fly, ride, menu, map, or wait while the city around is changed
    view: +(Q.get('cam') ?? store.get('cam', 0)), // 0 first person, 1 chase, 2 from above
    time: 0, // seconds played
    fly: 0, // how far the opening flight is, from 0 to 1
    bare: false, // nothing but the picture on screen
    street: '',
    safe: { x: me.x, z: me.z, yaw: me.yaw }, // where to go back to
    shake: 0
  };
  const cameraLook = { get x() { return look.x + pad.look.x + (pad.ride.rear ? Math.PI : 0); }, get y() { return clamp(look.y + pad.look.y, -.7, .5); } };
  const trail = store.get('trail', []), pinHud = $('#pinHud'), pinName = $('#pinName'), pinFar = $('#pinFar'); let pin = store.get('pin', null), guide = new Guide(tours, store.get('tour', null)); const setPin = p => { pin = p; store.set('pin', p); big.setPin(p); if (!p) pinHud.hidden = true; };
  if (guide.on) pin = guide.stop;
  const pilot = new Autopilot(solid, (...a) => traffic.light(...a), (...a) => traffic.lane(...a)), pilotButton = $('#pilot');
  const showPilot = () => { pilotButton.hidden = !guide.on && !pilot.on; pilotButton.setAttribute('aria-pressed', pilot.on); pilotButton.textContent = pilot.on ? 'Autopilot on' : 'Autopilot'; };
  const weather = new Weather();
  const flight = makeFlight({
    scene, tiles, blocks: aranya.blocks, solid, me, sound, weather, say, retry: returnToLaunch,
    onLand() {
      chooseTravel('foot');
      trip.safe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy };
    }
  });
  city.launches = flight.sites;
  const liftButton = $('#lift'), takeoff = $('#takeoff'), instruments = $('#flightInfo');
  chooseTravel(BENCH ? 'scooter' : Q.get('travel') ?? 'scooter');
  const follow = () => { store.set('tour', guide.state); setPin(guide.stop); showPilot(); };
  city.public = [...listed()];
  const jump = async (s, exact) => { // `exact`: just there, with this heading, even where no cars drive
    if (flight.elevated || flight.start) flight.clear();
    if (ride_.aboard) ride_.leave(1, true); ride_.hide(); if (below.on) surface(); big.close(); trip.mode = 'wait'; if (!exact?.quiet) say(s[2] ? s[2].replace(/^\d+\s*-?\s*/, '') : 'Bike station', 'On our way there'); Object.assign(me, { v: 0, h: 0, vy: 0, pitch: 0, slip: 0, spin: 0 }); await tiles.settle(s[0], s[1], hi ? 300 : 180); await skinSettle(s[0], s[1], 4000); ride(s[0], s[1], s[2]); if (exact) { Object.assign(me, { x: s[0], z: s[1], yaw: exact.yaw ?? me.yaw, gy: undefined }); trip.safe = { x: me.x, z: me.z, yaw: me.yaw, gy: undefined }; } traffic.again(); people.again(); me.y = me.gy = tiles.height(me.x, me.z, me.gy); place(trip.view, eye, aim); lamp=-1; post?.cut(); trip.mode = 'ride'; };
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
  function ride(x, z, name = '') { // onto the nearest road, along it
    Object.assign(me, nearestRoad(traffic.streets(), x, z, name, (x, z) => tiles.tile(x, z)) ?? { x, z, gy: undefined });
    trip.safe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy };
  }
  const award = (t, s) => { if (t) say(t, s); }, act = {
    hop() {
      if (me.travel === 'glider') {
        if (trip.mode === 'ride') { flight.launch(); if (flight.running) ride_.hide(); }
        return;
      }
      if (me.roof) return;
      if (ride_.aboard) { if (trip.mode === 'ride') ride_.sit(); return; } if (me.travel==='aranya') return; if (me.travel!=='car' && me.h <= .01 && trip.mode === 'ride') { me.vy = 2.7 + Math.min(1, Math.abs(me.v) / 10); me.h = .02; me.spin = 0; sound.thud(.4); } }, zip() { if (me.travel === 'aranya' && trip.mode === 'ride') aranya.zipNow(); }, push() { if (me.travel === 'aranya' && trip.mode === 'ride') aranya.pushNow(); }, bell() { if (me.travel === 'aranya') act.push(); else if(me.travel==='car') sound.honk(); else sound.bell(); }, view() { trip.view = (trip.view + 1) % 3; store.set('cam', trip.view); say(VIEWS[trip.view]); }, map() { if (big.on) { big.close(); trip.mode = 'ride'; } else if (trip.mode === 'ride') { trip.mode = 'map'; big.open(below.on ? below.above() : me); } }, back() {
      if (trip.mode !== 'ride') return;
      if (flight.start && me.travel === 'glider') return returnToLaunch('Back at launch');
      if (me.roof) return useLift();
      if (ride_.aboard) { ride_.leave(ride_.state.side); return; } Object.assign(me, trip.safe, { v: 0, h: 0, vy: 0, pitch: 0 }); say('Back on the street'); }, hide() { trip.bare = !trip.bare; document.body.classList.toggle('bare', trip.bare); },
    stairs: () => me.roof || liftSite() ? useLift() : flight.elevated ? undefined : ride_.aboard ? ride_.state.cabin && (ride_.state.c.door > .75 ? ride_.leave(ride_.state.side) : say('Doors closed', 'Get off at the next stop')) : ride_.offer ? ride_.board() : descend(),
    stops() { if (trip.mode === 'ride' && ride_.aboard) ride_.list(); },
    jobs() { if (trip.mode === 'map') act.map(); if (trip.mode === 'ride') act.menu(); if (trip.mode === 'menu') { drawModes(play); pages.show('modes', true); } },
    async pilot() {
      if (trip.mode !== 'ride' || bench || ride_.aboard) return;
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
      if (trip.mode !== 'ride' && trip.mode !== 'menu') return;
      dayClock.swap(dark >= .5);
      if (trip.mode === 'ride') say(dayClock.text);
    },
    radio() { radio.on ? radio.off() : radio.play(); }, stationDown() { radio.turn(-1); }, stationUp() { radio.turn(1); },
    rain() { chooseWeather(KINDS[(KINDS.indexOf(weather.kind) + 1) % 3]); if (trip.mode === 'ride') say({ clear: 'Clearing up', rain: 'Here comes the rain', storm: 'A thunderstorm is rolling in' }[weather.kind]); },
    menu() { if (bench) return; if (big.on) return act.map(); const on = trip.mode !== 'menu'; if (trip.mode === 'cover' || trip.mode === 'fly' || trip.mode === 'wait') return; trip.mode = on ? 'menu' : 'ride'; $('#menu').hidden = !on; if (on) { $('#returnLabel').textContent = flight.start && me.travel === 'glider' ? 'Return to launch' : 'Return to the street'; feedback(); $('#finds').textContent = `${found.size} of ${allStreets} streets ridden, ${seen.size} of ${LAND.length} landmarks found.`; $('#camera').value = trip.view; $('#display').checked = !trip.bare; drawModes(play); pages.open(); $('#on').focus({ preventScroll: true }); } } };
  // Below ground only some of it makes sense.
  for (const k of ['hop', 'zip', 'push', 'bell', 'view', 'pilot', 'time', 'rain', 'back']) { const f = act[k]; act[k] = (...a) => below.on ? k === 'back' && trip.mode === 'ride' ? below.back() : undefined : f(...a); }
  const whereabouts = () => below.on ? below.above() : me;
  // The courier: its jobs in the menu, the parcel in the street and what is left of the time.
  let play = 'free', courier = null; const parcelAt = makeDoor(scene);
  const drawModes = wireModes({ $, courier: () => courier, by: () => me.travel, here: whereabouts, choose: it => choose(it), drop: () => delivery.drop(),
    take(route) {
      if (me.flight || flight.running) { $('#jobHead').textContent = 'Land before taking a parcel'; return; }
      if (guide.on) { guide.end(); follow(); } if (pilot.on) { pilot.off(me); showPilot(); }
      if (me.roof) flight.descend();
      courier.take(route); if (me.travel === 'aranya' || me.travel === 'glider') chooseTravel('bike'); act.menu(); delivery.show(); say(`Pick up ${route.parcel}`, `${route.from.name}, ${route.from.street}`, 5200);
    } });
  const delivery = makeDelivery({ $, courier: () => courier, me, here: whereabouts, store, sound, say });
  const VIEWS = ['First person', 'Chase view', 'From above'], pages = makeMenu({ box: $('#menu'), resume() { document.activeElement?.blur(); act.menu(); }, map() { act.menu(); act.map(); } });
  VIEWS.forEach((name, i) => $('#camera').add(new Option(name, i))); $('#camera').addEventListener('change', e => { trip.view = +e.target.value; store.set('cam', trip.view); }); $('#display').addEventListener('change', act.hide);
  const radio = makeRadio({ station: store.get('station', undefined), volume: store.get('radioVolume', .6), changed: (...a) => panel(...a) }), panel = wireRadio(radio, { $, say, store, riding: () => trip.mode === 'ride' }); radio.mute(opt.mute);
  $('#version span').textContent = __VERSION__;
  const feedback = makeFeedback(() => ({ version: __VERSION__, place: $('#here').textContent, link: spotLink(location.href, { ...me, hour: opt.hour }) }));
  const GO={foot:'on foot',bike:'by bicycle',scooter:'by scooter',car:'by car'};
  function changeTravel(id){
    if(below.on){ selector.value='foot'; say('On foot','Whatever you ride waits upstairs'); return; }
    if(ride_.aboard){ selector.value='foot'; say('On board','Get off first'); return; }
    if(bench || me.travel===id || !['menu','ride'].includes(trip.mode)) return;
    if (me.flight || flight.running) { selector.value = me.travel; say('Land or return to launch first'); return; }
    if(courier && !courier.may(id)){ selector.value=me.travel; say('You have a parcel',id==='aranya' ? `${WORDS.swinger} takes no parcels` : `Go on ${GO[courier.job.by]} or on foot`); return; }
    chooseTravel(id);
    trick={k:'',t:0};
    look.x=look.y=0;
    place(trip.view,eye,aim);
    post?.cut();
    if (id === 'glider') flightHint();
    else say(travel[id].label);
    if(id==='aranya') setTimeout(hint,1500);
  }
  selector.onchange=()=>{changeTravel(selector.value);selector.blur();};
  const controls = makeControls({ $, view, trip, me, act, aranya, busy: () => !!bench, changeTravel }), { key, touch, look } = controls;
  document.querySelectorAll('[data-do]').forEach(b => b.addEventListener('click', () => { act[b.dataset.do](); if (!pad.on) b.blur(); }));
  // Buses and trams: wait at a stop, step in, ride and step out.
  const ride_ = makeRide({ scene, traffic, tiles, me, hi, say, sound, metro, names: busNames,
    el: Object.fromEntries(Object.entries({ board: 'board', boardText: 'board', stop: 'stop', stopName: 'stopName', rows: 'arrivals', bar: 'ride', barText: 'rideNext', out: 'rideOut', list: 'stops', listRows: 'stopRows' }).map(([k, id]) => [k, $('#' + id)])),
    onBoard() { if (pilot.on) { pilot.off(me); showPilot(); } stairs.hidden = true; door = null; spot.hidden = true; document.body.classList.add('aboard'); look.x = look.y = 0; },
    onLeave() { document.body.classList.remove('aboard'); trip.safe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy }; post?.cut(); },
    /** The clock of the buses has moved on: a delivery pays for it, and a long way ahead is built before it is shown. */
    async onSkip(seconds, moved) {
      courier?.tick(seconds); if (!moved) return;
      trip.mode = 'wait'; await shade(true); traffic.again(); people.again(); ride_.step(0, steer(), trip.view !== 0); traffic.update(.016, me, cam); ride_.step(0, steer(), trip.view !== 0);
      await tiles.settle(me.x, me.z, hi ? 260 : 170); await skinSettle(me.x, me.z, 4000); lamp = -1; post?.cut(); trip.mode = 'ride'; await shade(false);
    },
    travelFoot() { if (me.travel !== 'foot') chooseTravel('foot'); } });
  $('#board').addEventListener('click', e => { ride_.board(); e.currentTarget.blur(); });
  for (const [id, f] of [['#rideStops', () => ride_.list()], ['#rideSit', () => ride_.sit()], ['#rideOut', () => act.stairs()]]) $(id).addEventListener('click', e => { f(); e.currentTarget.blur(); });
  // The stairs to the metro. The picture goes dark for a moment, and the city stays as it was until one comes up again.
  const below = makeSubway({ renderer, cam, lines: rails, metro, hi, native }), stairs = $('#stairs'), dim = $('#dim'); let door = null;
  const shade = async on => { dim.classList.toggle('on', on); await new Promise(r => setTimeout(r, Q.has('still') ? 0 : 320)); };
  async function descend() {
    if (!door || trip.mode !== 'ride' || below.on || bench) return; const k = door; trip.mode = 'wait'; stairs.hidden = true; if (pilot.on) { pilot.off(me); showPilot(); }
    if (me.travel !== 'foot') chooseTravel('foot'); await shade(true); Object.assign(me, { x: k.front[0], z: k.front[1], yaw: k.look, gy: undefined, v: 0, h: 0, vy: 0 }); trip.safe = { x: me.x, z: me.z, yaw: me.yaw }; look.x = look.y = 0;
    below.enter(door); door = null; document.body.classList.add('below'); const p = below.station; here.textContent = trip.street = p.spec.name; sound.below(true); trip.mode = 'ride'; say(p.spec.name, p.line.line + ` · ${WORDS.towards} ` + p.line.ways.map(w => w.stops.at(-1)[0].split(' | ')[0]).join(' / ')); await shade(false);
  }
  async function ascend(k) {
    trip.mode = 'wait'; const name = below.station.spec.halls?.[k.e] ?? below.station.spec.name; await shade(true); surface(); look.x = look.y = 0; await jump([...k.front, ''], { yaw: k.look, quiet: true }); say(name, 'Back on the street'); await shade(false);
  }
  /** Along a passage to another line. */
  async function change(l) { trip.mode = 'wait'; await shade(true); below.change(l); here.textContent = trip.street = l.name; trip.mode = 'ride'; say(l.name, 'Now at ' + l.line.line); await shade(false); }
  const surface = () => { below.leave(); document.body.classList.remove('below'); trip.street = ''; sound.below(false); cam.near = .2; };
  stairs.addEventListener('click', () => { act.stairs(); stairs.blur(); });
  function resetCamera() {
    look.x = look.y = pad.look.x = pad.look.y = 0;
    place(trip.view, eye, aim);
    post?.cut();
    ui = 0;
  }
  function liftSite() {
    if (below.on || ride_.aboard || flight.elevated || courier?.on || me.h > .1) return null;
    return me.travel === 'foot' || me.travel === 'glider' ? flight.near() : null;
  }
  async function useLift() {
    if (trip.mode !== 'ride' || flight.running) return;
    const site = liftSite();
    if (!site && !me.roof) return;
    trip.mode = 'wait';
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
    trip.mode = 'ride';
    await shade(false);
  }
  async function returnToLaunch(reason) {
    const from = flight.start;
    if (!from || trip.mode !== 'ride') return;
    if (reason !== 'Back at launch') { sound.thud(.65); pad.rumble(.5, 120); }
    const entry = from.exit ?? from;
    await jump([entry.x,entry.z,''], { yaw: entry.yaw, quiet: true });
    flight.restore(from);
    resetCamera();
    say(reason, 'Ready to launch');
  }
  function flightHint() {
    const launch = pad.on ? pad.buttonName('hop') : PHONE ? 'Launch' : 'Space';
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
  const steer = () => controls.steer(pad.ride);
  /** A moment below ground: walk, listen, draw. */
  function under(dt) {
    if (trip.mode === 'ride') { trip.time += dt; courier?.tick(dt); const k = below.step(dt, steer(), opt.hour); if (k) return void (k.front ? ascend(k) : change(k)); const n = below.news; if (n?.place) { here.textContent = trip.street = n.place; const q = below.above(); tiles.settle(q.x, q.z, 190); /* the map above, and a quicker way up */ } else if (n) { say(n.title, n.text); if (n.stop ?? n.soon) sound.announce(n.stop ?? n.soon, !!n.stop); } controls.ahead(dt, Math.abs(below.you.v) > .3); if ((ui -= dt) < 0) { ui = .12; mini(mc, tiles, below.above(), city.docks, city.metro, courier?.goal ?? pin, null); delivery.show(); sp.textContent = Math.round(Math.abs(below.you.v) * 3.6); } }
    sound.rain(0, 0, 0, 0); sound.street(false, me, [], opt.hour, heard); sound.motor(0, 0, 0, false, 'foot'); if (below.on) sound.metro(below.noise);
    if (resizePending) { size(); resizePending = false; } if (trip.mode !== 'map' && below.on) { below.eye(cameraLook); below.draw(dark); }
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
  const dayClock = makeDayClock({ $, store, moved: makeNoonGun(me, sound, say), turn(h) {
    cityHour.value = opt.hour = world.hour = h;
    return shine();
  } });
  weather.set(Q.has('storm') ? 'storm' : Q.has('rain') ? 'rain' : BENCH ? 'clear' : store.get('weather', store.get('rain', false)), true); $('#weather').value = weather.kind; $('#weather').onchange = e => chooseWeather(e.target.value);
  dayClock.set(opt.hour);
  // One mode at a time: free, courier or zombies.
  function choose(it) {
    play = it; if (it !== 'courier') delivery.drop(); if (it === 'zombies' && ride_.aboard) ride_.leave(1);
    if (people.zombies !== (it === 'zombies')) {
      people.zombies = !people.zombies;
      if(people.zombies) people.clearExtras();
      traffic.setQuiet(people.zombies,me);
      if (!people.zombies) people.again();
    }
    drawModes(play);
    if (it === 'courier' && !courier) cityFile('courier.json').then(plan => { courier ??= new Courier(plan, store.get('courier', null)); drawModes(play); }).catch(() => { $('#jobHead').textContent = 'No parcels today'; });
  }
  people.zombies = Q.has('zombies');
  traffic.setQuiet(people.zombies,me);
  if (!COURIER) $('#courierMode').remove();
  if (people.zombies) play = 'zombies'; else if (COURIER && Q.has('courier') && !BENCH) choose('courier'); drawModes(play);
  let lastThud = -1;
  people.impact = () => {
    if(trip.time-lastThud>.09) { sound.thud(1); trip.shake=Math.max(trip.shake,.08); lastThud=trip.time; }
  };
  // Detail is built in from the start, so a change needs the city built again, at the same spot.
  wirePictureSettings({ $, store, native, ride() {
    const { x, z, yaw, gy } = flight.elevated ? flight.exit : me;
    return { me: { x, z, yaw, gy }, hour: opt.hour };
  } });
  $('#adapt').checked = opt.adapt; $('#adapt').addEventListener('change', e => { opt.adapt = e.target.checked; store.set('adapt', opt.adapt); resizePending = true; });
  // Only Mobile draws without smooth edges unless asked to.
  $('#edgesRow').hidden = !post?.smooth; $('#edges').checked = opt.edges; post?.smooth?.(opt.edges);
  $('#edges').addEventListener('change', e => { opt.edges = e.target.checked; store.set('edges', opt.edges); post.smooth(opt.edges); });
  $('#mute').checked = !opt.mute; $('#mute').addEventListener('change', e => { store.set('mute', !e.target.checked); sound.mute(!e.target.checked); radio.mute(!e.target.checked); });
  if (PHONE) $('dl').innerHTML = [['Hold', 'Throttle'], ['Slide left, right', 'Steer'], ['Slide up', 'Run, sprint or boost'], ['Slide down', 'Brake'], ['2nd thumb flick', 'Hop'], ['2nd thumb tap', 'Horn']].map(([a, b]) => `<div><dt style="min-width:9em">${a}</dt><dd>${b}</dd></div>`).join('');
  $('#resetRide').addEventListener('click', () => { act.menu(); act.back(); });
  const pad = makeGamepadPlay({ $, store, trip, me, act, pages, big, onboard: ride_, here: whereabouts, busy: () => !!bench, say, sounds() {
    const audio = sound.level.c;
    if (audio?.state === 'suspended' && !opt.mute) audio.resume().catch(() => {});
  } });
  function physics(dt) {
    const p = pad.ride, { go, brake, turn, boost: st } = steer(), skid = p.skid || key.KeyC, wh = p.wheel || key.KeyX, air = me.h > .01, up = ground.raised(me.x, me.z), v = Math.abs(me.v);
    const id = me.travel, profile = travel[id];
    if (flight.elevated) {
      const pitch = touch.on ? -touch.y : p.y + brake - go;
      flight.step(dt, { go, brake, turn, boost: st, pitch: clamp(pitch, -1, 1) }, opt.hour);
      return;
    }
    if (id === 'aranya') {
      trip.shake = Math.max(trip.shake, aranya.step(me, dt, { turn, go: touch.on && touch.y > -.3 ? 1 : go, brake, pace: touch.on ? clamp((touch.y - .12) / .6) : p.go ? p.go * (p.stand ? 1 : .6) : st ? 1 : 0, hold: !!(key.Space || p.hop), haul: !!st }));
      if (me.h < .05 && !solid.out({ x: me.x, z: me.z }, .5, me.gy)) trip.safe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy };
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
      if (imp > 3) { sound.thud(clamp(imp / 8, .35, 1)); trip.shake = Math.max(trip.shake, clamp(imp / 28, .12, .3)); pad.rumble(imp / 14, 150); }
    }
    for (const c of traffic.cars) if (c.honk && trip.time - honk > .7) { honk = trip.time; sound.horn(c, me, c.honk); c.honk = ''; }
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
        if (imp > 2.2) { sound.thud(clamp(imp / 8, .4, 1)); trip.shake = Math.max(trip.shake, clamp(imp / 26, .14, .32)); pad.rumble(imp / 14, 150); }
      }
    }
    const t = tiles.tile(me.x, me.z); if (!t) { me.x = ox; me.z = oz; me.v *= .5; me.lat = 0; if (!tiles.open(ox + Math.sin(a) * 12, oz - Math.cos(a) * 12) && trip.time - (physics.e ?? -9) > 4) { physics.e = trip.time; say('The edge of the city', WORDS.edge); } }
    const gy = ground.height(me.x, me.z, me.gy); if (air || me.vy) { me.vy -= 9.8 * dt; me.h += me.vy * dt - (gy - (me.gy ?? gy)); if (me.h <= 0) { if (me.vy < -2) { sound.thud(.8); trip.shake = Math.min(.2, -me.vy * .03); pad.rumble(-me.vy / 16, 95); } me.h = 0; me.vy = 0; } } { const s = Math.sin(me.yaw) * .65, c = Math.cos(me.yaw) * .65, g = Math.atan2(ground.height(me.x + s, me.z - c, gy) - ground.height(me.x - s, me.z + c, gy), 1.3); me.tilt = lerp(me.tilt ?? 0, air ? 0 : g, 1 - Math.exp(-dt * 10)); if (!air && id !== 'foot' && id !== 'glider') me.v -= Math.sin(clamp(g, -.25, .25)) * (go ? 1.6 : 4.2) * dt * (Math.abs(me.v) > .3 || Math.abs(g) > .06 && !brake && v > .05 ? 1 : 0); } me.gy = gy; me.deck = Math.abs(gy - H(me.x, me.z)) > 1.2; me.y = gy + Math.max(0, me.h); const d = Math.hypot(me.x - ox, me.z - oz) * Math.sign(me.v); me.v = limitSpeed(id, me.v);
    me.roll += id === 'scooter' ? d / WHEEL : d;
    if (id === 'foot' || id === 'glider') me.stride += d / strideAt(v);
    me.pedaling = id === 'bike' && (pilot.on ? !me.braking : go > 0 && !brake) && me.v > 0;
    if (me.pedaling) me.stride += d / 5.5;
    me.foot = v < .35; if (!hit && v > 2 && Math.abs(me.pitch) < .1 && !up) trip.safe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy }; sound.motor(Math.abs(me.v), go, brake, me.stand || (id === 'car' && st), id === 'glider' ? 'foot' : id, Math.abs(me.slip ?? 0));
  }
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), over = { a: new THREE.Vector3(), b: new THREE.Vector3() };
  function place(m, e, l) {
    if (me.travel === 'aranya' && trip.mode !== 'cover' && trip.mode !== 'fly') return aranya.place(m, me, cameraLook, e, l, key.KeyQ);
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
    if (trip.mode === 'cover') { const a = 2.45 + trip.time * .02; eye.set(me.x + Math.sin(a) * 650, H(me.x, me.z) + 300, me.z - Math.cos(a) * 650); aim.set(me.x, H(me.x, me.z) + 45, me.z); cam.fov = 46; cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(aim); }
    else if (trip.mode === 'fly') { trip.fly += dt / 7; const t = clamp(trip.fly), k = t * t * t * (t * (t * 6 - 15) + 10); place(trip.view, A, B); if (!over.path) chart(); eye.fromArray(over.path(k)).addScaledVector(eye.clone().subVectors(A, over.to), k); aim.lerpVectors(over.b, B, clamp(k * 1.25 - .25)); cam.fov = lerp(46, trip.view ? 60 : 66, k); cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(aim); if (trip.fly >= 1) { trip.mode = 'ride'; document.body.classList.add('riding'); hint(); } }
    else { place(trip.view, A, B); if (trip.view === 0) { eye.copy(A); aim.copy(B); } else { if (me.travel === 'aranya') { const [x, y, z] = aranya.swing.v; for (const q of [eye, aim]) { q.x += x * dt; q.y += y * dt; q.z += z * dt; } } const k = 1 - Math.exp(-dt * (me.travel === 'car' ? 8.5 : me.travel === 'aranya' ? 5 : 7)); eye.lerp(A, k); aim.lerp(B, 1 - Math.exp(-dt * 12)); } if (trip.shake > 0) { trip.shake = Math.max(0, trip.shake - dt); eye.y += Math.sin(trip.time * 70) * trip.shake * .06; } cam.fov = lerp(cam.fov, (trip.view ? 58 : 66) + Math.min(11, Math.abs(me.v) * .33), 1 - Math.exp(-dt * 3)); cam.position.copy(eye); ry = lerp(ry, trip.view === 0 ? me.lean * (me.travel === 'car' ? .45 : .31) : 0, 1 - Math.exp(-dt * 8)); cam.up.set(0, 1, 0); cam.lookAt(aim); cam.rotateZ(-ry); if (pilot.view) { const w = 1 - Math.exp(-dt * 1.6), a = Math.atan2(pilot.view.x - me.x, me.z - pilot.view.z) - me.yaw; look.x = lerp(look.x, clamp(Math.atan2(Math.sin(a), Math.cos(a)), -2.2, 2.2), w); look.y = lerp(look.y, trip.view === 2 ? 0 : -.2, w); } else controls.ahead(dt, me.v > 1); }
    cam.near = trip.mode === 'cover' || (trip.mode === 'fly' && trip.fly < .7) ? 3 : .2; cam.updateProjectionMatrix(); }
  const HINT = PHONE ? ['Hold and slide a thumb to ride and steer', 'Flick up with a second thumb to hop', 'Tap the little map to open the big one'] : ['W for the throttle, A and D to steer, S to brake', 'Shift for full power, Space to hop', 'X for a wheelie, C to skid, B for the horn', 'V changes the view, M opens the map']; const LINES = PHONE ? ['Hold a thumb to walk, slide it up to run', 'Walls work the same: just keep going up', 'Hold Swing with the other thumb, let go to fly', 'Zip pulls you up to a roof', 'Push gives you a shove in mid-air'] : ['W to walk, Shift to run, up walls too', 'Walk over a roof edge to climb down', 'Hold Space to swing, let go to fly', 'Keep holding and the next line comes by itself', 'E pulls you to a roof, Shift hauls the line in', 'F pushes you on in mid-air'];
  function hint() { if (me.travel === 'glider') return flightHint(); if (pad.on) {
    say(me.travel === 'aranya' ? 'Hold ' + pad.buttonName('hop') + ' to swing' : 'RT / R2 to move · Left stick to steer',
      pad.buttonName('map') + ' opens the map · ' + pad.buttonName('menu') + ' pauses');
    return;
  } const list = me.travel === 'aranya' ? LINES : HINT; list.forEach((h, i) => setTimeout(() => trip.mode === 'ride' && !trip.bare && !pad.on && me.travel !== 'glider' && !me.roof && (me.travel === 'aranya') === (list === LINES) && say(h), 700 + i * 4200)); }
  $('#go').addEventListener('click', () => { sound.start(); document.body.classList.add('gone'); view.focus({ preventScroll: true }); eye.copy(cam.position); over.path = null; over.a.copy(cam.position); over.b.set(me.x, H(me.x, me.z) + 45, me.z); if (bench) { trip.view = 0; trip.mode = 'ride'; document.body.classList.add('riding'); return; } trip.mode = 'fly'; trip.fly = Q.has('nofly') ? 1 : matchMedia('(prefers-reduced-motion: reduce)').matches ? .97 : 0; });
  const { heard, listen } = makeHearing(me, tiles, people);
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
      if(trip.mode==='ride' && trip.view===0) sky.probe.update(me,cam);
      shadow.needsUpdate=true;
    }
    if (!native && (lamp !== opt.hour || trip.mode === 'wait')) { lamp = opt.hour; renderer.shadowMap.needsUpdate = true; sky.U.lod.value = 4; sky.U.disc.value = 0; sky.probe.now(...lens()); sky.probe.now(...lens()); } else if(!native) { sky.U.lod.value = 4; sky.U.disc.value = 0; sky.probe.step(...lens()); }
    sky.U.lod.value = 0; sky.U.disc.value = 1; if (post) post.draw(me, dt, dark); else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
  }
  const fps = $('#fps');
  let sampleStart = null, frames = 0, shelter = 0; // shelter: 1 in a tunnel, where it does not rain
  document.addEventListener('visibilitychange', () => { sampleStart = null; });
  const frameClock=MOBILE && !BENCH && !Q.has('still') ? new MobileClock() : null;
  const frame=native ? guardFrame(tick,recover) : tick;
  function tick(now,first=false) {
    if(frameClock && !first){
      if(trip.mode!=='ride') frameClock.reset();
      else if(!frameClock.due(now)){ requestAnimationFrame(frame); return; }
    }
    // Use real frame intervals, independent of the capped simulation step.
    if (trip.mode !== 'ride' || document.hidden) sampleStart = null;
    else if (sampleStart === null) { sampleStart = now; frames = 0; fps.textContent = ''; }
    else {
      frames++;
      if (now - sampleStart >= 1000) {
        fps.textContent = Math.round(frames * 1000 / (now - sampleStart)) + (native ? ' FPS · WebGPU' : ' FPS');
        sampleStart = now;
        frames = 0;
      }
    }
    const interval = now - last, raw = Math.min(.25, interval / 1000), dt = Math.min(.05, raw); last = now; pad.poll(now, dt); const live = trip.mode === 'ride' || trip.mode === 'fly' || trip.mode === 'cover';
    if (below.on) { under(dt); if (!first && !Q.has('still')) requestAnimationFrame(frame); return; }
    // While the clouds draw in, the light follows a little each frame. The street's own reflections catch up through the probe.
    if (live || trip.mode === 'menu') { if (weather.step(dt)) { shine(); sky.probe.seen = null; } soak(weather.ground); storm.step(weather.bolt, cam, sceneHeight); sound.rain(live ? weather.rain * (1 + .6 * weather.storm) * (1 - .85 * shelter) : 0, weather.ground, trip.mode === 'ride' ? Math.abs(me.v) : 0, weather.gust); const th = weather.consumeThunder(); if (th && live) sound.thunder(th); }
    const watch = trip.mode === 'ride' ? bench?.watch : null; watch?.begin(bench.second); watch?.at('logic');
    if (live) { trip.time += dt; moment.value = wind.value = trip.time; inhabited.value = traffic.quiet ? 0 : 1; moving(trip.time); sky.U.t.value = trip.time; if (trip.mode === 'ride') { const n = Math.ceil(dt / (Math.abs(me.v) > 13 ? .01 : .017)); if (bench) bench.place(me, tiles); else if (!ride_.aboard) for (let i = 0; i < n && trip.mode === 'ride'; i++) physics(dt / n); courier?.tick(dt); } if (!watch?.still) { traffic.update(dt, me, cam); if (trip.mode === 'ride' && !bench && !flight.elevated) ride_.step(dt, steer(), trip.view !== 0); people.update(dt, me, cam); } tiles.signals(traffic.phase); }
    else if (ride_.aboard && (trip.mode === 'menu' || trip.mode === 'map')) advance(-Math.min(1, (now - (tick.was ?? now)) / 1000)); // a paused ride waits
    tick.was = now;
    watch?.at('streets');
    if (trip.mode !== 'wait') { const s = clamp(Math.abs(me.v) / 6) * 160 + Math.max(0, Math.abs(me.v) - 13) * 9; const working = tiles.step(me.x, me.z, raw>.025 ? 1.4 : hi ? 3.4 : 2.6, [Math.sin(me.yaw) * s*Math.sign(me.v), -Math.cos(me.yaw) * s*Math.sign(me.v)]); if (bench && trip.mode === 'ride') { bench.sample(interval, working); if (bench.left !== ui) { ui = bench.left; sp.textContent = Math.round(3.6 * ROUTE.speed); here.textContent = `Speed test, ${ui} s left`; } } if (!(trip.time * 60 % 2 | 0)) far.step(me.x, me.z, above); else forest.step(me.x, me.z); }
    watch?.at('logic');
    spill(tiles,me,traffic.cars,dark); parcelAt.update(courier?.goal, ground.height, me, trip.time);
    me.carGrade = me.travel === 'car' && !ride_.aboard && me.h < .02
      ? wheelGrade((x, z) => ground.height(x, z, me.gy), me.x, me.z, -me.yaw, 'fiat5', traffic.kinds.fiat5.w)
      : null;
    rider.brake(trip.mode === 'ride' && (me.braking || Math.abs(me.v) < .2)); player.loaded = !!courier?.carrying; player.update(me, dt, ride_.aboard || trip.view === 0 && trip.mode !== 'cover' && !(trip.mode === 'fly' && (!over.path || eye.distanceTo(over.to) > 1.7))); if (!(trip.mode === 'ride' && ride_.eye(cam, trip.view, cameraLook))) camera(dt); else controls.ahead(dt, Math.abs(ride_.state.you.v) > .3); drops.dry = ride_.aboard ? trip.view === 0 : trip.view === 0 && me.travel === 'car' && trip.mode !== 'cover' && trip.mode !== 'fly'; { const p = cam.position; shelter += ((trip.mode === 'ride' && ground.under(p.x, p.z, me.gy ?? me.y) ? 1 : 0) - shelter) * (1 - Math.exp(-dt * 6)); } drops.roofs = ride_.roofs(); drops.step(dt, weather.rain * (1 - shelter), trip.mode === 'ride' ? me : { yaw: 0, v: 0 }, cam, sky.U.haze.value, dark, sceneHeight); const f = me;
    if (++cull > 8) { cull = 0; listen(); for (const c of world.cyclists?.list ?? []) if (c.ring) { c.ring = false; if (trip.mode === 'ride') sound.ring(c, me); } const x = cam.position.y > 90 ? f.x : cam.position.x, z = cam.position.y > 90 ? f.z : cam.position.z; tiles.update(x, z); skinStep(x, z); port.step(x, z); }
    if (people.birds.rose) { if (live) sound.flutter(people.birds.rose, me); people.birds.rose = null; }
    sound.street(trip.mode === 'ride' || trip.mode === 'fly' && trip.fly > .5, me, traffic.cars, opt.hour, heard, traffic.rail, traffic.quiet, people.P, people.zombies);
    if (trip.mode === 'ride' && !bench && (ui -= dt) < 0) { ui = .12; flightHud(); if (!ride_.aboard) { const n = flight.elevated ? null : below.near(me.x, me.z); if (n !== door) { door = n; stairs.hidden = !n; if (n) stairs.querySelector('b').textContent = n.name; } } if (!ride_.aboard) { const n = me.deck ? null : nearby(me.x, me.z, spot.hidden ? null : spot.textContent); spot.hidden = !n; if (n && n !== spot.textContent) spot.textContent = n; } if (!flight.elevated && recordTrail(trail, me.x, me.z)) store.set('trail', trail); if (!ride_.aboard) delivery.step(trip.time); else delivery.show(); mini(mc, tiles, me, city.docks, city.metro, courier?.goal ?? pin, courier?.leg ?? guide.leg); const stop = !flight.elevated && guide.step(me.x, me.z, pilot.on ? pilot.ended(me, 9) ? 12 : 5 : undefined); if (stop) { if (pilot.on) pilot.arrive(stop.done ? null : guide.leg, stop.sight); say(stop.done ? stop.name + ' · tour complete' : stop.name, stop.done ? stop.note : `${stop.note}. Next: ${stop.next.name}`, 5200); follow(); } if (pin) { const pd = Math.hypot(pin.x - me.x, pin.z - me.z); if (!flight.elevated && !guide.on && pd < 35) { say(pin.name, 'Arrived'); setPin(null); } else { pinName.textContent = (pin.step ? pin.step + ' ' : '★ ') + pin.name; pinFar.textContent = formatDistance(pd); pinHud.hidden = false; } } else pinHud.hidden = true; sp.textContent = Math.round((me.travel === 'aranya' ? aranya.swing.speed : Math.abs(me.v)) * 3.6); const s = streets(me.x, me.z, me.deck ? me.gy : null); if (flight.elevated) { here.textContent = me.roof?.name ?? s ?? ''; trip.street = ''; } else if (s && s !== trip.street) { trip.street = s; here.textContent = s; if (!found.has(s)) { found.add(s); store.set('streets', [...found]); } } for (const [n, x, z, r] of LAND) if (!flight.elevated && !seen.has(n) && Math.hypot(me.x - x, me.z - z) < r) { seen.add(n); store.set('lands', [...seen]); say(n, `Landmark ${seen.size} of ${LAND.length}`); } }
    // Resizing clears the WebGL drawing buffer. Always redraw in the same frame.
    if (opt.adapt && trip.mode === 'ride' && !bench && !Q.has('fix')) { if (frameClock?.rate!==30 && pace.step(raw)) resizePending = true; }
    if(trip.mode!=='map' && trip.mode!=='wait'){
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
  if (BENCH) { $('#cover h1').textContent = 'Speed test'; $('#where').textContent = `One minute ${ROUTE.speed ? 'along ' + ROUTE.street + ' on a fixed route' : 'at the starting point'}. Keep this page in view and leave the controls alone.`; $('#go').textContent = 'Start the test'; } $('#go').disabled = false; window.__game = { behind, settled, fit: () => { resizePending = true; }, get restart() { return flight.elevated ? flight.exit : me; }, onboard: ride_, aranya, below, ascend, descend, weather, me, post, picture, sky, sound, tiles, far, forest, port, city, solid, H, ride, guide, pilot, radio, big, choose, get courier() { return courier; }, parcelAt, cam, scene, renderer, act, key, setHour: dayClock.set, frame, traffic, people, set mode(m) { trip.mode = m; if (m === 'ride') document.body.classList.add('gone', 'riding'); }, get mode() { return trip.mode; }, set cam3(v) { trip.view = v; eye.set(0, 0, 0); }, snapCam() { place(trip.view, eye, aim); cam.fov = trip.view ? 60 : 66; } }; if (!Q.has('still')) requestAnimationFrame(frame);
  calm(renderer);
  let arrived = 0; settled().then(() => { arrived = performance.now(); if (!native) sky.probe.seen = null; }); // the town far off looks different in the reflections now
  if (BENCH) bench = makeBench(window.__game, { get arrived() { return arrived; }, version: __VERSION__, edges: !!post?.smooth && opt.edges, quality: MOBILE ? 'Mobile' : hi ? 'Full' : 'Lighter', ready: performance.now(), rain: weather.on, why: Q.has('why') && (Q.get('why') || 'all') });
  $('#speedtest').addEventListener('click', () => { const u = graphicsURL(new URL(location.pathname, location.href),native); u.searchParams.set('bench', ''); u.searchParams.set('q', opt.q); location.assign(u); });
  window.claude?.hot?.snapshot?.(() => ({ hour: opt.hour, me: { x: me.x, z: me.z, yaw: me.yaw } }));
}
const go = d => boot(d).catch(e => { if(recover) return recover(e); console.error(e); $('#what').textContent = 'Something failed while building the city: ' + e.message; }); const hot = window.claude?.hot; hot?.ready ? hot.ready(go) : go(hot?.data ?? keptRide() ?? {});
