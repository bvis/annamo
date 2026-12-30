import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FLATS,HOMES,OFFICES,ACROSS,DOWN,homeGLSL} from '../src/buildings/homeRooms.js';

const list=JSON.parse(readFileSync(new URL('../tools/assets/home_rooms.json',import.meta.url)));
/** Width and height of a WebP file, lossy or lossless. */
function sizeOf(name){
  const b=readFileSync(new URL('../public/'+name,import.meta.url)), kind=b.toString('latin1',12,16);
  if(kind==='VP8 ') return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383];
  if(kind==='VP8L'){ const n=b.readUInt32LE(21); return [(n&16383)+1,((n>>14)&16383)+1]; }
  return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];
}
test('every picture of a home or an office has its place on both sheets',()=>{
  assert.equal(list.length+FLATS.length,HOMES+OFFICES);
  assert.equal(HOMES,28);
  assert.equal(OFFICES,8);
  for(const [w,f,y,h] of FLATS) assert.ok(w>1 && w<4 && f>0 && f<1 && y>.4 && y<.7 && h>1 && h<2);
  assert.equal(HOMES+OFFICES,ACROSS*DOWN);
  for(const [n,wide] of [['homeRooms.webp',2*ACROSS],['homeDepth.webp',ACROSS]]){ const [w,h]=sizeOf(n); assert.equal(w/wide,h/DOWN,n+' has square rooms'); }
});
test('every panorama is credited',()=>{
  const credits=readFileSync(new URL('../public/PHOTOS.md',import.meta.url),'utf8');
  for(const r of list) assert.ok(credits.includes('IndoorEnvironmentHDRI'+r.pano),r.pano);
});
test('the shader has whole numbers where it counts rooms',()=>{
  assert.ok(!/NaN|undefined/.test(homeGLSL));
  assert.ok(Number.isInteger(DOWN));
});

test('the 16 extra shop fronts, backgrounds and depths fit their atlas cells',()=>{
  assert.deepEqual(sizeOf('shopRooms.webp'),[2048+256,16*256]);
  for(const name of ['shopBehind','shopDepth']) assert.deepEqual(sizeOf(name+'.webp'),[6*256,8*256]);
});
