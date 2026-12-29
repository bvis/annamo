import test from 'node:test';
import assert from 'node:assert/strict';
import { Weather, wet, SHOWER } from '../src/sky/weather.js';

const run = (w, seconds) => { for (let i = 0; i < seconds * 10; i++) w.step(.1); };

test('Calima fills the air with dust, and now and then it rains mud', () => {
  const w = new Weather();
  w.set('calima'); run(w, SHOWER.first - 2);
  assert.equal(w.dust, 1); assert.equal(w.rain, 0); assert.equal(w.mud, 0);
  run(w, 2 + SHOWER.lasts);
  assert.equal(w.mud, 1); assert.ok(w.rain > 0 && w.rain <= .4);
  run(w, 20);
  assert.equal(w.rain, 0); assert.equal(wet.uMud.value, 1);
});

test('The mud stays when the sky clears, until a real rain washes it off', () => {
  const w = new Weather();
  w.set('calima', true); assert.equal(w.dust, 1); assert.ok(w.mud > .5);
  const left = w.mud;
  w.set('clear'); run(w, 60);
  assert.equal(w.dust, 0); assert.equal(w.mud, left);
  w.set('rain'); run(w, 60);
  assert.equal(w.mud, 0);
});
