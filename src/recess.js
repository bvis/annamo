// Split a photo quad in normalized horizontal coordinates and metres vertically.
// Each valid detection owns one opening. Clipped or overlapping detections
// keep the photograph so no cuts can extend onto another face of the building.
export function openings(f, boxes, left, right, bottom, top) {
  const [a,b,c,d]=f.uv;
  const wall=[[left,bottom,right,top]], windows=[];
  for(const [x,y,w,h,shop] of boxes){
    const u=(x-a)/(c-a), v=(x+w-a)/(c-a);
    const l=Math.min(u,v),r=Math.max(u,v);
    const t=f.top-(y-b)*(f.top-f.foot)/(d-b);
    let s=f.top-(y+h-b)*(f.top-f.foot)/(d-b);
    const door=shop && bottom===0 && s>0 && s<.85 && t>2.1;
    if(door) s=.025;
    const width=(r-l)*f.L;
    if(width<.28 || width>(shop?6:2.6) || t-s<.48 || t-s>4.5) continue;
    if(l<=left || r>=right || s<=bottom || t>=top || y<=b || y+h>=d) continue;
    if(windows.some(([L,S,R,T])=>l<R && r>L && s<T && t>S)) continue;
    windows.push([l,s,r,t,Math.min(width*.24,door ? .34 : shop ? .24 : .155)]);
  }
  if(windows.length){
    wall.length=0;
    const rows=[...new Set([bottom,top,...windows.flatMap(w=>[w[1],w[3]])])].sort((a,b)=>a-b);
    windows.sort((a,b)=>a[0]-b[0]);
    for(let i=1;i<rows.length;i++){
      const lo=rows[i-1],hi=rows[i];
      let start=left;
      for(const [l,s,r,t] of windows){
        if(t<=lo || s>=hi) continue;
        if(l>start) wall.push([start,lo,l,hi]);
        start=r;
      }
      if(start<right) wall.push([start,lo,right,hi]);
    }
  }
  return {wall,windows};
}

// Hand traced railing bases in the original 2048px atlases. Intersect each
// run with the actual crop, including reversed and partial borrowed photos.
const rails={
  36:[[1693,1747,[1076,1162,1248,1335,1417]],[1415,1575,[93,177,261,346,430,509]]],
  37:[[865,1035,[1136,1234,1332,1427,1524]],[1093,1192,[1101,1192,1299,1403,1509]],
      [1235,1305,[1121,1213,1306,1399,1490]]]
};
export function balconies(f,left,right,bottom,top){
  const [a,b,c,d]=f.uv, runs=[];
  for(const [x,X,rows] of rails[f.sheet]??[]){
    const u=(x-a)/(c-a),v=(X-a)/(c-a);
    const l=Math.max(left,Math.min(u,v)),r=Math.min(right,Math.max(u,v));
    if((r-l)*f.L<1.15) continue;
    for(const row of rows){
      const y=f.top-(row-b)*(f.top-f.foot)/(d-b);
      if(row>b && row<d && y>Math.max(3,bottom+.05) && y+1.25<top) runs.push([l,r,y]);
    }
  }
  return runs;
}

/** The balconies in the part of a picture that a wall shows, each [left, right, underside, handrail]:
    fractions of the picture across, metres upwards. */
export function juts(f,boxes,left,right,bottom,top){
  const [a,b,c,d]=f.uv, out=[];
  for(const [x,y,w,h] of boxes){
    if(y<b || y+h>d || x+w<Math.min(a,c) || x>Math.max(a,c)) continue;
    const u=(x-a)/(c-a), v=(x+w-a)/(c-a), Y=p=>f.top-(p-b)*(f.top-f.foot)/(d-b);
    const l=Math.max(left,Math.min(u,v)), r=Math.min(right,Math.max(u,v)), lo=Y(y+h), hi=Y(y);
    if((r-l)*f.L<.9 || lo<Math.max(2.7,bottom+.03) || hi>top-.05) continue;
    if(out.some(([L,R,s,t])=>l<R && r>L && lo<t && hi>s)) continue; // two pictures on one sheet may share an edge
    out.push([l,r,lo,hi]);
  }
  return out;
}

/** The pictures on a wall from (ax, az), its left end, to (bx, bz), each with the part of it that the wall shows.
    A wall may reach 40 cm past its picture. One that lies wholly past the end shows nothing of it: it gets plain plaster. */
export function onSkin(list, ax, az, bx, bz) {
  const out=[];
  for(const f of list){
    const ex=(f.x1-f.x0)/f.L, ez=(f.z1-f.z0)/f.L;
    const along=(x,z)=>(x-f.x0)*ex+(z-f.z0)*ez, off=(x,z)=>Math.abs((x-f.x0)*ez-(z-f.z0)*ex);
    const a=along(ax,az), b=along(bx,bz);
    if(b<=a || a<=-.4 || b>=f.L+.4 || off(ax,az)>=.7 || off(bx,bz)>=.7) continue;
    const u0=Math.max(0,a/f.L), u1=Math.min(1,b/f.L);
    if((u1-u0)*f.L>.02) out.push([f,u0,u1]);
  }
  return out;
}

// Infer plausible French balconies only on repeated, door-height bays.
// Traced rails take precedence. Coordinates are fractions of the full photo.
export function repeatedBays(windows,left,right,scale){
  const runs=[];
  for(const [l,s,r,t] of windows){
    const w=(r-l)*scale;
    if(s<3.2 || w<.62 || w>1.85 || t-s<1.6 || t-s>2.95) continue;
    if(!windows.some(([a,b,c,d])=>Math.abs(a+c-l-r)*scale<.38 &&
      Math.abs(b-s)>2.55 && Math.abs(b-s)<4.4 && Math.abs(d-b-(t-s))<.45)) continue;
    const pad=Math.min(.38/scale,l-left,right-r);
    const L=l-pad,R=r+pad;
    if((R-L)*scale<1.2 || runs.some(([a,b,y])=>Math.abs(y-s)<1.5 && a<R && b>L)) continue;
    runs.push([L,R,s-.11]);
  }
  return runs;
}
