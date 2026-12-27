import { THREE, box, merge } from './util.js';

// The two west canopies share the hall ID. Exclude its cross-shaped ring.
const covers = new Set([2645554,7097495,3730455,4063958]);
const metal = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.28});
const light = new THREE.MeshBasicMaterial({color:'#fff1c8'});
export function marketCover(t,u) {
  if (!covers.has(u.b) || t.i!==0 || (t.j!==0 && t.j!==1)) return false;
  const r=u.rings[0];
  if (r.length>12 || Math.hypot(r[0]-91,r[1]+t.oz-380)>94) return false;
  let angle=0,longest=0;
  for(let i=0;i<r.length;i+=2) {
    const dx=r[(i+2)%r.length]-r[i],dz=r[(i+3)%r.length]-r[i+1];
    if(Math.hypot(dx,dz)>longest) { longest=Math.hypot(dx,dz); angle=Math.atan2(dz,dx); }
  }
  const c=Math.cos(angle), s=Math.sin(angle), a=[],b=[];
  for(let i=0;i<r.length;i+=2) {
    a.push(r[i]*c+r[i+1]*s);
    b.push(-r[i]*s+r[i+1]*c);
  }
  const length=Math.max(...a)-Math.min(...a), width=Math.min(...b)+Math.min(8,Math.max(...b)-Math.min(...b));
  const w=width-Math.min(...b), mid=Math.min(...a)+length/2, z=width-w/2;
  const X=mid*c-z*s,Z=mid*s+z*c,Y=t.height(X,Z);
  const parts=[box(length,.15,w,0,3.98,0,'#d7d4ca')],lamps=[];
  const span=Math.ceil(length/5),step=(length-.4)/span;
  for(const sign of [-1,1]) {
    const o=sign*(w/2-.24);
    parts.push(box(length,.31,.16,0,3.77,o,'#929591'));
    for(let i=0;i<=span;i++) {
      const along=i*step-step*span/2;
      const x=X+c*along-s*o,y=Z+s*along+c*o;
      const base=t.height(x,y)-Y-.15;
      parts.push(box(.14,3.78-base,.14,along,(3.78+base)/2,o,'#aaaead'));
      t.solid.push([x+t.ox-.07,y+t.oz,x+t.ox+.07,y+t.oz]);
    }
  }
  for(let i=0;i<=span*2;i++) {
    const x=(i-span)*step/2;
    parts.push(box(.12,.2,w,x,3.8,0,'#858983'));
    lamps.push(box(.075,.035,w-.85,x+.13,3.78,0,'#fff'));
  }
  for(const [list,mat] of [[parts,metal],[lamps,light]]) {
    const mesh=new THREE.Mesh(merge(list).rotateY(-angle).translate(X,Y,Z),mat);
    mesh.castShadow=mesh.receiveShadow=mat===metal;
    t.own(mesh);
  }
  return true;
}
