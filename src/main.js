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
import {travel,switchTravel} from './player/travel.js';
import {makeAranya} from './player/aranya.js';
import {playerModels} from './player/player.js';
import {wheelGrade} from './traffic/rolling.js';
import {Guide,heading} from './player/tours.js';
import {Autopilot} from './player/autopilot.js';
import {makeFeedback,spotLink} from './ui/feedback.js';
import { Weather, KINDS, wet } from './sky/weather.js';
import { THREE, clamp, loadImages, NIMG, PHONE, REACH, SMALL } from './shared/util.js';
import { listed } from './buildings/places.js';
import { START, WORDS } from '#city/facts';
import * as FACTS from '#city/facts';
import { TEMPLE, moving } from '#city/scenery';
import { H, TILE } from './shared/land.js';
import { Tiles } from './street/tiles.js';
import { buildFar, loadFar } from './buildings/far.js';
import { buildForest } from './nature/forest.js';
import { buildPort } from './street/port.js';
import { setUploader, skinStep, skinSettle } from './buildings/skin.js';
import { wind } from './nature/nature.js';
import { buildTraffic } from './traffic/life.js';
import { buildPeople } from './people/walkers.js';
import { loadModels } from './traffic/fleet.js';
import { loadPeople } from './people/crowd.js';
import { makeRider } from './player/scooter.js';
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
import { say, bigMap } from './ui/ui.js';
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
import { makeCamera } from './player/camera.js';
import { makeRiding } from './player/riding.js';
import { makeClimate } from './sky/climate.js';
import { makePicture } from './render/picture.js';
import { makeFrameCount } from './ui/frameCount.js';
import { makeHints } from './ui/hints.js';
import { makeHud } from './ui/hud.js';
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
  const allStreets = city.count, found = new Set(store.get('streets', [])), LAND = city.finds, seen = new Set(store.get('lands', []));
  let bench = null;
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
  const trail = store.get('trail', []), pinHud = $('#pinHud'); let pin = store.get('pin', null), guide = new Guide(tours, store.get('tour', null)); const setPin = p => { pin = p; store.set('pin', p); big.setPin(p); if (!p) pinHud.hidden = true; };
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
    if (ride_.aboard) ride_.leave(1, true); ride_.hide(); if (below.on) surface(); big.close(); trip.mode = 'wait'; if (!exact?.quiet) say(s[2] ? s[2].replace(/^\d+\s*-?\s*/, '') : 'Bike station', 'On our way there'); Object.assign(me, { v: 0, h: 0, vy: 0, pitch: 0, slip: 0, spin: 0 }); await tiles.settle(s[0], s[1], hi ? 300 : 180); await skinSettle(s[0], s[1], 4000); ride(s[0], s[1], s[2]); if (exact) { Object.assign(me, { x: s[0], z: s[1], yaw: exact.yaw ?? me.yaw, gy: undefined }); trip.safe = { x: me.x, z: me.z, yaw: me.yaw, gy: undefined }; } traffic.again(); people.again(); me.y = me.gy = tiles.height(me.x, me.z, me.gy); camera.snap(); picture.renew(); post?.cut(); trip.mode = 'ride'; };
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
  const act = {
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
      dayClock.swap(climate.dark >= .5);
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
    riding.forgetTrick();
    look.x=look.y=0;
    camera.snap();
    post?.cut();
    if (id === 'glider') hints.flight();
    else say(travel[id].label);
    if(id==='aranya') setTimeout(hints.ride,1500);
  }
  selector.onchange=()=>{changeTravel(selector.value);selector.blur();};
  const controls = makeControls({ $, view, trip, me, act, aranya, busy: () => !!bench, changeTravel }), { key, look } = controls;
  document.querySelectorAll('[data-do]').forEach(b => b.addEventListener('click', () => { act[b.dataset.do](); if (!pad.on) b.blur(); }));
  // Buses and trams: wait at a stop, step in, ride and step out.
  const ride_ = makeRide({ scene, traffic, tiles, me, hi, say, sound, metro, names: busNames,
    el: Object.fromEntries(Object.entries({ board: 'board', boardText: 'board', stop: 'stop', stopName: 'stopName', rows: 'arrivals', bar: 'ride', barText: 'rideNext', out: 'rideOut', list: 'stops', listRows: 'stopRows' }).map(([k, id]) => [k, $('#' + id)])),
    onBoard() { if (pilot.on) { pilot.off(me); showPilot(); } stairs.hidden = true; door = null; $('#spot').hidden = true; document.body.classList.add('aboard'); look.x = look.y = 0; },
    onLeave() { document.body.classList.remove('aboard'); trip.safe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy }; post?.cut(); },
    /** The clock of the buses has moved on: a delivery pays for it, and a long way ahead is built before it is shown. */
    async onSkip(seconds, moved) {
      courier?.tick(seconds); if (!moved) return;
      trip.mode = 'wait'; await shade(true); traffic.again(); people.again(); ride_.step(0, steer(), trip.view !== 0); traffic.update(.016, me, cam); ride_.step(0, steer(), trip.view !== 0);
      await tiles.settle(me.x, me.z, hi ? 260 : 170); await skinSettle(me.x, me.z, 4000); picture.renew(); post?.cut(); trip.mode = 'ride'; await shade(false);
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
    camera.snap();
    post?.cut();
    hud.soon();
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
  const steer = () => controls.steer(pad.ride);
  /** A moment below ground: walk, listen, draw. */
  function under(dt) {
    if (trip.mode === 'ride') {
      trip.time += dt;
      courier?.tick(dt);
      const k = below.step(dt, steer(), opt.hour);
      if (k) return void (k.front ? ascend(k) : change(k));
      const { news } = below; // told once
      hud.station(news);
      if (news?.place) { const q = below.above(); tiles.settle(q.x, q.z, 190); } // the map above, and a quicker way up
      controls.ahead(dt, Math.abs(below.you.v) > .3);
      hud.below(dt);
    }
    sound.rain(0, 0, 0, 0); sound.street(false, me, [], opt.hour, heard); sound.motor(0, 0, 0, false, 'foot'); if (below.on) sound.metro(below.noise);
    if (resizePending) { size(); resizePending = false; } if (trip.mode !== 'map' && below.on) { below.eye(cameraLook); below.draw(climate.dark); }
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
  const climate = makeClimate({ scene, cam, hi, weather, sky, sound, rider, traffic, ground, temple, hour: () => opt.hour });
  function chooseWeather(kind) { weather.set(kind); $('#weather').value = weather.kind; if (!bench) store.set('weather', weather.kind); }
  const dayClock = makeDayClock({ $, store, moved: makeNoonGun(me, sound, say), turn(h) {
    cityHour.value = opt.hour = world.hour = h;
    return climate.shine();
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
  const riding = makeRiding({ trip, me, controls, pad, flight, aranya, pilot, showPilot, traffic, tiles, solid, ground, weather, sound, say, hour: () => opt.hour });
  const camera = makeCamera({ cam, trip, me, look: cameraLook, back: () => key.KeyQ, aranya, flight, pilot, solid, ground, far, controls, arrived() {
    document.body.classList.add('riding');
    hints.ride();
  } });
  const hints = makeHints({ trip, me, pad, say, launches: () => city.launches.length > 0 });
  $('#go').addEventListener('click', () => { sound.start(); document.body.classList.add('gone'); view.focus({ preventScroll: true }); camera.leaveCover(); if (bench) { trip.view = 0; trip.mode = 'ride'; document.body.classList.add('riding'); return; } trip.mode = 'fly'; trip.fly = Q.has('nofly') ? 1 : matchMedia('(prefers-reduced-motion: reduce)').matches ? .97 : 0; });
  const { heard, listen } = makeHearing(me, tiles, people);
  const here = $('#here');
  const hud = makeHud({ $, trip, me, city, tiles, store, say, sound, aranya, flight, onboard: ride_, below, delivery, courier: () => courier, pilot, found, seen, trail, liftSite,
    way: { get pin() { return pin; }, set pin(p) { setPin(p); }, get guide() { return guide; }, follow },
    doors: { look(n) { if (n === door) return; door = n; stairs.hidden = !n; if (n) stairs.querySelector('b').textContent = n.name; } } });
  const picture = makePicture({ renderer, native, scene, cam, sky, post, me, trip, flight, edges: city.rect, hour: () => opt.hour, dark: () => climate.dark });
  const countFrame = makeFrameCount($('#fps'), native ? ' FPS · WebGPU' : ' FPS');
  let last = performance.now(), cull = 9;
  sky.probe.hide = on => { player.hide(on); climate.hide(on); };
  const frameClock=MOBILE && !BENCH && !Q.has('still') ? new MobileClock() : null;
  const frame=native ? guardFrame(tick,recover) : tick;
  function tick(now,first=false) {
    if(frameClock && !first){
      if(trip.mode!=='ride') frameClock.reset();
      else if(!frameClock.due(now)){ requestAnimationFrame(frame); return; }
    }
    countFrame(now, trip.mode === 'ride');
    const interval = now - last, raw = Math.min(.25, interval / 1000), dt = Math.min(.05, raw); last = now; pad.poll(now, dt); const live = trip.mode === 'ride' || trip.mode === 'fly' || trip.mode === 'cover';
    if (below.on) { under(dt); if (!first && !Q.has('still')) requestAnimationFrame(frame); return; }
    if (live || trip.mode === 'menu') climate.step(dt, sceneHeight, live, trip.mode === 'ride' ? Math.abs(me.v) : 0);
    const watch = trip.mode === 'ride' ? bench?.watch : null; watch?.begin(bench.second); watch?.at('logic');
    if (live) { trip.time += dt; moment.value = wind.value = trip.time; inhabited.value = traffic.quiet ? 0 : 1; moving(trip.time); sky.U.t.value = trip.time; if (trip.mode === 'ride') { const n = Math.ceil(dt / (Math.abs(me.v) > 13 ? .01 : .017)); if (bench) bench.place(me, tiles); else if (!ride_.aboard) for (let i = 0; i < n && trip.mode === 'ride'; i++) riding.step(dt / n); courier?.tick(dt); } if (!watch?.still) { traffic.update(dt, me, cam); if (trip.mode === 'ride' && !bench && !flight.elevated) ride_.step(dt, steer(), trip.view !== 0); people.update(dt, me, cam); } tiles.signals(traffic.phase); }
    else if (ride_.aboard && (trip.mode === 'menu' || trip.mode === 'map')) advance(-Math.min(1, (now - (tick.was ?? now)) / 1000)); // a paused ride waits
    tick.was = now;
    watch?.at('streets');
    if (trip.mode !== 'wait') { const s = clamp(Math.abs(me.v) / 6) * 160 + Math.max(0, Math.abs(me.v) - 13) * 9; const working = tiles.step(me.x, me.z, raw>.025 ? 1.4 : hi ? 3.4 : 2.6, [Math.sin(me.yaw) * s*Math.sign(me.v), -Math.cos(me.yaw) * s*Math.sign(me.v)]); if (bench && trip.mode === 'ride') { bench.sample(interval, working); hud.test(bench.left, ROUTE.speed); } if (!(trip.time * 60 % 2 | 0)) far.step(me.x, me.z, picture.above); else forest.step(me.x, me.z); }
    watch?.at('logic');
    spill(tiles,me,traffic.cars,climate.dark); parcelAt.update(courier?.goal, ground.height, me, trip.time);
    me.carGrade = me.travel === 'car' && !ride_.aboard && me.h < .02
      ? wheelGrade((x, z) => ground.height(x, z, me.gy), me.x, me.z, -me.yaw, 'fiat5', traffic.kinds.fiat5.w)
      : null;
    rider.brake(trip.mode === 'ride' && (me.braking || Math.abs(me.v) < .2)); player.loaded = !!courier?.carrying; player.update(me, dt, ride_.aboard || trip.view === 0 && trip.mode !== 'cover' && !camera.outside); if (!(trip.mode === 'ride' && ride_.eye(cam, trip.view, cameraLook))) camera.step(dt); else controls.ahead(dt, Math.abs(ride_.state.you.v) > .3); const seated = ride_.aboard || me.travel === 'car' && trip.mode !== 'cover' && trip.mode !== 'fly'; climate.fall(dt, sceneHeight, me, trip.mode === 'ride', trip.view === 0 && seated, ride_.roofs());
    if (++cull > 8) { cull = 0; listen(); for (const c of world.cyclists?.list ?? []) if (c.ring) { c.ring = false; if (trip.mode === 'ride') sound.ring(c, me); } const x = cam.position.y > 90 ? me.x : cam.position.x, z = cam.position.y > 90 ? me.z : cam.position.z; tiles.update(x, z); skinStep(x, z); port.step(x, z); }
    if (people.birds.rose) { if (live) sound.flutter(people.birds.rose, me); people.birds.rose = null; }
    sound.street(trip.mode === 'ride' || trip.mode === 'fly' && trip.fly > .5, me, traffic.cars, opt.hour, heard, traffic.rail, traffic.quiet, people.P, people.zombies);
    if (trip.mode === 'ride' && !bench) hud.ride(dt);
    // Resizing clears the WebGL drawing buffer. Always redraw in the same frame.
    if (opt.adapt && trip.mode === 'ride' && !bench && !Q.has('fix')) { if (frameClock?.rate!==30 && pace.step(raw)) resizePending = true; }
    if(trip.mode!=='map' && trip.mode!=='wait'){
      if(resizePending){ size(); resizePending=false; }
      watch?.at('draw');
      picture.draw(dt, sceneHeight);
    }
    watch?.end();
    if (!first && !Q.has('still')) requestAnimationFrame(frame); }
  cam.layers.enable(SMALL);
  // Put the camera at the actual cover position before capturing the
  // environment. The first frame can then reuse it without a second bake.
  camera.step(0);
  sky.follow(me,cam.position);
  sky.U.lod.value=4;
  sky.U.disc.value=0;
  await step(.76,'Lighting the sky');
  const vantage=picture.lens();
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
  picture.caught();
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
  if (BENCH) { $('#cover h1').textContent = 'Speed test'; $('#where').textContent = `One minute ${ROUTE.speed ? 'along ' + ROUTE.street + ' on a fixed route' : 'at the starting point'}. Keep this page in view and leave the controls alone.`; $('#go').textContent = 'Start the test'; } $('#go').disabled = false; window.__game = { behind, settled, fit: () => { resizePending = true; }, get restart() { return flight.elevated ? flight.exit : me; }, onboard: ride_, aranya, below, ascend, descend, weather, me, post, picture: dt => picture.draw(dt, sceneHeight), sky, sound, tiles, far, forest, port, city, solid, H, ride, guide, pilot, radio, big, choose, get courier() { return courier; }, parcelAt, cam, scene, renderer, act, key, setHour: dayClock.set, frame, traffic, people, set mode(m) { trip.mode = m; if (m === 'ride') document.body.classList.add('gone', 'riding'); }, get mode() { return trip.mode; }, set cam3(v) { trip.view = v; camera.eye.set(0, 0, 0); }, snapCam() { camera.snap(); cam.fov = trip.view ? 60 : 66; } }; if (!Q.has('still')) requestAnimationFrame(frame);
  calm(renderer);
  let arrived = 0; settled().then(() => { arrived = performance.now(); if (!native) sky.probe.seen = null; }); // the town far off looks different in the reflections now
  if (BENCH) bench = makeBench(window.__game, { get arrived() { return arrived; }, version: __VERSION__, edges: !!post?.smooth && opt.edges, quality: MOBILE ? 'Mobile' : hi ? 'Full' : 'Lighter', ready: performance.now(), rain: weather.on, why: Q.has('why') && (Q.get('why') || 'all') });
  $('#speedtest').addEventListener('click', () => { const u = graphicsURL(new URL(location.pathname, location.href),native); u.searchParams.set('bench', ''); u.searchParams.set('q', opt.q); location.assign(u); });
  window.claude?.hot?.snapshot?.(() => ({ hour: opt.hour, me: { x: me.x, z: me.z, yaw: me.yaw } }));
}
const go = d => boot(d).catch(e => { if(recover) return recover(e); console.error(e); $('#what').textContent = 'Something failed while building the city: ' + e.message; }); const hot = window.claude?.hot; hot?.ready ? hot.ready(go) : go(hot?.data ?? keptRide() ?? {});
