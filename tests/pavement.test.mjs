import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {land,Drape,TILE} from '../src/shared/land.js';
import {fill,preparePavement,SIDE,F} from '../src/street/pavement.js';

const load=name=>JSON.parse(readFileSync('public/world/'+name+'.json'));
land.load(load('heights'));

test('worker geometry matches the synchronous street mesh, normals and mask',()=>{
  const raw=load('-1_-1')['-1_-1'].raised;
  assert.ok(raw.length);
  const expected=new Drape(-TILE,-TILE);
  const mask=new Uint8Array(SIDE*SIDE);
  for(const polygon of raw){
    const rings=polygon.map(r=>{
      const result=[];
      let x=0,z=0;
      for(let i=0;i<r.length;i+=2){
        x+=r[i]; z+=r[i+1];
        result.push(x*.1,z*.1);
      }
      return result;
    });
    fill(mask,rings);
    expected.poly(rings,.14);
  }
  const geo=expected.geo();
  const result=preparePavement(-TILE,-TILE,raw);
  assert.deepEqual(result.mask,mask);
  assert.deepEqual(result.positions,geo.attributes.position.array);
  assert.deepEqual(result.normals,geo.attributes.normal.array);
  assert.deepEqual(result.indices,geo.index.array);
});

test('street islands keep courtyard holes and empty tiles stay empty',()=>{
  const outer=[0,0,100,0,0,100,-100,0],hole=[20,20,0,60,60,0,0,-60];
  const {mask}=preparePavement(0,0,[[outer,hole]]);
  assert.equal(mask[F*SIDE+F],1);
  assert.equal(mask[5*F*SIDE+5*F],0);
  assert.equal(preparePavement(0,0,[]).mask.some(Boolean),false);
});

test('Montalegre keeps a continuous asphalt lane and raised paths beside CCCB',()=>{
  const tile=load('0_-1')['1_-1'];
  const [,,,,,path,[lane]]=tile.edges.find(e=>e[4]==='Carrer de Montalegre');
  const {mask}=preparePavement(TILE,-TILE,tile.raised);
  const paved=(x,z)=>Boolean(mask[Math.floor(z*F)*SIDE+Math.floor(x*F)]);
  let x=path[0]/10,z=path[1]/10,both=0;
  for(let i=2;i<path.length;i+=2){
    const dx=path[i]/10,dz=path[i+1]/10,len=Math.hypot(dx,dz);
    for(let d=.5;d<len;d++){
      const sample=w=>paved(x+(d*dx-w*dz)/len,z+(d*dz+w*dx)/len);
      for(const w of [-1,0,1]) assert.equal(sample(lane/10+w),false,'lane at segment '+i);
      if(sample(lane/10-2.6)&&sample(lane/10+2.6)) both++;
    }
    x+=dx; z+=dz;
  }
  assert.ok(both>180,'preserved sidewalks along '+both+' metres');
});
