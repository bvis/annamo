import test from 'node:test';
import assert from 'node:assert/strict';
import { Glide, downhill, slopeHeading, thermal } from '../src/player/glide.js';
import { land, H } from '../src/shared/land.js';
import { LAUNCHES } from '#city/facts';
import { readFileSync } from 'node:fs';
import { buildPlaces, searchPlaces } from '../src/ui/mapSearch.js';
import { makeFlight } from '../src/player/flight.js';
import { BlockMap } from '../src/buildings/blocks.js';
import { SEA } from '../src/nature/beach.js';
import { drive, integrateMove, switchTravel } from '../src/player/travel.js';

const read = name => JSON.parse(readFileSync(new URL('../public/world/' + name + '.json', import.meta.url)));
land.load(read('heights'));

const pilot = () => ({ x: 0, y: 170, z: 0, yaw: 0 });
function fly(flight, p, seconds, turn = 0, pitch = 0, hz = 60) {
  for (let i = 0; i < seconds * hz; i++) flight.step(p, 1/hz, turn, pitch);
}

test('launch needs sustained downhill terrain, facing out, with the run inside the city', () => {
  const p = pilot(), open = () => true;
  assert.ok(!downhill(p, () => 170, open));
  assert.ok(!downhill(p, (x,z) => z < -20 && z > -65 ? 110 : 170, open));
  assert.ok(!downhill(p, (x,z) => 150 + z*.4, open));
  assert.ok(!downhill(p, (x,z) => 170 + z*.4, (x,z) => z > -75));
  assert.ok(downhill(p, (x,z) => 170 + z*.4, open));
  p.yaw = Math.PI;
  assert.ok(!downhill(p, (x,z) => 170 + z*.4, open));
});

test('unmarked map clicks find downhill headings without allowing flat or off-map takeoffs', () => {
  const slope = (x,z) => 220 + .35*z;
  const open = () => true;
  assert.equal(slopeHeading(123,456,slope,open), 0);
  assert.equal(slopeHeading(123,456,() => 220,open), null);
  assert.equal(slopeHeading(123,456,slope,() => false), null);
  assert.equal(slopeHeading(123,456,(x,z) => 220 - .35*x,open), Math.PI/2);
});

test('the mapped hillside is launchable and all lift entrances appear in map search', () => {
  const tiles = new Set(read('city').tiles.map(pair => pair.join()));
  const open = (x,z) => tiles.has([Math.floor(x/400),Math.floor(z/400)].join());
  const launches = LAUNCHES.map(s => ({ ...s, kind: 'launch' }));
  for (const s of launches) {
    assert.ok(open(s.x,s.z), s.name);
    if (!s.roof) assert.ok(downhill({...s, y:H(s.x,s.z)}, H, open), s.name);
  }
  const catalog = buildPlaces({ launches });
  assert.equal(searchPlaces(catalog, 'launch', Infinity).length, launches.length);
  assert.equal(searchPlaces(catalog, 'lift', Infinity).length, launches.filter(s => s.roof).length);
});

test('hands off settles near 10:1, independent of render rate', () => {
  for (const hz of [20,30,60,120]) {
    const f = new Glide(), p = pilot();
    fly(f,p,10,0,0,hz);
    const { y, z } = p;
    fly(f,p,50,0,0,hz);
    assert.ok(Math.abs((z-p.z)/(y-p.y)-10) < .1);
    assert.ok(Math.abs(p.v-12) < .1);
  }
});

test('diving trades altitude for speed, pulling up can flare, stall and recover', () => {
  const f = new Glide(), p = pilot();
  fly(f,p,10);
  const height = p.y;
  fly(f,p,3,0,-1);
  assert.ok(p.y < height - 8 && p.v > 16);
  fly(f,p,1,0,1);
  assert.ok(p.vy > 0);
  for (let i = 0; !f.stalled && i < 500; i++) f.step(p,1/60,0,1);
  assert.ok(f.stalled);
  fly(f,p,8);
  assert.ok(!f.stalled && p.v > 11);
});

test('bank turns and costs height, unpowered inputs cannot pump energy into the wing', () => {
  const f = new Glide(), p = pilot();
  const energy = () => 9.81*p.y + .5*f.speed**2;
  const before = energy();
  fly(f,p,3,1);
  assert.ok(p.yaw > .8 && p.y < 165);
  for (let i=0; i<10; i++) fly(f,p,1,0,i%2 ? 1 : -1);
  assert.ok(energy() < before);
  assert.ok(thermal(0,250,100,13,0) > 2);
  assert.equal(thermal(0,250,0,13,0), 0);
  assert.equal(thermal(0,250,100,13,1), 0);
  assert.equal(thermal(0,250,100,0,0), 0);
});

function practice(seaDistance) {
  const me = { ...pilot(), y: H(0,0), gy: H(0,0), h: 0, v: 0, travel: 'glider' };
  const blocks = new BlockMap(), retries = [];
  const tiles = { open: () => true, tile: () => true, aloft() {}, height: H };
  const flight = makeFlight({
    scene: { add() {} }, tiles, blocks, solid: { out: () => false }, me,
    sound: { motor() {}, thud() {}, vario() {} }, weather: { rain: 0, gust: 0 },
    say() {}, retry: reason => retries.push(reason), seaDistance,
    onLand: () => switchTravel(me, 'foot')
  });
  const step = (n, go = 0) => {
    for (let i=0; i<n; i++) flight.step(1/60, { go, turn: 0, pitch: 0, brake: 0 }, 0);
  };
  return { me, flight, step, retries, blocks, tiles };
}

