import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {advance,wheelGrade,rollingGeometry,radiusOf} from '../src/traffic/rolling.js';

test('rolling follows distance, wraps continuously and stops at rest',()=>{
  const a={v:3},b={v:3};
  for(let i=0;i<60;i++) advance(a,1/60,.32);
  advance(b,1,.32);
  assert.ok(Math.abs(a.angle-b.angle)<1e-10);
  assert.ok(a.angle<0 && a.angle>-2*Math.PI);
  a.v=0;
  const stopped=a.angle;
  assert.equal(advance(a,1,.32),stopped);
  assert.ok(radiusOf('bus')>radiusOf('estate'));
});

test('both axles turn at each imported car LOD without detaching triangles',()=>{
  for(const name of ['quatre','alto','deux','fiat5','sedan','q3','tesla','kombi','van','highVan','coupe','estate','city','saloon','wagon','mpv']){
    const model=JSON.parse(readFileSync('public/models/'+name+'.json'));
    for(const [lod,[part]] of model.lods.entries()){
      const source=new THREE.BufferGeometry();
      const decode=(x,T)=>new T(Uint8Array.from(Buffer.from(x,'base64')).buffer);
      const points=Float32Array.from(decode(part.p,Int16Array),x=>x/model.fine);
      source.setAttribute('position',new THREE.BufferAttribute(points,3));
      source.setIndex(new THREE.BufferAttribute(decode(part.i,Uint16Array),1));
      const g=rollingGeometry(source,name,lod,model.l), a=g.attributes.axle;
      assert.equal(source.attributes.axle,undefined);
      const wheels=new Set();
      for(let i=0;i<a.count;i++) if(a.getX(i)){
        assert.ok(points[i*3+1]<(name==='highVan'?.84:.8));
        wheels.add(Math.sign(points[i*3])+','+Math.sign(a.getY(i)));
      }
      assert.equal(wheels.size,4,name+' LOD '+lod);
      const ix=g.index.array;
      for(let j=0;j<ix.length;j++) assert.equal(a.getY(ix[j]),a.getY(ix[j-j%3]));
    }
  }
});

test('a steered front wheel turns about its own middle',()=>{
  const model=JSON.parse(readFileSync('public/models/fiat5.json')),part=model.lods[0][0];
  const decode=(x,T)=>new T(Uint8Array.from(Buffer.from(x,'base64')).buffer);
  const points=Float32Array.from(decode(part.p,Int16Array),x=>x/model.fine),source=new THREE.BufferGeometry();
  source.setAttribute('position',new THREE.BufferAttribute(points,3));
  source.setIndex(new THREE.BufferAttribute(decode(part.i,Uint16Array),1));
  const a=rollingGeometry(source,'fiat5',0,model.l).attributes.axle;
  assert.equal(a.itemSize,3);
  for(const side of [-1,1]){
    let least=Infinity,most=-Infinity,pivot;
    for(let i=0;i<a.count;i++) if(a.getX(i) && a.getY(i)<0 && Math.sign(points[i*3])===side){
      const x=Math.abs(points[i*3]);least=Math.min(least,x);most=Math.max(most,x);pivot=a.getZ(i);
    }
    assert.equal(Math.sign(pivot),side);
    assert.ok(Math.abs(pivot)>.45 && Math.abs(pivot)<most,`${least} ${pivot} ${most}`);
  }
  for(let i=0;i<a.count;i++) if(!(a.getX(i) && a.getY(i)<0)) assert.equal(a.getZ(i),0);
});

test('scooter tires stay round and in contact for a full turn at every detail level',async()=>{
  const {scooterWheel,radius,frontZ,rearZ}=await import('../src/player/scooterWheel.js');
  const {mergeGeometries}=await import('three/addons/utils/BufferGeometryUtils.js');
  for(const level of [0,1,2]){
    const front=scooterWheel(level), rear=front.clone();
    const pair=mergeGeometries([front.translate(0,radius,frontZ),rear.translate(0,radius,rearZ)]);
    const count=front.attributes.position.count;
    const {position,axle}=rollingGeometry(pair,'moto',level,1.756,[count,count]).attributes;
    for(const start of [0,count]){
      for(let j=0;j<72;j++){
        const angle=j*Math.PI/36;
        let bottom=Infinity;
        for(let i=start;i<start+count;i++){
          const y=position.getY(i)-axle.getX(i),z=position.getZ(i)-axle.getY(i);
          bottom=Math.min(bottom,radius+y*Math.cos(angle)-z*Math.sin(angle));
        }
        assert.ok(bottom>=-1e-6 && bottom<[.0006,.002,.008][level]);
      }
    }
  }
});

