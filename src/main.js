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
import {makeAranya} from './player/aranya.js';
import {playerModels} from './player/player.js';
import {wheelGrade} from './traffic/rolling.js';
import {Autopilot} from './player/autopilot.js';
import { Weather, wet } from './sky/weather.js';
import { THREE, clamp, loadImages, NIMG, REACH, SMALL } from './shared/util.js';
import { listed } from './buildings/places.js';
import { START } from '#city/facts';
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
import { RETRO, facets, retroPicture } from './render/retro.js';
import { makeSound } from './sound/sound.js';
import { makeRadio } from './ui/radio.js';
import { wireRadio } from './ui/radioPanel.js';
import { nearFirst } from './render/shroud.js';
import { Pace, MobileClock } from './render/pace.js';
import { DETAIL, MOBILE } from './shared/detail.js';
import { makeBench, steady, ROUTE } from './render/bench.js';
import { say, bigMap } from './ui/ui.js';
import { loadWater } from './nature/water.js';
import { makeDoor } from './player/parcel.js';
import { keepRide, keptRide, store } from './shared/store.js';
import { loadCity } from './street/cityFiles.js';
import { Walls } from './street/walls.js';
import { makeHearing } from './sound/hearing.js';
import { makeNoonGun } from './sound/noonGun.js';
import { makeDayClock } from './ui/dayClock.js';
import { makeCamera } from './player/camera.js';
import { makeRiding } from './player/riding.js';
import { makeClimate } from './sky/climate.js';
import { makePicture } from './render/picture.js';
import { makeFrameCount } from './ui/frameCount.js';
import { makeHints } from './ui/hints.js';
import { makeHud } from './ui/hud.js';
import { makeActions } from './ui/actions.js';
import { makePauseMenu } from './ui/pauseMenu.js';
import { makePlayModes } from './ui/playModes.js';
import { wireSettings } from './ui/settings.js';
import { makeViewSize } from './render/viewSize.js';
import { makeWay } from './ui/way.js';
import { makeTravelChoice } from './ui/travelChoice.js';
import { makeJourneys } from './ui/journeys.js';
import { makeRoofLift } from './ui/roofLift.js';
import { makeMetroTrips } from './ui/metroTrips.js';
import { makeBoarding } from './ui/boarding.js';
import { makeSubway } from './subway/index.js';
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
  const found = new Set(store.get('streets', [])), seen = new Set(store.get('lands', []));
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
  const trail = store.get('trail', []);
  // The parts that need one another. Those that are made later are added once they are all there.
  const game = { courier: null, bench: null };
  const pilot = new Autopilot(solid, (...a) => traffic.light(...a), (...a) => traffic.lane(...a));
  const way = makeWay({ $, me, store, tours, pilot, map: () => big }), { guide } = way;
  const weather = new Weather();
  const flight = makeFlight({
    scene, tiles, blocks: aranya.blocks, solid, me, sound, weather, say, retry: reason => journeys.backToLaunch(reason),
    onLand() {
      travelBy.choose('foot');
      trip.safe = { x: me.x, z: me.z, yaw: me.yaw, gy: me.gy };
    }
  });
  city.launches = flight.sites;
  const travelBy = makeTravelChoice({ $, me, trip, tiles, flight, aranya, way, say, post }, game);
  const journeys = makeJourneys({ $, me, trip, hi, still: Q.has('still'), tiles, traffic, people, flight, way, pilot, travel: travelBy, post, sound, say }, game);
  const lift = makeRoofLift({ $, me, trip, flight, way, journeys, say }, game);
  travelBy.choose(BENCH ? 'scooter' : Q.get('travel') ?? 'scooter');
  city.public = [...listed()];
  const big = bigMap(city, journeys.jump, { seen, trail, tours, guide, job: () => game.courier?.on ? { goal: game.courier.goal, leg: game.courier.leg, carrying: game.courier.carrying, parcel: game.courier.job.parcel } : null,
    slopeAt: flight.slopeAt,
    onLaunch: journeys.toLaunch, onTour: journeys.tour, open: (x, z) => tiles.open(x, z), pin: way.pin, onTrail: t => store.set('trail', t), onClose: () => act.map(),
    onPin(p) {
      if (guide.on) {
        guide.end();
        pilot.off(me);
        store.set('tour', null);
        way.showPilot();
      }
      way.keep(p);
      if (p) say(p.name, 'Waypoint set');
      else say('Waypoint cleared');
    } });
  const act = makeActions({ me, trip, store, flight, aranya, way, pilot, journeys, lift, weather, sound, say }, game);
  const whereabouts = () => below.on ? below.above() : me;
  const parcelAt = makeDoor(scene);
  const radio = makeRadio({ station: store.get('station', undefined), volume: store.get('radioVolume', .6), changed: (...a) => panel(...a) }), panel = wireRadio(radio, { $, say, store, riding: () => trip.mode === 'ride' }); radio.mute(opt.mute);
  const pause = makePauseMenu({ $, me, trip, city, flight, store, act, found, seen, hour: () => opt.hour }, game);
  const controls = makeControls({ $, view, trip, me, act, aranya, busy: () => !!game.bench, changeTravel: travelBy.change }), { key, look } = controls;
  document.querySelectorAll('[data-do]').forEach(b => b.addEventListener('click', () => { act[b.dataset.do](); if (!pad.on) b.blur(); }));
  const steer = () => controls.steer(pad.ride);
  const onboard = makeBoarding({ $, me, trip, cam, hi, scene, tiles, traffic, people, names: busNames, metro, post, sound, say, way, travel: travelBy, journeys, steer }, game);
  const below = makeSubway({ renderer, cam, lines: rails, metro, hi, native });
  const trips = makeMetroTrips({ $, me, trip, cam, below, tiles, sound, say, way, travel: travelBy, journeys }, game);
  /** A moment below ground: walk, listen, draw. */
  function under(dt) {
    if (trip.mode === 'ride' && trips.step(dt, steer(), opt.hour)) return;
    sound.rain(0, 0, 0, 0);
    sound.street(false, me, [], opt.hour, heard);
    sound.motor(0, 0, 0, false, 'foot');
    if (below.on) sound.metro(below.noise);
    viewSize.settle();
    if (trip.mode !== 'map' && below.on) {
      below.eye(cameraLook);
      below.draw(climate.dark);
    }
  }
  const viewSize = makeViewSize({ renderer, view, cam, post, pace, opt, dots: () => game.bench?.watch.dots });
  const climate = makeClimate({ scene, cam, hi, weather, sky, sound, rider, traffic, ground, temple, hour: () => opt.hour });
  const dayClock = makeDayClock({ $, store, moved: makeNoonGun(me, sound, say), turn(h) {
    cityHour.value = opt.hour = world.hour = h;
    return climate.shine();
  } });
  weather.set(Q.has('storm') ? 'storm' : Q.has('rain') ? 'rain' : BENCH ? 'clear' : store.get('weather', store.get('rain', false)), true);
  dayClock.set(opt.hour);
  people.zombies = Q.has('zombies');
  traffic.setQuiet(people.zombies,me);
  if (!COURIER) $('#courierMode').remove();
  const modes = makePlayModes({ $, me, store, traffic, people, flight, way, travel: travelBy, act, here: whereabouts, sound, say }, game), { delivery } = modes;
  if (COURIER && Q.has('courier') && !BENCH && !people.zombies) modes.choose('courier');
  else modes.draw();
  let lastThud = -1;
  people.impact = () => {
    if(trip.time-lastThud>.09) { sound.thud(1); trip.shake=Math.max(trip.shake,.08); lastThud=trip.time; }
  };
  const settings = wireSettings({ $, opt, store, native, post, sound, radio, weather, resize: viewSize.later, ride() {
    const { x, z, yaw, gy } = flight.elevated ? flight.exit : me;
    return { me: { x, z, yaw, gy }, hour: opt.hour };
  } }, game);
  const pad = makeGamepadPlay({ $, store, trip, me, act, pages: pause.pages, big, onboard, here: whereabouts, busy: () => !!game.bench, say, sounds() {
    const audio = sound.level.c;
    if (audio?.state === 'suspended' && !opt.mute) audio.resume().catch(() => {});
  } });
  const riding = makeRiding({ trip, me, controls, pad, flight, aranya, pilot, showPilot: way.showPilot, traffic, tiles, solid, ground, weather, sound, say, hour: () => opt.hour });
  const camera = makeCamera({ cam, trip, me, look: cameraLook, back: () => key.KeyQ, aranya, flight, pilot, solid, ground, far, controls, arrived() {
    document.body.classList.add('riding');
    hints.ride();
  } });
  const hints = makeHints({ trip, me, pad, say, launches: () => city.launches.length > 0 });
  $('#go').addEventListener('click', () => { sound.start(); document.body.classList.add('gone'); view.focus({ preventScroll: true }); camera.leaveCover(); if (game.bench) { trip.view = 0; trip.mode = 'ride'; document.body.classList.add('riding'); return; } trip.mode = 'fly'; trip.fly = Q.has('nofly') ? 1 : matchMedia('(prefers-reduced-motion: reduce)').matches ? .97 : 0; });
  const { heard, listen } = makeHearing(me, tiles, people);
  const hud = makeHud({ $, trip, me, city, tiles, store, say, sound, aranya, flight, onboard, below, delivery, courier: () => game.courier, pilot, found, seen, trail, liftSite: lift.site,
    way, doors: trips });
  const picture = makePicture({ renderer, native, scene, cam, sky, post, me, trip, flight, edges: city.rect, hour: () => opt.hour, dark: () => climate.dark });
  Object.assign(game, { act, big, look, radio, pause, settings, modes, dayClock, climate, pad, controls, camera, picture, hud, hints, riding, onboard, below, metro: trips });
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
    if (live || trip.mode === 'menu') climate.step(dt, viewSize.height, live, trip.mode === 'ride' ? Math.abs(me.v) : 0);
    const watch = trip.mode === 'ride' ? game.bench?.watch : null; watch?.begin(game.bench.second); watch?.at('logic');
    if (live) { trip.time += dt; moment.value = wind.value = trip.time; inhabited.value = traffic.quiet ? 0 : 1; moving(trip.time); sky.U.t.value = trip.time; if (trip.mode === 'ride') { const n = Math.ceil(dt / (Math.abs(me.v) > 13 ? .01 : .017)); if (game.bench) game.bench.place(me, tiles); else if (!onboard.aboard) for (let i = 0; i < n && trip.mode === 'ride'; i++) riding.step(dt / n); game.courier?.tick(dt); } if (!watch?.still) { traffic.update(dt, me, cam); if (trip.mode === 'ride' && !game.bench && !flight.elevated) onboard.step(dt, steer(), trip.view !== 0); people.update(dt, me, cam); } tiles.signals(traffic.phase); }
    else if (onboard.aboard && (trip.mode === 'menu' || trip.mode === 'map')) advance(-Math.min(1, (now - (tick.was ?? now)) / 1000)); // a paused ride waits
    tick.was = now;
    watch?.at('streets');
    if (trip.mode !== 'wait') { const s = clamp(Math.abs(me.v) / 6) * 160 + Math.max(0, Math.abs(me.v) - 13) * 9; const working = tiles.step(me.x, me.z, raw>.025 ? 1.4 : hi ? 3.4 : 2.6, [Math.sin(me.yaw) * s*Math.sign(me.v), -Math.cos(me.yaw) * s*Math.sign(me.v)]); if (game.bench && trip.mode === 'ride') { game.bench.sample(interval, working); hud.test(game.bench.left, ROUTE.speed); } if (!(trip.time * 60 % 2 | 0)) far.step(me.x, me.z, picture.above); else forest.step(me.x, me.z); }
    watch?.at('logic');
    spill(tiles,me,traffic.cars,climate.dark); parcelAt.update(game.courier?.goal, ground.height, me, trip.time);
    me.carGrade = me.travel === 'car' && !onboard.aboard && me.h < .02
      ? wheelGrade((x, z) => ground.height(x, z, me.gy), me.x, me.z, -me.yaw, 'fiat5', traffic.kinds.fiat5.w)
      : null;
    rider.brake(trip.mode === 'ride' && (me.braking || Math.abs(me.v) < .2)); player.loaded = !!game.courier?.carrying; player.update(me, dt, onboard.aboard || trip.view === 0 && trip.mode !== 'cover' && !camera.outside); if (!(trip.mode === 'ride' && onboard.eye(cam, trip.view, cameraLook))) camera.step(dt); else controls.ahead(dt, Math.abs(onboard.state.you.v) > .3); const seated = onboard.aboard || me.travel === 'car' && trip.mode !== 'cover' && trip.mode !== 'fly'; climate.fall(dt, viewSize.height, me, trip.mode === 'ride', trip.view === 0 && seated, onboard.roofs());
    if (++cull > 8) { cull = 0; listen(); for (const c of world.cyclists?.list ?? []) if (c.ring) { c.ring = false; if (trip.mode === 'ride') sound.ring(c, me); } const x = cam.position.y > 90 ? me.x : cam.position.x, z = cam.position.y > 90 ? me.z : cam.position.z; tiles.update(x, z); skinStep(x, z); port.step(x, z); }
    if (people.birds.rose) { if (live) sound.flutter(people.birds.rose, me); people.birds.rose = null; }
    sound.street(trip.mode === 'ride' || trip.mode === 'fly' && trip.fly > .5, me, traffic.cars, opt.hour, heard, traffic.rail, traffic.quiet, people.P, people.zombies);
    if (trip.mode === 'ride' && !game.bench) hud.ride(dt);
    // Resizing clears the WebGL drawing buffer. Always redraw in the same frame.
    if (opt.adapt && trip.mode === 'ride' && !game.bench && !Q.has('fix')) { if (frameClock?.rate!==30 && pace.step(raw)) viewSize.later(); }
    if(trip.mode!=='map' && trip.mode!=='wait'){
      viewSize.settle();
      watch?.at('draw');
      picture.draw(dt, viewSize.height);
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
  if (BENCH) { $('#cover h1').textContent = 'Speed test'; $('#where').textContent = `One minute ${ROUTE.speed ? 'along ' + ROUTE.street + ' on a fixed route' : 'at the starting point'}. Keep this page in view and leave the controls alone.`; $('#go').textContent = 'Start the test'; } $('#go').disabled = false; window.__game = { behind, settled, fit: viewSize.later, get restart() { return flight.elevated ? flight.exit : me; }, onboard, aranya, below, ascend: trips.ascend, descend: trips.descend, weather, me, post, picture: dt => picture.draw(dt, viewSize.height), sky, sound, tiles, far, forest, port, city, solid, H, ride: journeys.toRoad, guide, pilot, radio, big, choose: modes.choose, get courier() { return game.courier; }, parcelAt, cam, scene, renderer, act, key, setHour: dayClock.set, frame, traffic, people, set mode(m) { trip.mode = m; if (m === 'ride') document.body.classList.add('gone', 'riding'); }, get mode() { return trip.mode; }, set cam3(v) { trip.view = v; camera.eye.set(0, 0, 0); }, snapCam() { camera.snap(); cam.fov = trip.view ? 60 : 66; } }; if (!Q.has('still')) requestAnimationFrame(frame);
  calm(renderer);
  let arrived = 0; settled().then(() => { arrived = performance.now(); if (!native) sky.probe.seen = null; }); // the town far off looks different in the reflections now
  if (BENCH) game.bench = makeBench(window.__game, { get arrived() { return arrived; }, version: __VERSION__, edges: !!post?.smooth && opt.edges, quality: MOBILE ? 'Mobile' : hi ? 'Full' : 'Lighter', ready: performance.now(), rain: weather.on, why: Q.has('why') && (Q.get('why') || 'all') });
  $('#speedtest').addEventListener('click', () => { const u = graphicsURL(new URL(location.pathname, location.href),native); u.searchParams.set('bench', ''); u.searchParams.set('q', opt.q); location.assign(u); });
  window.claude?.hot?.snapshot?.(() => ({ hour: opt.hour, me: { x: me.x, z: me.z, yaw: me.yaw } }));
}
const go = d => boot(d).catch(e => { if(recover) return recover(e); console.error(e); $('#what').textContent = 'Something failed while building the city: ' + e.message; }); const hot = window.claude?.hot; hot?.ready ? hot.ready(go) : go(hot?.data ?? keptRide() ?? {});
