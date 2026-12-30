import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SHEET,placeSigns} from '../src/street/signPlaces.js';

const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
const FACES=read('src/street/signFaces.json'), NAMES=read('tools/passes/signs/faces.json');
const WORLD=fs.readdirSync(new URL('../public/world',import.meta.url)).filter(f=>/^-?\d+_-?\d+\.json$/.test(f));

test('every face has its place in the sheet and none lie on another',()=>{
  assert.equal(FACES.length,NAMES.length);
  FACES.forEach(([w,h,x,y,pw,ph],i)=>{
    assert.ok(x>=0 && y>=0 && x+pw<=SHEET && y+ph<=SHEET,NAMES[i][0]);
    assert.deepEqual([w,h],NAMES[i].slice(1));
    FACES.slice(0,i).forEach(([,,a,b,c,d],j)=>assert.ok(x>=a+c || a>=x+pw || y>=b+d || b>=y+ph,NAMES[i][0]+' on '+NAMES[j][0]));
  });
});

test('signs in the city are well formed, and no resident\'s number plate is among them',()=>{
  const plate=/\b\d{4}[ -]?[A-Z]{3}\b|\b[A-Z]{1,2}[ -]\d{4}\b/;
  for(const [name] of NAMES) assert.doesNotMatch(name,plate);
  let posts=0,signs=0;
  for(const f of WORLD) for(const [k,t] of Object.entries(read('public/world/'+f))) {
    for(const s of t.plates??[]) { assert.match(s,/^(N#.+#.*#(l|r|lr)?|W#.+)$/,k); assert.doesNotMatch(s,plate,k); }
    for(const [x,z,kind,top,...s] of t.signs??[]) {
      posts++; signs+=s.length/3;
      assert.ok(x>=-40 && x<=4040 && z>=-40 && z<=4040 && kind>=1 && kind<=6 && top>200 && top<700,`${k}: ${[x,z,kind,top]}`);
      assert.ok(s.length && s.length%3===0,k);
      for(let i=0;i<s.length;i+=3) assert.ok(s[i]>=190 && s[i]<700 && Math.abs(s[i+1])<=315 && (s[i+2]<0 ? t.plates[-1-s[i+2]] : FACES[s[i+2]]),`${k}: ${s.slice(i,i+3)}`);
    }
  }
  assert.ok(posts>55000 && signs>100000,`${posts} posts, ${signs} signs`);
});

test('a sign hangs before its post and looks the way it was told',()=>{
  const {usual,poles}=placeSigns([[100,200,1,275,245,157,0]],()=>5,FACES);
  const [x,y,z,yaw]=usual[0];
  assert.ok(x>10.03 && x<10.06 && Math.abs(z-20)<.01 && Math.abs(y-7.45)<.001 && yaw===1.57);
  assert.equal(poles.length,1);
  assert.ok(poles[0][4][1]>2.7);
});

test('signs on lamps bring no post; a number plate leans out from a traffic light the way its arrow points',()=>{
  const cells=[Object.assign([[.92,.3,0,0,1,1]],{way:1})];
  assert.equal(placeSigns([[0,0,2,275,245,0,0]],()=>0,FACES).poles.length,0);
  assert.ok(placeSigns([[0,0,3,380,365,0,-1]],()=>0,FACES,cells).named[0][0]>.4);
});

test('each blade of a signpost for walkers can be read from both sides',()=>{
  const cells=[[[.95,.15,0,0,1,.5],[.95,.15,0,.5,1,1]]],{named}=placeSigns([[0,0,5,295,275,0,-1]],()=>0,FACES,cells);
  assert.equal(named.length,2);
  assert.ok(Math.abs(named[0][0]-named[1][0])<.01 && named[0][2]>0 && named[1][2]<0);
});