test('VRX uses separate tire radii, full wheels and a stationary frame',()=>{
  const bike={m:'vrx',v:2};
  advance(bike,.25,radiusOf(bike.m));
  assert.ok(Math.abs(bike.angle*.2914+.5)<1e-6);
  assert.ok(Math.abs(bike.rearAngle*.31525+.5)<1e-6);
  const model=JSON.parse(readFileSync('public/models/vrx.json'));
  for(const [lod,parts] of model.lods.entries()){
    const points=parts.flatMap(p=>Array.from(new Int16Array(Uint8Array.from(Buffer.from(p.p,'base64')).buffer),x=>x/model.fine));
    const source=new THREE.BufferGeometry();
    source.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    const counts=parts.map(p=>p.n);
    const {position,axle}=rollingGeometry(source,'vrx',lod,model.l,counts).attributes;
    for(const start of [0,counts[0]]){
      for(let j=0;j<72;j++){
        const a=j*Math.PI/36;
        let y=Infinity;
        for(let i=start;i<start+counts[start?1:0];i++){
          const h=axle.getX(i),z=axle.getY(i);
          y=Math.min(y,h+(position.getY(i)-h)*Math.cos(a)-(position.getZ(i)-z)*Math.sin(a));
        }
        assert.ok(y>=-.001 && y<[.012,.02,.03][lod]);
      }
    }
    for(let i=counts[0]+counts[1];i<position.count;i++) assert.equal(axle.getX(i),0);
  }
});

test('the Fiat keeps its mirrors within its own width',async()=>{
  const {MIRROR}=await import('../src/shared/measures.js');
  assert.ok(MIRROR.at[0]+MIRROR.r<.75);
});

test('new imported traffic has tires reaching the road at every detail level',()=>{
  for(const name of ['van','highVan','coupe','estate','roadster','city','saloon','wagon','mpv']){
    const model=JSON.parse(readFileSync('public/models/'+name+'.json'));
    for(const [lod,parts] of model.lods.entries()){
      const bottoms=new Map();
      for(const part of name==='roadster'?parts.slice(0,2):parts){
        const p=new Int16Array(Uint8Array.from(Buffer.from(part.p,'base64')).buffer);
        for(let i=0;i<p.length;i+=3){
          const wheel=(name==='roadster'?'':Math.sign(p[i])+',')+Math.sign(p[i+2]);
          if(p[i+1]/model.fine<.03) bottoms.set(wheel,true);
        }
      }
      assert.equal(bottoms.size,name==='roadster'?2:4,name+' LOD '+lod);
    }
  }
});

test('the traffic cars and player Fiat follow the road at all four wheel contacts', () => {
  const height = (x, z) => 12 + .23 * x - .15 * z;
  const x = 20, z = -10;
  for (const [model, width, axles] of [['tesla', 1.8, [-1.443, 1.321]], ['fiat5', 1.46, [-1.054, .918]]]) {
    for (const yaw of [0, Math.PI / 3, Math.PI]) {
      const { y, pitch, roll } = wheelGrade(height, x, z, yaw, model, width);
      const rotation = new THREE.Euler(pitch, yaw, roll, 'YXZ');
      for (const side of [-.4 * width, .4 * width]) for (const axle of axles) {
        const p = new THREE.Vector3(side, 0, axle).applyEuler(rotation);
        assert.ok(Math.abs(y + p.y - height(x + p.x, z + p.z)) < 1e-10);
      }
    }
  }
  assert.deepEqual(wheelGrade(() => 4, x, z, 0, 'fiat5', 1.6), { y: 4, pitch: 0, roll: 0 });
});
