import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../src/render/retro.js',import.meta.url),'utf8');
const pure=name=>new Function(`${source.match(new RegExp(`export (function ${name}[^\\n]+|const ${name} = [^\\n]+)`))[1].replace(/^const /,'var ')}; return ${name};`)();
// Functions of several lines, up to the closing brace at the margin.
const whole=(...names)=>new Function(names.map(n=>source.match(new RegExp(`(const HUES = [^\\n]+\\n)?export function ${n}\\([\\s\\S]*?\\n}`))[0].replace('export ','')).join('\n')+`; return {${names}};`)();

test('the address decides the look before the kept choice does',()=>{
  const pick=pure('pickRetro');
  assert.equal(pick(null,null),false);
  assert.equal(pick(null,true),true);
  assert.equal(pick('',false),true);
  assert.equal(pick('1',false),true);
  assert.equal(pick('0',true),false);
});

test('the dither is coarse enough to be seen on any screen',()=>{
  const size=pure('grainSize');
  assert.equal(size(1),2);
  assert.equal(size(1.5),2);
  assert.equal(size(2),3);
});

test('there are 256 colors, and every color of the scene is given the nearest',()=>{
  const {palette,nearest}=whole('palette','nearest'), colors=palette();
  assert.equal(colors.length,256);
  assert.equal(new Set(colors.map(String)).size,256);
  assert.ok(colors.flat().every(v=>Number.isInteger(v) && v>=0 && v<=255));
  const table=nearest(colors,4);
  assert.deepEqual([...table.slice(0,4)],[0,0,0,255]);
  assert.deepEqual([...table.slice(-4)],[255,255,255,255]);
});

test('the game can still find the line that lights faces flat in three.js',async()=>{
  const {ShaderChunk}=await import('three');
  assert.match(ShaderChunk.normal_fragment_begin,/#ifdef FLAT_SHADED/);
  assert.match(ShaderChunk.normal_fragment_begin,/normalize\( cross\( fdx, fdy \) \)/);
});
