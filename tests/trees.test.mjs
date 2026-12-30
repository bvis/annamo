import test from 'node:test';
import assert from 'node:assert/strict';
import { wood, soilBed, rootBed, palmCrown, fanCrown } from '../src/nature/trees.js';

test('tree meshes are indexed, complete and finite at both viewing distances',()=>{
  for(const g of [soilBed(),rootBed(),...[true,false].flatMap(far=>
    [wood(false,far),wood(true,far),...['pine','kurrajong','bottle','olive','ombu'].map(k=>wood(k,far)),palmCrown(far),fanCrown(far)])]){
    for(const key of ['position','normal','uv','color']){
      const a=g.getAttribute(key);
      assert.equal(a.count,g.attributes.position.count);
      assert.ok(a.array.every(Number.isFinite));
    }
    assert.ok(g.index.count>0 && g.index.count%3===0);
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
  }
});

test('both trunks flare continuously into the ground and stay inside their pits',()=>{
  for(const palm of [true,false]){
    const p=wood(palm).attributes.position;
    // Measure section width around its own centre. Palms lean away
    // from the origin, which changes radius measured from the pavement.
    const bottom=[],middle=[];
    for(let i=0;i<p.count;i++){
      const y=p.getY(i);
      if(y<0) {
        bottom.push(p.getX(i));
        assert.ok(Math.hypot(p.getX(i),p.getZ(i))<.56);
      }
      if(y>.7 && y<1.5) middle.push(p.getX(i));
    }
    const width=a=>Math.max(...a)-Math.min(...a);
    assert.ok(middle.length && width(bottom)>width(middle)*1.35);
  }
  const soil=soilBed();
  assert.ok(soil.attributes.normal.getY(0)>.9);
});

test('distant foliage is lighter and still reaches the palm stem',()=>{
  for(const crown of [palmCrown,fanCrown]){
    const near=crown(),far=crown(true);
    assert.ok(far.index.count*5<near.index.count);
    assert.ok(far.index.count/3<300);
    for(const g of [near,far]){
      const p=g.attributes.position;
      let distance=Infinity;
      for(let i=0;i<p.count;i++)
        distance=Math.min(distance,Math.hypot(p.getX(i)-.11,p.getY(i)-7.6,p.getZ(i)-.79));
      assert.ok(distance<.45);
    }
  }
});
