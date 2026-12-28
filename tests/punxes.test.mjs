import test from 'node:test';
import assert from 'node:assert/strict';
import {NUMBERS,SLIM,BIG} from '../cities/barcelona/drawings/punxesPlan.js';
import { corners as cornersOf, square } from './support.mjs';

// The drawing of Casa de les Punxes stands on the city's own outline. A rebuilt map must not leave it behind.
const tile=square(0,-5);
const mine=tile.units.filter(u=>NUMBERS.includes(u[2])), corners=[];
for(const u of mine) for(const r of u[6]) corners.push(...cornersOf(r,0,-2000));

test('The map has the three numbers of Casa de les Punxes',()=>{
  for(const b of NUMBERS) assert.ok(mine.some(u=>u[2]===b),`${b} is missing`);
});

test('Its six towers stand on the round walls of the map',()=>{
  for(const [[x,z],r] of [...SLIM.map(t=>[t,2.8]),[BIG,4.25]]) {
    const near=corners.filter(c=>Math.abs(Math.hypot(c[0]-x,c[1]-z)-r)<.25);
    const sides=new Set(near.map(c=>Math.floor((Math.atan2(c[1]-z,c[0]-x)+Math.PI)/(Math.PI/4))%8));
    assert.ok(sides.size>=6,`the tower at ${x}, ${z} touches the map on ${sides.size} of 8 sides`);
  }
});
