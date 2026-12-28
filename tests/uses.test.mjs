import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {KINDS,civic,placesAt,setPlaces,setUses,shopless,listed,STORES} from '../src/buildings/places.js';
import {setAges,agesAt,agesSeen,yearOf} from '../src/buildings/ages.js';
import {setSeen,styleOf,periodOf} from '../src/buildings/quarters.js';
import {buildPlaces,searchPlaces} from '../src/ui/mapSearch.js';

const read=n=>JSON.parse(fs.readFileSync(new URL('../public/world/'+n+'.json',import.meta.url)));
const uses=read('uses'), places=read('places'), city=read('city');

test('building uses name real houses, once a tile, with a known kind',()=>{
  for(const [key,rows] of Object.entries(uses)) {
    const [i,j]=key.split('_').map(Number), houses=new Set(read(`${i>>1}_${j>>1}`)[key].units.map(u=>u[2]));
    assert.equal(new Set(rows.map(r=>r[0])).size,rows.length,key);
    for(const [b,k] of rows) assert.ok(houses.has(b)&&KINDS[k],`${key}: ${b},${k}`);
  }
});

test('only homes and stores have shops, and every kind has a look in every period',()=>{
  assert.equal(shopless(undefined),false); assert.equal(shopless(STORES),false);
  KINDS.forEach((K,k)=>{ if(k!==STORES) assert.equal(shopless(k),true,K.id); for(const y of [0,1900,1960,2010]) for(const r of [.1,.9]) { const c=civic(k,r,.99,y); assert.match(c.look,/^[daowWgsDGARPU][pbstBZ][icsSrmn]$/,K.id+y); assert.match(c.color,/^#/); assert.ok(c.bay>2); } });
});

test('what a place is called outranks the general use of the house',()=>{
  setPlaces({'0_0':[[[7,0]],[],[],[]]}); setUses({'0_0':[[7,14],[8,14]]}); setAges({'0_0':'V0'});
  const t=placesAt(0,0,[{b:7},{b:8},{b:7}]); assert.equal(t.kind.get(7),0); assert.equal(t.year.get(7),1931); assert.equal(t.kind.get(8),14); assert.equal(t.year.get(8),undefined);
});

test('schools and hospitals are found by name on the map',()=>{
  setPlaces(places); const all=buildPlaces({...city,public:[...listed()]});
  const school=searchPlaces(all,'escola diputació')[0]; assert.match(school.name,/Diputació/); assert.ok(Math.hypot(school.x+446,school.z-37)<40,`${school.x},${school.z}`);
  assert.ok(searchPlaces(all,'hospital sant pau').some(p=>/Sant Pau/.test(p.name)&&p.sub==='Hospital'));
});

test('every tile has as many years as houses, and most of them are known',()=>{
  const ages=read('ages'); setAges(ages); let houses=0, known=0;
  for(const key of Object.keys(ages)) if(key!=='seen') {
    const [i,j]=key.split('_').map(Number), units=read(`${i>>1}_${j>>1}`)[key].units.map(u=>({b:u[2]})), n=new Set(units.map(u=>u.b)).size;
    assert.equal(ages[key].length,n,key); houses+=n; known+=agesAt(i,j,units).size;
  }
  assert.ok(known/houses>.9,`${known} of ${houses}`);
  const seen=read('facades'); assert.ok(agesSeen(seen).size>1100);
  assert.equal(yearOf('0'),0); assert.equal(yearOf(undefined),0);
  setAges({'0_0':'VV'}); assert.equal(agesAt(0,0,[{b:7}]).size,0); // a list for another tile
});

test('houses look their age',()=>{
  setSeen({}); const share=(year,n,hood,test)=>{ let c=0; for(let b=1;b<=800;b++) if(test(styleOf(b,0,0,n,hood,year)[0])) c++; return c/800; };
  const iron=s=>/^[da].[ic]$/.test(s[0]), strips=s=>/^[Wg]/.test(s[0]), G='la Dreta de l’Eixample';
  assert.ok(share(1905,6,G,iron)>.9); assert.ok(share(1968,7,G,iron)<.05); assert.ok(share(1968,7,G,strips)>.45);
  assert.ok(share(2010,7,'Diagonal Mar',strips)>.75); assert.ok(share(2010,7,G,iron)>.1);
  assert.equal(share(1860,6,G,s=>s[4]>0),0); assert.ok(share(1905,6,G,s=>s[4]>0)>.12); // glazed bays came with Modernisme
  for(const y of [0,1100,1900,1930,1950,1970,1990,2020]) for(const n of [1,5,14]) for(const h of [G,'la Barceloneta','el Barri Gòtic','Pedralbes','el Carmel',''])
    assert.match(styleOf(y+n,0,0,n,h,y)[0][0],/^[daowWgsDGARPU][pbstBZ][icsSrmn]$/);
  assert.deepEqual([0,1850,1900,1930,1950,1970,1990,2015].map(periodOf),[-1,0,1,2,3,4,5,6]);
});

test('a house takes after a photographed neighbour of its own time only',()=>{
  const seen=Object.fromEntries([1,2,3,4,5,6].map(b=>[b,['dpi',3,6,'b',1,'#123456',b,0,6]]));
  setSeen(seen,new Map([1,2,3,4,5,6].map(b=>[b,1900])));
  assert.equal(styleOf(99,0,0,6,'la Dreta de l’Eixample',1902)[0][5],'#123456');
  assert.notEqual(styleOf(99,0,0,6,'la Dreta de l’Eixample',1970)[0][5],'#123456');
  assert.equal(styleOf(99,0,0,6,'la Dreta de l’Eixample')[0][5],'#123456'); // unknown year
  setSeen({});
});
