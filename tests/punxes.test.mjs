import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {NUMBERS,SLIM,BIG} from '../cities/barcelona/drawings/punxesPlan.js';

// The drawing of Casa de les Punxes stands on the city's own outline. A rebuilt map must not leave it behind.
const tile=JSON.parse(fs.readFileSync(new URL('../public/world/0_-3.json',import.meta.url)))['0_-5'];
const mine=tile.units.filter(u=>NUMBERS.includes(u[2])), corners=[];
for(const u of mine) for(const r of u[6]) for(let i=0,x=0,z=-20000;i<r.length;i+=2) corners.push([(x+=r[i])/10,(z+=r[i+1])/10]);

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
