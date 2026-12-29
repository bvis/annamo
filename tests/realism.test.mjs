import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {repeatedBays,openings} from '../src/buildings/recess.js';
import {seasonAt,leafTint} from '../src/sky/season.js';
import {gutterIndex} from '../src/street/gutters.js';

test('gutter projection follows the nearest paved side, including long diagonals',()=>{
  const index=gutterIndex(),a=Math.SQRT1_2;
  index.add(0,0,320,320,a,-a,320*Math.SQRT2);
  assert.equal(index.nearest(203,201),undefined);
  assert.equal(index.nearest(190,201),undefined);
  const e=index.nearest(201,203);
  assert.ok(Math.abs(e.x+e.d*e.dx-202)<.001);
  assert.ok(Math.abs(e.z+e.d*e.dz-202)<.001);
  index.add(0,1,320,321,a,-a,320*Math.SQRT2);
  assert.equal(index.nearest(201,203).z,1);
});

test('plane trees change tint while evergreen crowns keep their colour',()=>{
  assert.equal(seasonAt(11),'winter');
  assert.equal(seasonAt(5),'summer');
  assert.equal(seasonAt(5,'autumn'),'autumn');
  assert.equal(seasonAt(2,'invalid'),'spring');
  assert.equal(leafTint('q','autumn',.8),null);
  assert.equal(leafTint('p','summer',.5),null);
  assert.ok(leafTint('p','autumn',.5)[0]>1);
});

test('balcony estimates require aligned pairs and respect clipped ends',()=>{
  const row=[[.1,4,.21,6],[.1,7,.21,9],[.55,3,.62,4]];
  assert.deepEqual(repeatedBays(row.slice(1),0,1,10),[]);
  const bays=repeatedBays(row,.09,.22,10);
  assert.equal(bays.length,2);
  for(const [l,r] of bays) assert.ok(l>=.09-1e-8 && r<=.22+1e-8);
});

test('offline detections yield plausible balcony pairs beyond manually traced sheets',()=>{
  const json=path=>JSON.parse(readFileSync(path));
  const panes=json('src/buildings/panes.json'), sheets=new Set();
  for(const rows of Object.values(json('public/world/skins.json').tiles)) for(const r of rows){
    if(r[6]===36||r[6]===37) continue;
    const f={uv:r.slice(7,11),top:r[5]/10,foot:(r[12]??0)/10,L:Math.hypot(r[1]-r[3],r[2]-r[4])/10};
    if(f.top<=f.foot) continue;
    const {windows}=openings(f,panes[r[6]]??[],0,1,f.foot,f.top);
    if(repeatedBays(windows,0,1,f.L).length) sheets.add(r[6]);
  }
  assert.ok(sheets.size>=3,'coverage on '+sheets.size+' sheets');
});
