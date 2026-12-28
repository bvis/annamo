import test from 'node:test';
import assert from 'node:assert/strict';
import { makeControls } from '../src/player/controls.js';
import { idleRide } from '../src/player/gamepad.js';

const page = () => { const heard = {}; return { heard, classList: { toggle() {}, remove() {} }, setPointerCapture() {}, addEventListener(type, f) { (heard[type] ??= []).push(f); } }; };
function setup(trip = { mode: 'ride', fly: 0 }) {
  const view = page(), win = page(), done = [], parts = {};
  globalThis.addEventListener = win.addEventListener;
  const act = new Proxy({}, { get: (_, name) => () => done.push(name) });
  const controls = makeControls({ $: q => parts[q] ??= page(), view, trip, me: { travel: 'bike' }, act, aranya: {}, busy: () => false, changeTravel: id => done.push('by ' + id) });
  const send = (to, type, e) => to.heard[type].forEach(f => f({ type, target: {}, preventDefault() {}, ...e }));
  return { ...controls, trip, done, press: code => send(win, 'keydown', { code }), lift: code => send(win, 'keyup', { code }), point: (type, e) => send(view, type, { pointerId: 1, pointerType: 'touch', button: 0, clientX: 0, clientY: 0, ...e }) };
}

test('Held keys steer until they are let go, and letters do their work once', () => {
  const c = setup();
  c.press('KeyW'); c.press('ArrowRight'); c.press('KeyB'); c.press('Digit1');
  assert.deepEqual([c.steer(idleRide).go, c.steer(idleRide).turn], [1, 1]);
  c.lift('KeyW');
  assert.equal(c.steer(idleRide).go, 0);
  assert.equal(c.done[0], 'bell');
  assert.match(c.done[1], /^by /);
});

test('In the menu only its own keys work, and any key ends the opening flight', () => {
  const menu = setup({ mode: 'menu' }), fly = setup({ mode: 'fly', fly: 0 });
  menu.press('KeyM'); menu.press('Escape');
  assert.deepEqual(menu.done, ['menu']);
  fly.press('KeyM');
  assert.deepEqual([fly.trip.fly, fly.done.length], [99, 0]);
});

test('One thumb rides, a flick of the second one hops', () => {
  const c = setup();
  c.point('pointerdown', { clientX: 100, clientY: 300 });
  c.point('pointermove', { clientX: 140, clientY: 255 });
  assert.deepEqual(c.steer(idleRide), { go: 1, brake: 0, turn: .5, boost: false });
  c.point('pointerdown', { pointerId: 2, clientY: 300 });
  c.point('pointermove', { pointerId: 2, clientY: 250 });
  c.point('pointermove', { pointerId: 2, clientY: 200 });
  assert.deepEqual(c.done, ['hop']);
  c.point('pointercancel', {});
  assert.equal(c.steer(idleRide).go, 0);
});
