import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../src/render/retro.js',import.meta.url),'utf8');
const pure=name=>new Function(`${source.match(new RegExp(`export (function ${name}[^\\n]+|const ${name} = [^\\n]+)`))[1].replace(/^const /,'var ')}; const LINES=240; return ${name};`)();

test('the address decides the look before the kept choice does',()=>{
  const pick=pure('pickRetro');
  assert.equal(pick(null,null),false);
  assert.equal(pick(null,true),true);
  assert.equal(pick('',false),true);
  assert.equal(pick('1',false),true);
  assert.equal(pick('0',true),false);
});

test('the picture keeps about 240 dots along its shorter side',()=>{
  const size=pure('blockSize');
  assert.equal(size(1280,720),3);
  assert.equal(size(720,1280),3);
  assert.equal(size(2560,1440),6);
  assert.equal(size(200,100),1);
});

test('the game can still find the line that lights faces flat in three.js',async()=>{
  const {ShaderChunk}=await import('three');
  assert.match(ShaderChunk.normal_fragment_begin,/#ifdef FLAT_SHADED/);
  assert.match(ShaderChunk.normal_fragment_begin,/normalize\( cross\( fdx, fdy \) \)/);
});
