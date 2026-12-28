import { drawLights, drawTracks } from './roadFields.js';
import { land } from '../shared/land.js';
import { preparePavement } from './pavement.js';

self.onmessage=({data})=>{
  if(data.terrain){
    Object.assign(land,data.terrain);
    return;
  }
  const result=preparePavement(data.ox,data.oz,data.raised);
  if(typeof OffscreenCanvas!=='undefined' && typeof Path2D!=='undefined') {
    const canvas=size=>new OffscreenCanvas(size,size);
    const edges=data.edges.map(([a,b,one,w,n,points,lanes])=>{
      let x=0,z=0;
      const path=points.map((v,i)=>(i%2 ? z+=v : x+=v)*.1);
      return [a,b,one,w,n,path,lanes.map(v=>v*.1)];
    });
    const lamps=data.lamps.map(([x,z,a,k])=>[x*.1,z*.1,a,k]);
    result.tracks=drawTracks(canvas,data.high ? 1024 : 512,edges);
    result.lights=drawLights(canvas,lamps.concat(data.border));
  }
  self.postMessage(result,Object.values(result).map(x=>x.buffer));
};
