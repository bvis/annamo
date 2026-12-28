import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {fill,F,SIDE} from '../src/street/pavement.js';

const dir=new URL('../public/world/',import.meta.url);
const abs=r=>{ const o=[]; let x=0,z=0; for(let i=0;i<r.length;i+=2){ x+=r[i]; z+=r[i+1]; o.push(x*.1,z*.1); } return o; };
// Metres of driven street whose middle lies on raised pavement, sampled every two metres inside its own square.
function buried(t){
  const mask=new Uint8Array(SIDE*SIDE); for(const p of t.raised??[]) fill(mask,p.map(abs));
  let on=0,all=0;
  for(const e of t.edges??[]){ if(e[8]) continue; const p=abs(e[5]);
    for(let i=0;i+3<p.length;i+=2){ const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],l=Math.hypot(dx,dz);
      for(let s=1;s<l;s+=2){ const x=Math.floor((p[i]+dx*s/l)*F),z=Math.floor((p[i+1]+dz*s/l)*F); if(x<0||z<0||x>=SIDE||z>=SIDE) continue; all+=2; if(mask[z*SIDE+x]) on+=2; } } }
  return [on,all];
}
test('pavement does not swallow the streets',()=>{
  let on=0,all=0;
  for(const f of readdirSync(dir)){ if(!/^-?\d+_-?\d+\.json$/.test(f)) continue;
    for(const t of Object.values(JSON.parse(readFileSync(new URL(f,dir))))){ const [a,b]=buried(t); on+=a; all+=b; } }
  assert.ok(all>5e5,`streets measured: ${all} m`);
  assert.ok(on/all<.015,`${on} of ${all} m of street lie on pavement`); // the old town's level lanes remain
});
test('Gran Via crosses Rambla de Catalunya on asphalt',()=>{
  const [on,all]=buried(JSON.parse(readFileSync(new URL('0_-1.json',dir)))['1_-2']);
  assert.ok(on/all<.01,`${on} of ${all} m`);
});
