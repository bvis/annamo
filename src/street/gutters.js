// Index long kerbs once. Project trees onto the road side of their nearest
// kerb, allowing several trees to share a long uninterrupted street edge.
export function gutterIndex(){
  const cells=new Map(), key=(x,z)=>Math.floor(x/8)*1024+Math.floor(z/8);
  return {
    add(x,z,X,Z,nx,nz,len){
      if(len<1.6) return;
      const edge={x,z,dx:(X-x)/len,dz:(Z-z)/len,nx,nz,len};
      let last;
      for(let d=0;d<len+3;d+=3){
        const k=key(x+edge.dx*Math.min(d,len),z+edge.dz*Math.min(d,len));
        if(k===last) continue;
        last=k;
        if(!cells.has(k)) cells.set(k,[]);
        cells.get(k).push(edge);
      }
    },
    nearest(x,z){
      let best,dist=4.8;
      for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
        for(const e of cells.get(key(x+8*i,z+8*j))??[]){
          const a=x-e.x,b=z-e.z,d=a*e.dx+b*e.dz,h=-a*e.nx-b*e.nz;
          if(h>.15 && h<dist && d>.4 && d<e.len-.4){best={...e,d};dist=h;}
        }
      }
      return best;
    }
  };
}
