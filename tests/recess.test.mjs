import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openings,balconies,juts,onSkin} from '../src/buildings/recess.js';

const area=([l,b,r,t])=>(r-l)*(t-b);
const f={uv:[0,0,100,100],foot:0,top:10,L:10};

test('recesses preserve the area and do not cut adjacent photo sections',()=>{
  const boxes=[[10,20,10,20,0],[12,24,8,10,0],[42,50,15,25,1],[72,70,10,10,0]];
  const {wall,windows}=openings(f,boxes,0,.7,0,10);
  assert.equal(windows.length,2);
  assert.deepEqual(windows.map(w=>w[4]),[.155,.24]);
  assert.ok(Math.abs([...wall,...windows].reduce((sum,r)=>sum+area(r),0)-7)<1e-8);
  assert.deepEqual(openings(f,boxes,.45,.5,0,10).windows,[]);
});

test('photo atlas openings have positive depth, no overlaps and closed faces',()=>{
  const load=p=>JSON.parse(readFileSync(p));
  const panes=load('src/buildings/panes.json'), {tiles}=load('public/world/skins.json');
  let count=0;
  for(const rows of Object.values(tiles)) for(const r of rows){
    const face={uv:r.slice(7,11),top:r[5]/10,foot:(r[12]??0)/10,L:Math.hypot(r[1]-r[3],r[2]-r[4])/10};
    if(face.top<=face.foot) continue;
    const {wall,windows}=openings(face,panes[r[6]]??[],0,1,face.foot,face.top);
    count+=windows.length;
    const all=[...wall,...windows];
    assert.ok(Math.abs(all.reduce((s,p)=>s+area(p),0)-(face.top-face.foot))<1e-6);
    for(const [l,b,x,t,d] of windows){
      assert.ok(d>0 && d<=(b===.025 ? .34 : .24));
      for(const [L,B,X,T] of wall) assert.ok(x<=L||X<=l||t<=B||T<=b);
    }
  }
  assert.ok(count>0);
});

test('mirrored panes and balcony crops keep their depth and bounds',()=>{
  const reversed={...f,uv:[100,0,0,100]};
  const {windows}=openings(reversed,[[10,20,10,20,0],[45,70,20,26,1]],0,1,0,10);
  assert.deepEqual(windows[1],[.8,6,.9,8,.155]);
  assert.equal(windows[0][4],.34);
  const runs=balconies({...f,sheet:36,uv:[1639,14,1415,512]},.4,.95,0,10);
  assert.ok(runs.length>0);
  for(const [l,r,y] of runs) assert.ok(l>=.4 && r<=.95 && y>3);
});

test('Sepúlveda garage gets the lowest balcony just above the shop band',()=>{
  const front={sheet:36,uv:[1415,14,1639,512],L:8.2,foot:4.6,top:24.7};
  const runs=balconies(front,0,1,4.6,25.6);
  assert.equal(runs.length,6);
  assert.ok(runs.at(-1)[2]<4.8);
});

test('no wall in the city shows less than a sliver of its photograph, or stretches it',()=>{
  const load=p=>JSON.parse(readFileSync('public/world/'+p+'.json')), {tiles}=load('skins');
  // 30 cm of wall just past the end of its picture once became a wall 12 km long.
  const front={x0:0,z0:0,x1:10,z1:0,L:10};
  assert.deepEqual(onSkin([front],-.35,0,-.05,0),[]);
  assert.deepEqual(onSkin([front],10.05,0,10.35,0),[]);
  assert.deepEqual(onSkin([front],-.2,0,5,0),[[front,0,.5]]);
  let seen=0;
  for(const [key,rows] of Object.entries(tiles)){
    const [i,j]=key.split('_').map(Number), tile=load((i>>1)+'_'+(j>>1))[key];
    for(const {2:house,7:chain} of tile?.units??[]){
      const fronts=rows.filter(r=>r[0]===house).map(r=>({x0:r[1]/10,z0:r[2]/10,x1:r[3]/10,z1:r[4]/10,L:Math.hypot(r[3]-r[1],r[4]-r[2])/10}));
      if(!fronts.length) continue;
      let [x,z]=chain;
      for(let k=2;k<chain.length;){
        if(chain[k]===9999){ x=chain[k+1]; z=chain[k+2]; k+=3; continue; }
        const X=x+chain[k],Z=z+chain[k+1], len=Math.hypot(X-x,Z-z)/10;
        for(const [f,u0,u1] of onSkin(fronts,X/10+i*400,Z/10+j*400,x/10+i*400,z/10+j*400)){
          seen++;
          assert.ok(u0>=0 && u1<=1 && u1>u0);
          assert.ok((u1-u0)*f.L>.02 && (u1-u0)*f.L<len+.1,house+' shows '+(u1-u0)*f.L+' m on '+len+' m');
        }
        x=X; z=Z; k+=4;
      }
    }
  }
  assert.ok(seen>1300,'only '+seen);
});

test('balconies of the photographs stay on their pictures, over the shops and apart',()=>{
  const load=p=>JSON.parse(readFileSync(p));
  const found=load('src/buildings/balconies.json'), {tiles}=load('public/world/skins.json');
  let count=0, faces=0;
  for(const rows of Object.values(tiles)) for(const r of rows){
    const face={uv:r.slice(7,11),top:r[5]/10,foot:(r[12]??0)/10,L:Math.hypot(r[1]-r[3],r[2]-r[4])/10};
    if(face.top<=face.foot) continue;
    const out=juts(face,found[r[6]]??[],0,1,face.foot,face.top);
    count+=out.length; if(out.length) faces++;
    for(const [i,[l,r,s,t]] of out.entries()){
      assert.ok(l>=0 && r<=1 && (r-l)*face.L>=.9);
      assert.ok(s>=2.7 && t<face.top && t-s>.7 && t-s<1.5,`${s} ${t}`);
      for(const [L,R,S,T] of out.slice(i+1)) assert.ok(r<=L || l>=R || t<=S || s>=T);
    }
  }
  assert.ok(count>5000,`${count} balconies`);
  assert.ok(faces>700,`${faces} fronts`);
});

test('a balcony is cut to the wall and turns with a mirrored picture',()=>{
  const boxes=[[10,40,40,10]];
  assert.deepEqual(juts(f,boxes,0,1,0,10).map(b=>b.map(v=>+v.toFixed(6))),[[.1,.5,5,6]]);
  assert.deepEqual(juts({...f,uv:[100,0,0,100]},boxes,0,1,0,10).map(b=>b.map(v=>+v.toFixed(6))),[[.5,.9,5,6]]);
  assert.deepEqual(juts(f,boxes,.45,1,0,10),[]);
  assert.deepEqual(juts(f,boxes,0,1,0,5.5),[]);
});
