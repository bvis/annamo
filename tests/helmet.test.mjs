import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {edge,shell} from '../src/shared/measures.js';
test('the helmet covers the skull and the ears, sits close and leaves the face free',()=>{
  const people=JSON.parse(readFileSync(new URL('../public/models/people.json',import.meta.url))).people,rider=people.at(-1),head=rider.joints[5];
  const raw=new Int16Array(Uint8Array.from(Buffer.from(rider.lods[0].p,'base64')).buffer); let top=0,n=0;
  for(let i=0;i<raw.length;i+=3){
    const [x,y,z]=[0,1,2].map(k=>raw[i+k]/12000-head[k]); if(y<.16||y>.4||Math.hypot(x,z)>.2) continue;
    top=Math.max(top,y); n++; const a=Math.atan2(x,-(z+.012)); let r=0; for(let k=0;k<=1;k+=.02){const s=shell(a,k,.935); if(s[1]>=y) r=Math.max(r,Math.hypot(s[0],s[2]+.012));}
    assert.ok(Math.hypot(x,z+.012)<r+.004,`${x} ${y} ${z}`);
  }
  const crown=shell(0,0)[1]; assert.ok(n>100 && crown-top>.008 && crown-top<.04,String(crown-top));
  assert.ok(edge(0)>.14); assert.ok(edge(Math.PI/2)<.03); assert.ok(edge(Math.PI)<.03);
});
