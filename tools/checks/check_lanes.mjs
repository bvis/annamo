// Run from the repo root, with CITY for another city than Barcelona. Sample actual vehicle paths against the same
// pavement mask as the game, including both directions and tile crossings.
import {readFileSync,readdirSync} from 'node:fs';
import {fill,F,SIDE} from '../../src/street/pavement.js';
import {TILE} from '../../src/shared/land.js';
import {chosen,worldOf} from '../city.mjs';
const root=worldOf(chosen()),files=readdirSync(root).filter(f=>/^-?\d+_-?\d+\.json$/.test(f));
const read=f=>Object.entries(JSON.parse(readFileSync(new URL(f,root))));
const batches=new Map(),lanes=[];
for(const file of files) for(const [key,t] of read(file)){
  const [ox,oz]=key.split('_').map(Number);
  for(const [,,one,,name,p,offsets,,ys] of t.edges??[]){ 
    if(ys) continue; // the Rondas have a surface of their own, not the pavement mask
    if(!name) continue;
    for(const shift of new Set(one?offsets:offsets.concat(offsets.map(o=>-o)))){
      const lane={name,samples:[]};
      lanes.push(lane);
      let x=ox*TILE+p[0]/10,z=oz*TILE+p[1]/10,next=.5;
      for(let i=2;i<p.length;i+=2){
        const dx=p[i]/10,dz=p[i+1]/10,len=Math.hypot(dx,dz);
        for(;next<len;next++){
          const a=x+(dx*next-dz*shift/10)/len,b=z+(dz*next+dx*shift/10)/len;
          const u=Math.floor(a/TILE),v=Math.floor(b/TILE),id=u+'_'+v;
          const q={x:a,z:b,id,index:Math.floor((b-v*TILE)*F)*SIDE+Math.floor((a-u*TILE)*F)};
          lane.samples.push(q);
          if(!batches.has(id)) batches.set(id,[]);
          batches.get(id).push(q);
        }
        next-=len; x+=dx; z+=dz;
      }
    }
  }
}
const mask=new Uint8Array(SIDE*SIDE);
for(const file of files) for(const [key,t] of read(file)){
  if(!batches.has(key)) continue;
  mask.fill(0);
  for(const poly of t.raised??[]) fill(mask,poly.map(r=>{
    let x=0,z=0;
    return r.map((n,i)=>(i%2?z+=n:x+=n)/10);
  }));
  for(const q of batches.get(key)) q.raised=mask[q.index];
}
const rows=[],gaps=[];
for(const {name,samples} of lanes){
  let run=0,longest=0,point;
  for(const [i,sample] of samples.entries()){
    // Look for a bounded interruption within one continuous traffic lane.
    if(!sample.raised && run>=4 && run<=60 && i-run>=6 && i+6<=samples.length){
      const section=samples.slice(i-run-6,i+6);
      if(section.every((p,j)=>p.id===sample.id && (j>=6 && j<6+run || p.raised===0)))
        gaps.push({name,tile:sample.id,points:section.map(p=>[Math.round(p.x*10),Math.round(p.z*10)])});
    }
    run=sample.raised?run+1:0;
    if(run>longest){longest=run;point=samples[i-Math.floor(run/2)];}
  }
  if(longest>=10) rows.push({name,metres:longest,x:Math.round(point.x),z:Math.round(point.z)});
}
rows.sort((a,b)=>b.metres-a.metres);
console.error(lanes.length,'named lane paths,',rows.length,'with >=10 m continuous paving across',new Set(rows.map(r=>r.name)).size,'names');
if(process.argv.includes('--gaps')) console.log(JSON.stringify(gaps));
else console.log(JSON.stringify(rows,null,2));
