// A small architectural model of the starting neighbourhood. Reuse the files
// that Tiles.settle needs. The main WebGL context is busy uploading the city.
import {hash} from '../shared/hash.js';

export function* neighbourhood(files,x,z,tile){
  const roads=[], houses=[], trees=[], parks=[];
  for(const file of files) for(const [key,data] of Object.entries(file.d??{})){
    const [i,j]=key.split('_').map(Number), ox=i*tile-x, oz=j*tile-z;
    // The survey stores rings and road paths as deltas in decimetres.
    const path=run=>{
      const points=[];
      let u=ox,v=oz;
      for(let k=0;k<run.length;k+=2){
        u+=run[k]*.1; v+=run[k+1]*.1;
        points.push([u,v]);
      }
      return points;
    };
    for(const [,,,width,,run] of data.edges??[]) roads.push({points:path(run),width:width*.1});
    for(const [,rings] of data.green??[]) parks.push(rings.map(path));
    yield;
    for(const [h,,id,,,,rings] of data.units??[]){
      if(houses.length%96===0) yield;
      const points=rings.map(path).filter(r=>r.length>=3);
      if(points.length) houses.push({points,height:h*.1,seed:hash(id,91)});
    }
    for(const [u,v] of data.trees??[]) trees.push([ox+u*.1,oz+v*.1]);
  }
  return {roads,houses,trees,parks};
}

const roofs=['#e2af83','#b77a5c','#d5956f','#e3c2a0','#cd9879','#af7056','#f3d9b6','#b9ac96'];
function* paint(canvas,files,x,z,tile,reduced){
  const ctx=canvas.getContext('2d');
  if(!ctx) return;
  const data=yield* neighbourhood(files,x,z,tile);
  const w=canvas.width,h=canvas.height;
  // A custom starting point may have only one of the four map files.
  // Frame a smaller area in that case, without downloading extra blocks.
  const span=files.size===1 ? .48 : files.size===2 ? .72 : 1;
  const scale=Math.max(w/1150,h/670)/span;
  // A low sun from the left. Buildings are drawn from back to front,
  // preserving the inner courtyards in the chamfered Eixample blocks.
  const a=.39, s=Math.sin(a), c=Math.cos(a), tilt=.68;
  ctx.setTransform(scale,0,0,scale,w*.5,h*.47);
  ctx.lineJoin='round'; ctx.lineCap='round';
  const project=([x,z])=>[x*c-z*s,(z*c+x*s)*tilt];
  const visible=([u,v],pad=60)=>Math.abs(u)<w*.5/scale+pad && Math.abs(v)<h*.54/scale+pad;
  const trace=(ring,y=0)=>{
    if(!ring.length) return;
    ctx.moveTo(ring[0][0],ring[0][1]-y);
    for(let i=1;i<ring.length;i++) ctx.lineTo(ring[i][0],ring[i][1]-y);
    ctx.closePath();
  };
  function face(points,colour,y=0,line=''){
    ctx.beginPath();
    for(const ring of points) trace(ring,y);
    ctx.fillStyle=colour; ctx.fill('evenodd');
    if(line){ctx.lineWidth=.55;ctx.strokeStyle=line;ctx.stroke();}
  }
  for(const park of data.parks){
    face(park.map(r=>r.map(project)),'#345e55');
    yield;
  }
  for(const {points,width} of data.roads){
    ctx.beginPath();
    for(const p of points) ctx.lineTo(...project(p));
    ctx.lineWidth=Math.max(2,width+3); ctx.strokeStyle='#637678'; ctx.stroke();
    ctx.lineWidth=Math.max(1,width); ctx.strokeStyle='#263f4c';ctx.stroke();
    if(width>6){
      ctx.lineWidth=.8;ctx.strokeStyle='#f8c679';ctx.setLineDash([6,5]);ctx.stroke();ctx.setLineDash([]);
    }
    yield;
  }
  const blocks=[];
  for(const {points,height,seed} of data.houses){
    const rings=points.map(r=>r.map(project));
    yield;
    if(!rings[0].some(p=>visible(p,height+30))) continue;
    const depth=rings[0].reduce((v,p)=>v+p[1],0)/rings[0].length;
    blocks.push({rings,rise:height*.74,depth,seed});
    face(rings,'#334b58',0,'#91a7a5');
  }
  blocks.sort((a,b)=>a.depth-b.depth);
  const canopy=[];
  for(const tree of data.trees){
    const p=project(tree);
    if(visible(p)) canopy.push(p);
    yield;
  }
  canopy.sort((a,b)=>a[1]-b[1]);
  for(const b of blocks){
    ctx.save();ctx.translate(b.rise*.78,b.rise*.42);
    face(b.rings,'#08192670');ctx.restore();
    yield;
  }
  function tree([x,z]){
    const r=2.1+hash(x,z)*1.75;
    ctx.fillStyle='#132e36';ctx.beginPath();ctx.arc(x+1,z-1,r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#447263';ctx.beginPath();ctx.arc(x,z-3,r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#a5af72';ctx.beginPath();ctx.arc(x-r*.32,z-3-r*.32,r*.62,0,Math.PI*2);ctx.fill();
  }
  // Spread the roofline across the screen even on fast machines.
  const row=Math.max(1,Math.ceil(blocks.length/55));
  let t=0,built=0;
  for(const {rings,rise,depth,seed} of blocks){
    while(t<canopy.length && canopy[t][1]<depth){tree(canopy[t++]);yield;}
    for(const ring of rings){
      let [u,v]=ring.at(-1);
      for(const [x,y] of ring){
        const l=Math.hypot(x-u,y-v)||1;
        ctx.fillStyle=(v-y)/l>.38?'#a77157':(v-y)/l<-.4?'#364152':'#695359';
        ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);ctx.lineTo(x,y-rise);ctx.lineTo(u,v-rise);ctx.closePath();ctx.fill();
        if(l>5 && rise>4){
          ctx.fillStyle='#152e3d88';
          for(let j=2.5;j<rise-1;j+=2.6){
            ctx.beginPath();ctx.moveTo(u,v-j);ctx.lineTo(x,y-j);ctx.lineTo(x,y-j-.78);ctx.lineTo(u,v-j-.78);ctx.fill();
          }
        }
        u=x;v=y;
      }
    }
    face(rings,roofs[Math.floor(seed*roofs.length)],rise,'#ffe0ae');
    yield !reduced && ++built%row===0;
  }
  while(t<canopy.length){tree(canopy[t++]);yield;}
}

// Painting is optional. It never keeps the start button waiting.
export function aerial(canvas,tiles,x,z,radius,tile){
  const files=new Set(tiles.wanted(x,z,radius).map(([,i,j])=>tiles.file(i,j)));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame=0,stopped=false;
  Promise.all([...files].map(f=>f.p)).then(()=>{
    if(stopped) return;
    const ratio=Math.min(devicePixelRatio,2,1700/Math.max(innerWidth,innerHeight));
    canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio);
    const drawing=paint(canvas,files,x,z,tile,reduced);
    // Hand time back to the game after one row or four milliseconds.
    const advance=()=>{
      const end=performance.now()+4;
      do {
        const {done,value:rowComplete}=drawing.next();
        if(done){
          if(reduced) canvas.style.visibility='visible';
          return;
        }
        if(rowComplete) break;
      } while(performance.now()<end);
      frame=requestAnimationFrame(advance);
    };
    if(reduced) canvas.style.visibility='hidden';
    frame=requestAnimationFrame(advance);
  });
  return ()=>{
    stopped=true;
    cancelAnimationFrame(frame);
    canvas.width=canvas.height=1;
    canvas.remove();
  };
}
