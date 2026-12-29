import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Weather,wet} from '../src/sky/weather.js';
import {raised,grip} from '../src/people/umbrella.js';

test('Rain draws in within seconds, and streets dry much more slowly',()=>{
  const w=new Weather();
  assert.equal(w.step(1/60),false);
  w.set(true);
  let light=0;
  for(let i=0;i<60*10;i++) light+=w.step(1/60);
  assert.equal(w.rain,1); assert.equal(w.ground,1);
  assert.ok(light>=299 && light<=302);
  assert.equal(wet.uWet.value,1);
  w.set(false);
  for(let i=0;i<60*6;i++) w.step(1/60);
  assert.equal(w.rain,0);
  assert.ok(w.ground>.8);
  for(let i=0;i<60*40;i++) w.step(1/60);
  assert.equal(wet.uWet.value,0);
});

test('Everybody can hold an umbrella without stretching an arm',()=>{
  const {people,frames,table}=JSON.parse(readFileSync('public/models/people.json'));
  const walk=new Float32Array(Uint8Array.from(Buffer.from(table,'base64')).buffer), crowd=people.slice(0,-1);
  const rows=raised(walk,crowd,frames);
  assert.equal(rows.length,crowd.length*frames*22*12);
  assert.ok(rows.every(Number.isFinite));
  const joint=(w,f,j)=>{ const a=((w*frames+f)*22+j)*12, J=people[w].joints[j]; return new Vector3(...[0,4,8].map(r=>rows[a+r]*J[0]+rows[a+r+1]*J[1]+rows[a+r+2]*J[2]+rows[a+r+3])); };
  crowd.forEach((p,w)=>{ for(let f=0;f<frames;f+=5){
    const [s,e,h]=[15,16,17].map(j=>joint(w,f,j)), J=p.joints.map(v=>new Vector3(...v));
    assert.ok(Math.abs(s.distanceTo(e)-J[15].distanceTo(J[16]))<.004);
    assert.ok(Math.abs(e.distanceTo(h)-J[16].distanceTo(J[17]))<.004);
    assert.ok(h.distanceTo(grip(p.joints))<.12,`${w} ${f} ${h.distanceTo(grip(p.joints))}`);
  } });
  // The rest of the body walks on as before.
  assert.deepEqual([...rows.slice(0,14*12)],[...walk.slice(0,14*12)]);
});
