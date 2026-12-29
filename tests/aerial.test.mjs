import test from 'node:test';
import assert from 'node:assert/strict';
import {neighbourhood,aerial} from '../src/buildings/aerial.js';

const lot=[4000,0,100,0,0,100,-100,0];
const yard=[4020,20,60,0,0,60,-60,0];
const data={
  edges:[[0,1,1,80,0,[4000,0,100,-20]]],
  units:[[180,5,11,0,0,0,[lot,yard]]],
  green:[[1,[yard]]],
  trees:[[4040,30,1]]
};
const file={d:{'-1_1':data},p:Promise.resolve()};

test('aerial view respects tile offsets, decimetres and courtyard holes without changing shared tiles',()=>{
  const before=structuredClone(file.d);
  const draw=neighbourhood([file,{}],2,401,400);
  let step=draw.next();
  while(!step.done) step=draw.next();
  const {roads,houses,trees,parks}=step.value;
  assert.deepEqual(roads,[{width:8,points:[[-2,-1],[8,-3]]}]);
  assert.deepEqual(trees,[[2,2]]);
  assert.equal(houses[0].height,18);
  assert.deepEqual(houses[0].points,[
    [[-2,-1],[8,-1],[8,9],[-2,9]],
    [[0,1],[6,1],[6,7],[0,7]]
  ]);
  assert.deepEqual(parks,[ [houses[0].points[1]] ]);
  assert.deepEqual(file.d,before);
});

function preview(t,reduced=false){
  const frames=new Map();
  let n=0,fills=0;
  const ctx=new Proxy({fill(){fills++;}},{get:(target,key)=>target[key]??(()=>{})});
  const canvas={style:{},getContext:()=>ctx,remove(){this.removed=true;}};
  const globals={
    devicePixelRatio:3,innerWidth:1920,innerHeight:900,matchMedia:()=>({matches:reduced}),
    requestAnimationFrame:cb=>{frames.set(++n,cb);return n;},
    cancelAnimationFrame:id=>frames.delete(id)
  };
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
    globalThis[key]=value;
  }
  const tiles={
    wanted(x,z,r){assert.deepEqual([x,z,r],[2,401,200]);return [[0,-1,1],[3,-2,1]];},
    file(){return file;}
  };
  const release=aerial(canvas,tiles,2,401,200,400);
  return {canvas,frames,release,get fills(){return fills;},tick(){
    const [id,cb]=frames.entries().next().value;
    frames.delete(id);
    cb();
  }};
}

test('the preview can be released before its files arrive',async t=>{
  const p=preview(t);
  p.release();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(p.frames.size,0);
  assert.equal(p.fills,0);
  assert.equal(p.canvas.removed,true);
});

test('drawing yields between roof rows and releases the canvas on handoff',async t=>{
  const p=preview(t);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(p.canvas.width,1700);
  p.tick();
  assert.equal(p.frames.size,1);
  p.release();
  assert.equal(p.frames.size,0);
  assert.equal(p.canvas.width,1);
});

test('reduced motion presents the complete neighbourhood in one reveal',async t=>{
  const p=preview(t,true);
  await new Promise(resolve=>setImmediate(resolve));
  for(let i=0;p.frames.size && i<100;i++){
    assert.equal(p.canvas.style.visibility,'hidden');
    p.tick();
  }
  assert.ok(p.fills>0);
  assert.equal(p.canvas.style.visibility,'visible');
  assert.equal(p.frames.size,0);
  p.release();
});
