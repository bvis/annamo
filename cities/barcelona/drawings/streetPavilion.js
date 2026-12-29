import { THREE, box, merge, tint } from '../../../src/shared/util.js';

// The MTM outline at Comte d'Urgell is a racetrack, about 4.65 by 2.6 m.
// The municipal orthophoto shows a pale rounded roof beside the crossing.
// Height and fittings are estimates. Keep the mapped perimeter for collisions.
const frame = '#394748', trim = '#7b8885';
const finish = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.56, metalness:.16});

function capsule(radius, y, height, paint) {
  const shape = new THREE.Shape();
  shape.absarc(1.05,0,radius,-Math.PI/2,Math.PI/2,false);
  shape.absarc(-1.05,0,radius,Math.PI/2,Math.PI*1.5,false);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth:height, bevelEnabled:false, curveSegments:12
  });
  return tint(g.rotateX(-Math.PI/2).translate(0,y,0),paint);
}

export function streetPavilion(t,u) {
  const x = 47.7-t.ox, z = 250-t.oz;
  if (u.b !== 7293703 || Math.hypot(u.rings[0][0]-x,u.rings[0][1]-z)>4) return false;
  for (const [a,b,c,d] of u.walls) t.solid.push([a+t.ox,b+t.oz,c+t.ox,d+t.oz]);
  const parts = [
    capsule(1.25,-.16,.36,frame), capsule(1.22,.20,2.29,trim),
    capsule(1.24,2.49,.18,frame), capsule(1.34,2.67,.09,'#a7a9a0'),
    capsule(1.30,2.76,.10,'#e7e4d7')
  ];
  for (const side of [-1,1]) {
    const panel=(w,h,x,y,d,c)=>box(w,h,.026,x,y,side*d,c);
    parts.push(panel(2.1,2.2,0,1.34,1.23,frame),
      panel(1.96,1.93,0,1.26,1.25,'#657370'),
      panel(.036,1.94,.13,1.26,1.27,frame),
      panel(.035,.38,.015,1.13,1.29,'#c7c7b9'));
    for (let i=0;i<5;i++) parts.push(panel(1.93,.017,0,2.28+i*.032,1.25,trim));
    for (let i=-7;i<=7;i++) {
      const a=i*Math.PI/16;
      parts.push(box(.025,2.28,.025,side*(1.05+1.22*Math.cos(a)),1.34,1.22*Math.sin(a),frame));
    }
  }
  const geo=merge(parts).rotateY(-Math.PI/4).translate(x,t.height(x,z),z);
  const mesh=new THREE.Mesh(geo,finish);
  mesh.castShadow=mesh.receiveShadow=true;
  t.own(mesh);
  return true;
}
