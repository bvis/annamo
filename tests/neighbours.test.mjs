import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cast, atlasUV, hospitalRoute} from '../src/traffic/neighbours.js';

const read = name => JSON.parse(readFileSync('public/models/neighbours/'+name+'.json'));
const names = read('index');

test('civilian selection fits the ten atlas slots with four children last', () => {
  const reachable = new Set();
  for(let i=0;i<100;i++){
    const choice = cast(names, () => i/100);
    assert.equal(new Set(choice).size,10);
    assert.ok(choice[5].startsWith('Medical_'));
    choice.forEach((name,j)=>{
      assert.equal(name.includes('_Child_'),j>=6);
      assert.doesNotMatch(name,/Military|Police|Security/);
      reachable.add(name);
    });
  }
  assert.deepEqual(reachable,new Set(names));
});

test('each additional walker has 22 joints and three levels of detail', () => {
  for(const name of names){
    const p=read(name);
    assert.equal(p.name,name);
    assert.equal(p.joints.length,22);
    assert.equal(p.lods.length,3);
    assert.ok(p.h>1 && p.h<2.2);
    for(const l of p.lods){
      assert.equal(Buffer.from(l.i,'base64').length,6*l.t);
      assert.ok(Buffer.from(l.b,'base64').every(b=>b<22));
    }
  }
});

test('the rider sheet and the last walker meet the atlas edges', () => {
  assert.deepEqual([...atlasUV(new Uint16Array([65535,65535]))],[65535,58253]);
  assert.deepEqual([...atlasUV(new Uint16Array([65535,65535]),9)],[65535,65535]);
});

test('hospital uniforms require the entire walking loop near one hospital', () => {
  const hospitals = [['A',0,0],['B',300,0]];
  assert.ok(hospitalRoute([[0,25],[80,40],[-50,0]],hospitals));
  assert.ok(!hospitalRoute([[0,0],[300,0]],hospitals));
  assert.ok(!hospitalRoute([[0,0],[100,100]],hospitals));
  assert.ok(!hospitalRoute([[0,0]],[]));
});
