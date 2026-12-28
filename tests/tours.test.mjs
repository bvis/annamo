import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Guide,ARRIVE,heading,nearestStop} from '../src/player/tours.js';
const tours=JSON.parse(readFileSync(new URL('../public/world/tours.json',import.meta.url)));
const city=JSON.parse(readFileSync(new URL('../public/world/city.json',import.meta.url)));
const open=new Set(city.tiles.map(t=>t.join()));

test('every tour runs along open tiles from stop to stop',()=>{
  assert.ok(tours.length>=3);
  for(const t of tours){
    assert.equal(t.legs.length,t.stops.length-1,t.name);
    t.legs.forEach((l,i)=>{
      const [,ax,az]=t.stops[i],[,bx,bz]=t.stops[i+1];
      assert.ok(Math.hypot(l[0]-ax,l[1]-az)<3 && Math.hypot(l.at(-2)-bx,l.at(-1)-bz)<3,`${t.name}: leg ${i+1} joins its stops`);
      for(let k=0;k<l.length;k+=2) assert.ok(open.has(Math.floor(l[k]/400)+','+Math.floor(l[k+1]/400)),`${t.name}: ${l[k]},${l[k+1]} is in the city`);
    });
    for(const s of t.stops) assert.ok(s[3].length>8 && s[3].length<70,s[0]);
  }
});
test('riding every leg reaches the stops in order, then ends the tour',()=>{
  for(const t of tours){
    const g=new Guide(tours),seen=[]; g.start(t.id);
    const go=(x,z)=>{const s=g.step(x,z); if(s) seen.push(s);};
    go(t.stops[0][1],t.stops[0][2]);
    for(const l of t.legs) for(let k=2;k<l.length;k+=2) for(let q=1;q<=20;q++) go(l[k-2]+(l[k]-l[k-2])*q/20,l[k-1]+(l[k+1]-l[k-1])*q/20);
    assert.deepEqual(seen.map(s=>s.name),t.stops.map(s=>s[0]),t.name);
    assert.ok(seen.at(-1).done && !g.on && g.stop===null && g.leg===null);
  }
});
test('a tour is picked up where it was left, and bad saves are ignored',()=>{
  const g=new Guide(tours); g.start('montjuic',2);
  const h=new Guide(tours,JSON.parse(JSON.stringify(g.state)));
  assert.equal(h.stop.name,g.stop.name); assert.equal(h.stop.step,'3/6'); assert.equal(h.leg,g.leg);
  for(const bad of [null,{id:'nowhere',at:0},{id:'montjuic',at:99},{id:'montjuic'}]) assert.equal(new Guide(tours,bad).on,false);
  assert.equal(h.step(h.stop.x+ARRIVE+1,h.stop.z),null);
  h.end(); assert.equal(h.state,null);
});
test('the first heading follows the route; a loop is joined at its nearest stop',()=>{
  assert.ok(Math.abs(heading([0,0,0,-50]))<1e-9); assert.ok(Math.abs(heading([0,0,50,0])-Math.PI/2)<1e-9); assert.equal(heading(undefined),null);
  const m=tours.find(t=>t.id==='modernisme'); assert.equal(nearestStop(m,m.stops.at(-1)[1],m.stops.at(-1)[2]),0); assert.equal(nearestStop(m,1122,-2396),3);
});
