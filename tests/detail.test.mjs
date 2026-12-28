import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clearance, pickDetail } from '../src/shared/detail.js';

test('desktop defaults to full detail and respects explicit overrides', () => {
  assert.equal(pickDetail(null, null), 'high'); assert.equal(pickDetail(null, 'low'), 'low'); assert.equal(pickDetail(null, 'high'), 'high');
});
test('the address wins over what was chosen before', () => {
  assert.equal(pickDetail('high', 'low'), 'high'); assert.equal(pickDetail('low', 'high'), 'low');
});
test('every page of the menu can be reached, and every setting has a name', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), menu = html.slice(html.indexOf('<div id="menu"'), html.indexOf('<details class="credits">'));
  const all = re => [...menu.matchAll(re)].map(m => m[1]);
  assert.deepEqual(all(/data-to="(\w+)"/g), all(/data-page="(\w+)"/g));
  const named = new Set(all(/<label for="(\w+)"/g)); for (const id of all(/<(?:select|input) id="(\w+)"/g)) assert.ok(named.has(id), id);
});

import {budget,pictureSize} from '../src/shared/detail.js';
import {MobileClock} from '../src/render/pace.js';

test('phone defaults and explicit quality survive device and address changes',()=>{
  assert.equal(pickDetail(null,null,true),'mobile');
  assert.equal(pickDetail(null,'high',true),'high');
  assert.equal(pickDetail('low','mobile',true),'low');
  assert.equal(pickDetail('mobile','high',false),'mobile');
  assert.equal(pickDetail('unknown',null,true),'mobile');
});

test('budget is rotation stable and conserves resources on weaker phones',()=>{
  const tier=budget(390,844,6,undefined);
  assert.deepEqual(tier,budget(844,390,6,undefined));
  assert.equal(tier.cars,30);
  for(const light of [budget(360,780,8,8),budget(390,844,4,8),budget(390,844,8,4)]){
    assert.equal(light.cars,16);
    assert.ok(light.people<tier.people && light.shadow<tier.shadow);
  }
  const {ratio,scale}=pictureSize(1024,1366,3,.5,tier);
  assert.ok(1024*1366*ratio**2<=1300001);
  assert.equal(scale,tier.share*.75);
  assert.deepEqual(pictureSize(390,844,3,1,tier),{ratio:1.5,scale:.7});
  assert.deepEqual(pictureSize(1920,1080,2,.8,null),{ratio:1.5*.8,scale:1});
});

test('mobile deadlines keep 60 frames per second on fast displays',()=>{
  for(const hz of [60,90,120]){
    const clock=new MobileClock();
    let frames=0;
    for(let i=0;i<hz*10;i++) if(clock.due(i*1000/hz)) frames++;
    assert.equal(frames,600);
  }
});
test('sustained slow frames trigger 30 Hz pacing with periodic recovery',()=>{
  const clock=new MobileClock();
  for(let i=0;i<=126;i++) clock.due(i*1000/30);
  assert.equal(clock.rate,30);
  assert.equal(clock.due(4216),false);
  for(let i=254;i<=1200;i++) clock.due(i*1000/60);
  assert.equal(clock.rate,60);
});
test('surfaces clear their own shadow by more than a dot of the map on every phone',()=>{
  for(const {shadow} of [budget(320,568,4,2),budget(393,852,6,8)]){
    const dot=90/shadow, off=clearance(45,shadow);
    assert.ok(off>dot && off<1.5*dot, `${off} m for a dot of ${dot} m`);
  }
});
