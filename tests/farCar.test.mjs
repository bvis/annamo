import test from 'node:test';
import assert from 'node:assert/strict';
import {farCar} from '../src/traffic/farCar.js';
import {merge} from '../src/shared/propGeometry.js';
import {rollingGeometry} from '../src/traffic/rolling.js';

test('A car far off is light, keeps its size, and its wheels turn',()=>{
  for(const [name,spec] of [['q3',{l:4.4,w:1.85,h:1.6,belt:.95,tail:.2}],['fiat5',{l:3.2,w:1.4,h:1.35,hood:.6,tail:.15}],['van',{l:4.6,w:1.85,h:1.9,hood:.8,belt:1.05,tail:.1,van:1}]]){
    const {paint,fix,glass}=farCar(spec), g=merge([paint,fix,glass]), n=g.attributes.position.count;
    assert.ok(n/3<220,`${name} ${n/3}`);
    g.computeBoundingBox(); const {min,max}=g.boundingBox;
    assert.ok(Math.abs(min.y)<.03 && Math.abs(max.y-spec.h)<.06,`${name} ${min.y} ${max.y}`);
    assert.ok(Math.abs(max.z-min.z-spec.l)<.25 && Math.abs(max.x-min.x-spec.w)<.06,name);
    g.setIndex(Array.from({length:n},(_,i)=>i));
    const a=rollingGeometry(g,name,3,spec.l).attributes.axle, p=g.attributes.position, wheels={};
    for(let i=0;i<n;i++) if(a.getX(i)){ assert.ok(p.getY(i)<.65); const k=Math.sign(p.getX(i))+','+Math.sign(a.getY(i)); wheels[k]=(wheels[k]??0)+1; }
    assert.deepEqual(Object.values(wheels),[90,90,90,90],name);
  }
});
