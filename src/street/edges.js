import { THREE, canvas, hash } from '../shared/util.js';
import { tex } from '../buildings/textures.js';
import { folds } from '../shared/land.js';

// One multiplicative layer for grime and contact shade. White leaves the
// existing asphalt, light pools and shadows intact. Atlas rows run across
// the kerb, so the first few centimetres stay darkest.
let material;
function edgeMaterial() {
  const page = canvas(512,1024), ctx = page.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0,0,512,1024);
  for (let x=0; x<512; x++) {
    const spread = .91+.08*Math.sin(x*Math.PI/32)+.13*hash(x,19);
    for (let y=0; y<120; y++) {
      const grit = hash(x,y);
      const ink = (.27*Math.exp(-y/10)+(.04+.15*grit)*Math.exp(-y/42))*spread;
      ctx.fillStyle = 'rgba(40,26,10,'+ink+')';
      ctx.fillRect(x,y,1,1);
    }
  }
  ctx.fillStyle = '#66615c';
  ctx.fillRect(4,132,504,120);
  ctx.fillStyle = '#aaa8a2';
  ctx.fillRect(10,137,492,108);
  for (let i=0; i<17; i++) {
    const x = 20+i*28;
    ctx.fillStyle = '#302e2b';
    ctx.fillRect(x,144,16,92);
    ctx.fillStyle = '#cccabe';
    ctx.fillRect(x+16,144,3,92);
  }
  ctx.fillStyle = '#94918c';
  ctx.fillRect(11,187,488,8);
  // The atlas also carries contact shadows and saw-cut utility repairs.
  const shadow=ctx.createRadialGradient(256,384,0,256,384,122);
  for(const [p,c] of [[0,'#686459'],[.22,'#ada99f'],[.58,'#e6e5e1'],[1,'white']])
    shadow.addColorStop(p,c);
  ctx.fillStyle=shadow;
  ctx.fillRect(128,256,256,256);
  for(let i=0;i<17;i++){
    const x=28+i*28;
    ctx.fillStyle='#48453f';
    for(const y of [140,240]) ctx.fillRect(x,y,3,3);
  }
  ctx.fillStyle='#b9b7b2';
  for(let y=530;y<1005;y++){
    const a=20+Math.floor(hash(y,8)*6)+3*Math.sin(y*.08);
    const b=490-Math.floor(hash(y,7)*5);
    ctx.fillStyle='rgba(78,68,58,'+(.105+.047*hash(y,17))+')';
    ctx.fillRect(a,y,b-a,1);
    ctx.fillStyle='rgba(35,26,20,'+(.15+.36*hash(y,28))+')';
    ctx.fillRect(a,y,5,1);
    ctx.fillRect(b-5,y,5,1);
  }
  for(const y of [530,1002]) {
    ctx.fillStyle='#a39f98';
    ctx.fillRect(22,y,466,3);
  }
  for(let i=0;i<1800;i++){
    ctx.fillStyle=i%3 ? '#ffffff44' : '#3c31232a';
    ctx.fillRect(24+hash(i,8)*460,531+hash(i,13)*470,1+hash(i,22)*4,1);
  }
  return new THREE.MeshBasicMaterial({map:tex(page),transparent:true,
    blending:THREE.MultiplyBlending, premultipliedAlpha:true, depthWrite:false, toneMapped:false,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
}

export function streetEdges(tile,height) {
  const positions=[], uv=[], indices=[];
  function strip(x,z,dx,dz,nx,nz,from,to,width,offset,y,grate=false) {
    const start=positions.length/3;
    for (const distance of [from,to]) {
      for (const side of [0,1]) {
        const a=x+dx*distance+nx*(offset+side*width);
        const b=z+dz*distance+nz*(offset+side*width);
        positions.push(a,height(a,b)+y,b);
        uv.push(grate ? (distance === from ? .002 : .998) : distance/2.5,
           .75+((grate ? .495 : .995)-side*.49)*.25);
      }
    }
    if(dz*nx-dx*nz>0) indices.push(start,start+2,start+1,start+2,start+3,start+1);
    else indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  // Pack additional surface details into the existing tile mesh.
  function patch(x,z,dx,dz,halfWidth,halfLength,repair) {
    const start=positions.length/3, base=tile.paved(x,z);
    if(repair && base) return;
    const quad=[];
    for(const u of [-1,1]) for(const v of [-1,1]){
      const a=x+dx*halfLength*u+dz*halfWidth*v;
      const b=z+dz*halfLength*u-dx*halfWidth*v;
      if(a<0||b<0||a>=400||b>=400||tile.paved(a,b)!==base) return;
      quad.push(a,height(a,b)+(base ? .144 : .003),b);
    }
    positions.push(...quad);
    if(repair) uv.push(.005,.005,.995,.005,.005,.495,.995,.495);
    else uv.push(.25,.5,.75,.5,.25,.75,.75,.75);
    indices.push(start,start+2,start+1,start+2,start+3,start+1);
  }
  return {
    kerb(x,z,X,Z,nx,nz,length,cuts) {
      const dx=(X-x)/length,dz=(Z-z)/length;
      for(let i=1;i<cuts.length;i++)
        strip(x,z,dx,dz,nx,nz,cuts[i-1]*length,cuts[i]*length,.54,.028,.003);
      for(let d=3+hash(x,z,12)*9; d<length-1; d+=24+hash(x,z,16)*12)
        strip(x,z,dx,dz,nx,nz,d,d+.71,.33,.06,.006,true);
    },
    finish() {
      for(const [x,z] of tile.W.trees) patch(x,z,1,0,.92,.92,false);
      for(const [x,z,,wall] of tile.W.lamps) if(!wall || wall===3) patch(x,z,1,0,.54,.54,false);
      for(const [x,z,a] of tile.W.things.bench) patch(x,z,Math.cos(a),Math.sin(a),.58,1.08,false);
      for(const [x,z] of tile.W.things.basket) patch(x,z,1,0,.46,.46,false);
      for(const [x,z] of tile.W.things.table) patch(x,z,1,0,1.14,1.14,false);
      for(const [,,,,,points] of tile.W.edges) {
        for(let i=2;i<points.length;i+=2) {
          const x=points[i-2], z=points[i-1], a=points[i]-x, b=points[i+1]-z;
          const len=Math.hypot(a,b), seed=hash(x,z,tile.seed);
          if(len<18 || seed>.38) continue;
          const dx=a/len, dz=b/len, along=len*(.25+seed), side=hash(x,z,1)*3-1.5;
          const X=x+dx*along+dz*side, Z=z+dz*along-dx*side;
          if(folds(X-dx*3,Z-dz*3,X+dx*3,Z+dz*3).length>2) continue;
          patch(X,Z,dx,dz,.38+hash(z,x,4)*.52,1.1+hash(x,z,7)*1.8,true);
        }
      }
      // Ground-floor street walls only. Split strips on terrain triangles.
      for (const unit of tile.W.units) for(const [x,z,X,Z,lo,kind] of unit.walls) {
        if (kind || lo>.1) continue;
        const l=Math.hypot(X-x,Z-z);
        if (l<1) continue;
        const dx=(X-x)/l,dz=(Z-z)/l,cuts=folds(x,z,X,Z);
        for(let i=1;i<cuts.length;i++)
          strip(x,z,dx,dz,dz,-dx,cuts[i-1]*l,cuts[i]*l,.78,0,.143);
      }
      if (!indices.length) return;
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geometry.setIndex(indices);
      material ??= edgeMaterial();
      const mesh=tile.own(new THREE.Mesh(geometry,material));
      tile.ups.push((x,z)=>{
        const dx=Math.max(0,-x,x-400), dz=Math.max(0,-z,z-400);
        mesh.visible=dx*dx+dz*dz<110*110;
      });
    }
  };
}
