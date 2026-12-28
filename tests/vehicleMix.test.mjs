import {test} from 'node:test';
import assert from 'node:assert/strict';
import {model,movingModel,hilly,parkedModel} from '../src/traffic/vehicleMix.js';
import {advance,radiusOf} from '../src/traffic/rolling.js';

for(const count of [46,90]) test('vehicle variety in '+count+' traffic slots',()=>{
  const models=Array.from({length:count},(_,i)=>movingModel(i)[1]);
  for(const name of ['guardia','ambulance']) assert.equal(models.filter(v=>v===name).length,models.map((_,i)=>i).filter(i=>i%(name==='guardia'?40:60)===(name==='guardia'?6:21)).length);
  for(const name of ['estate','coupe','courier','adventure','roadster','highVan','chiller','shuttle'])
    assert.ok(models.includes(name),name);
  assert.ok(models.every(n=>n&&!/parked/i.test(n)));
});
test('parked motorcycles have no riders and touring bikes turn both wheels independently',()=>{
  for(let i=0;i<100;i++) assert.match(model('moto',i/100),/parked/i);
  const bike={m:'adventure',v:3};
  advance(bike,.1,radiusOf('vrx'));
  assert.ok(bike.angle<bike.rearAngle && bike.rearAngle<0);
});

test('terrain grade favours SUVs on hills, including roads across a slope',()=>{
  const level=()=>450, slope=(x,z)=>z*.08;
  assert.equal(hilly(level,0,0),false);
  assert.equal(hilly(slope,0,0),true);
  assert.equal(hilly(x=>-.08*x,0,0),true);
  const suv=n=>['q3','tesla','touring'].includes(n);
  const count=fn=>Array.from({length:10000},(_,i)=>fn(i)).filter(suv).length;
  assert.equal(count(i=>model('hatch',i/10000)),0);
  const flat=count(i=>movingModel(i,false)[1]), hill=count(i=>movingModel(i,true)[1]);
  assert.ok(flat>0 && flat<150 && hill>flat*5 && hill<1100);
  const bays=height=>count(i=>parkedModel('suv',i/10000,i,23,height));
  assert.ok(bays(level)<700 && bays(slope)>5500 && bays(slope)<7500);
  assert.equal(parkedModel('van',.5,25,27,level),parkedModel('van',.5,25,27,slope));
});
