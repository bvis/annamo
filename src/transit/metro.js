import { LINES, METRO } from '#city/facts';
import { THREE, box, canvas, merge, rod } from '../shared/util.js';

const steel='#455050', silver='#bac4c3';
function entrance(kind) {
  const post=kind==='post', lift=kind==='lift';
  const w=post?.08:lift?.95:2.27, h=post?.08:lift?.95:1.24;
  const P=[rod([w,-.15,-h],[w,3.98,-h],.067,steel)];
  if(!post) P.push(rod([w,-.15,h],[w,2.88,h],.06,steel));
  if(lift) {
    P.push(box(1.86,2.57,1.86,0,1.28,0,'#415556'),box(2,.16,2,0,2.65,0,steel),
      box(.04,2.25,1.53,.95,1.13,0,'#778686'),box(.03,2.25,.04,.98,1.13,0,steel));
    for(const a of [-1,1]) for(const b of [-1,1])
      P.push(box(.08,2.64,.08,a*.92,1.32,b*.92,silver));
  } else if(!post) {
    P.push(box(4.6,.15,2.5,0,.005,0,'#16191b'),box(.11,.94,2.5,-w,.47,0,steel));
    for(let i=0;i<14;i++) {
      const col=new THREE.Color('#a69e8f').multiplyScalar(.03+.87*(i/14)**3);
      P.push(box(.29,.018,2.4,-2.05+i*.315,.09,0,col));
    }
    for(const s of [-1,1]) {
      P.push(box(4.6,.27,.15,0,.13,s*h,steel),
        rod([-w,1.03,s*h],[w,1.03,s*h],.052,silver),
        rod([-w,.64,s*h],[w,.64,s*h],.03,steel));
      for(let j=0;j<13;j++) P.push(box(.035,.87,.045,-w+2*w*j/12,.59,s*h,steel));
    }
  }
  return {geo:merge(P),w,h};
}

function wayfinding(name,lines,fgc) {
  const c=canvas(512,384),g=c.getContext('2d');
  g.translate(100,115);
  g.save(); if(METRO.turned) g.rotate(Math.PI/4); g.fillStyle=METRO.red; g.fillRect(-68,-68,136,136); g.restore();
  g.fillStyle='white'; g.textAlign='center';g.font='900 89px sans-serif'; g.fillText('M',0,32);
  g.translate(-100,-115);
  g.fillStyle='#1d2121';g.fillRect(0,230,512,110);
  g.fillStyle='white';g.textAlign='left'; g.font='bold 46px sans-serif';
  g.fillText(name,15,279,480);
  let x=15;
  for(const n of lines) {
    g.fillStyle=LINES[n]??'#777';g.fillRect(x,288,76,45);
    g.fillStyle='white';g.font='bold 31px sans-serif';g.fillText(n,x+7,322,62);
    x+=83;
  }
  if(fgc) g.fillText('FGC',x+8,322);
  const texture=new THREE.CanvasTexture(c);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return new THREE.MeshStandardMaterial({map:texture,alphaTest:.4,roughness:.72,
    emissiveMap:texture,emissive:'#ffffff',emissiveIntensity:.42});
}
const kit={}, finish=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.21,roughness:.48});

export function metroEntrances(tile,locations) {
  for(const [a,b,name,lines,mode,x,z,yaw,kind] of locations) {
    if(!kind || Math.floor(a/400)!==tile.i || Math.floor(b/400)!==tile.j) continue;
    const {geo,w,h}=kit[kind]??=entrance(kind);
    const y=tile.height(x,z);
    tile.many([geo,finish,{far:360}],[[x,y,z,yaw,1]]);
    const material=wayfinding(name,lines,mode==='station');
    const faces=[];
    for(const side of [-1,1]) {
      // Split the diamond from the text so both faces read left to right.
      for(const [u,v,width,height] of [[0,0,200,224],[0,224,512,160]]) {
        const g=new THREE.PlaneGeometry(width/200,height/200),uv=g.attributes.uv;
        for(let i=0;i<4;i++) uv.setXY(i,(u+uv.getX(i)*width)/512,
          1-(v+(1-uv.getY(i))*height)/384);
        faces.push(g.rotateY(side*Math.PI/2).translate(w+side*.082,
          4.19-(v+height/2)/200,-h+(width/2-100)/200));
      }
    }
    const sign=new THREE.Mesh(merge(faces).rotateY(yaw).translate(x,y,z),material);
    tile.own(sign);
    tile.group.addEventListener('removed',()=>{material.map.dispose();material.dispose();});
    const p=(u,v)=>[tile.ox+x+u*Math.cos(yaw)+v*Math.sin(yaw),
      tile.oz+z-u*Math.sin(yaw)+v*Math.cos(yaw)];
    for(const s of [-1,1]) {
      tile.solid.push([...p(s*w,-h),...p(s*w,h)]);
      tile.solid.push([...p(-w,s*h),...p(w,s*h)]);
    }
  }
}