test('street launches are rejected, lifts allow walking and a return to the entrance', () => {
  const { me, flight, step } = practice();
  flight.launch();
  assert.ok(!flight.elevated && !flight.start);
  const site = flight.sites.find(s => s.roof);
  Object.assign(me, { x: site.x, z: site.z, travel: 'foot' });
  assert.equal(flight.near(), site);
  flight.ascend(site);
  step(1200, 1);
  assert.ok(Math.hypot(me.x-site.roof.x,me.z-site.roof.z) < site.roof.radius);
  assert.equal(me.y, site.roof.y);
  flight.descend();
  assert.equal(me.x, site.x);
  assert.equal(me.z, site.z);
  assert.equal(me.h, 0);
  assert.ok(!flight.elevated);
});

test('a hillside map pick keeps the chosen point and checks buildings on arrival', () => {
  const { me, flight, blocks } = practice();
  const hill = LAUNCHES.find(s => !s.roof);
  const x = hill.x + 1, z = hill.z - 1;
  me.travel = 'bike';
  assert.equal(flight.slopeAt(x,z), null);
  me.travel = 'glider';
  const site = flight.slopeAt(x,z);
  assert.ok(site.custom && site.x === x && site.z === z);
  assert.ok(flight.clearSlope(site));
  const y = H(x,z);
  blocks.add([[x-1,z-1,x+1,z-1,x+1,z+1,x-1,z+1]], y-1, y+6);
  assert.ok(!flight.clearSlope(site));
});

test('each lift supports a run, jump, retry and unpowered landing', () => {
  const { me, flight, step, retries, tiles } = practice();
  for (const site of flight.sites.filter(s => s.roof)) {
    tiles.height = H;
    switchTravel(me, 'glider');
    flight.ascend(site);
    flight.launch();
    step(20);
    assert.ok(flight.running && !me.flight);
    step(180);
    assert.ok(me.flight && me.h > Math.min(80, site.roof.y - tiles.height(me.x, me.z) - 12), site.name);
    const from = flight.start;
    flight.clear();
    flight.restore(from);
    assert.equal(me.roof, site.roof);
    flight.launch();
    step(480);
    assert.ok(me.flight);
    const floor = me.y - .1;
    tiles.height = () => floor;
    step(15);
    assert.equal(me.y, floor);
    assert.ok(!flight.elevated && !flight.start);
    assert.equal(me.travel, 'foot');
    assert.equal(me.v, 0);
    assert.deepEqual(retries, []);
  }
});

test('a fast, banked descent onto a hillside lets the player walk from touchdown', () => {
  const { me, flight, step, retries, tiles } = practice();
  tiles.height = x => 20 + .8 * x;
  const glider = new Glide();
  Object.assign(glider, { speed: 20, bank: .8, angle: -.6 });
  Object.assign(me, { flight: glider, y: 20.25, v: 20, h: .25 });
  step(1);
  assert.equal(me.flight, glider, 'a wingtip can brush the uphill ground before touchdown');
  step(2);
  assert.ok(!flight.elevated);
  assert.equal(me.travel, 'foot');
  assert.equal(me.y, tiles.height(me.x, me.z));
  assert.equal(me.h, 0);
  assert.equal(me.vy, 0);
  assert.deepEqual(retries, []);
  const { x, z } = me;
  drive(me, 1/60, 1, 0, 0, false);
  integrateMove(me, 1/60);
  assert.ok(Math.hypot(me.x - x, me.z - z) > 0);
});

test('the sea sends the pilot back on contact with the water surface', () => {
  const { me, step, retries, tiles } = practice(() => 20);
  tiles.height = () => -5;
  Object.assign(me, { flight: Object.assign(new Glide(), { angle: -.1 }), y: SEA + .01, v: 10, h: SEA + 5.01 });
  step(1);
  assert.deepEqual(retries, ['Water landing']);
  assert.equal(me.travel, 'glider');
  assert.ok(me.y > me.gy);
});

test('raised ground over the shoreline still allows a landing', () => {
  const { me, step, retries, tiles } = practice(() => 2);
  tiles.height = () => 6;
  Object.assign(me, { flight: Object.assign(new Glide(), { angle: -.1 }), y: 6.01, v: 10, h: .01 });
  step(1);
  assert.deepEqual(retries, []);
  assert.equal(me.travel, 'foot');
  assert.equal(me.y, 6);
});

test('a building under a wingtip interrupts the flight even when the pilot clears it', () => {
  const { me, flight, step, retries, blocks } = practice();
  flight.ascend(flight.sites.find(s => s.roof));
  flight.launch();
  step(240);
  me.yaw = 0;
  const { x, z, y } = me;
  blocks.add([[x+4.5,z-2,x+6,z-2,x+6,z+1,x+4.5,z+1]], y-100, y+5);
  step(1);
  assert.deepEqual(retries, ['Wing clipped an obstacle']);
});
