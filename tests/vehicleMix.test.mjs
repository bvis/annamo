import {test} from 'node:test';
import assert from 'node:assert/strict';
import {model,movingModel,hilliness} from '../src/traffic/vehicleMix.js';
import {advance,radiusOf} from '../src/traffic/rolling.js';

for(const count of [46,90]) test('vehicle variety in '+count+' traffic slots',()=>{
  const models=Array.from({length:count},(_,i)=>movingModel(i)[1]);
  for(const name of ['guardia','ambulance']) assert.equal(models.filter(v=>v===name).length,models.map((_,i)=>i).filter(i=>i%(name==='guardia'?40:60)===(name==='guardia'?6:21)).length);
  for(const name of ['estate','coupe','courier','adventure','roadster','highVan','chiller','shuttle','city','saloon','wagon','mpv'])
    assert.ok(models.includes(name),name);
  assert.ok(models.every(n=>n&&!/parked/i.test(n)));
});
test('parked motorcycles have no riders and touring bikes turn both wheels independently',()=>{
  for(let i=0;i<100;i++) assert.match(model('moto',i/100),/parked/i);
  const bike={m:'adventure',v:3};
  advance(bike,.1,radiusOf('vrx'));
  assert.ok(bike.angle<bike.rearAngle && bike.rearAngle<0);
});
test('4WDs are rare on flat streets and common in the hills',()=>{
  const offroad=(k,h)=>Array.from({length:1000},(_,i)=>model(k,(i+.5)/1000,h)).filter(m=>['q3','tesla','touring'].includes(m)).length;
  for(const k of ['hatch','suv']) { assert.equal(offroad(k,0),30); assert.equal(offroad(k,1),300); }
  assert.equal(hilliness((x)=>.01*x,0,0),0);
  assert.equal(hilliness((x)=>.2*x,0,0),1);
});
