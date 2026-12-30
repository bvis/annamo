import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roofGroups,withRoofs} from '../tools/roof_tiles.mjs';
import {load} from '../tools/city.mjs';

test('survey groups follow street files across both axes',()=>{
  const groups=roofGroups({'-1_-3':{},'-2_-4':{},'0_1':{},'1_0':{}});
  assert.deepEqual([...groups.keys()],['-1_-2.json','0_0.json']);
  assert.throws(()=>withRoofs('public/world/0_0.json',{'4_4':{}}),/No street tile/);
});

test('each surveyed roof travels with its own street and stays out of city facts',async()=>{
  const survey=JSON.parse(readFileSync('cities/barcelona/roofs.json','utf8')), found={};
  assert.ok(!('ROOFS' in (await load('barcelona')).facts));
  for(const [name,group] of roofGroups(survey)) {
    const file='public/world/'+name, tiles=JSON.parse(withRoofs(file,group));
    for(const [key,tile] of Object.entries(tiles)) {
      if(tile.roofs) found[key]=tile.roofs;
      delete tile.roofs;
    }
    assert.deepEqual(tiles,JSON.parse(readFileSync(file,'utf8')));
  }
  assert.deepEqual(found,survey);
});
