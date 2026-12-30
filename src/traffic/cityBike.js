import { noSnow } from '../shared/snowCover.js';
import { RETRO } from '../render/retro.js';
import { THREE, rod, box, tint, merge, canvas } from '../shared/util.js';
import { fetchInflated } from '../shared/packed.js';
import { bikeMat } from './bike.js';

const V = (...a) => new THREE.Vector3(...a);
const silver = '#c2cbce', black = '#202327';
const sides = [-1,1];
// Where the hands, the cranks and the pedals are on the model; tools/assets/models/mountain_bike.py prints them.
const grip = s => RETRO ? V(s*.3,1.08,.16) : V(s*.3,1.012,.112); // the plain bicycle of the 1990s look has its bar higher
const pivot = V(0,0,-.466);
const hub = V(0,.309,.118);
const PEDAL = { x: .155, r: .174 };
const WHEEL = .335;

// Paint, bare metal and rubber catch the light differently.
let finish;
const finishes = () => finish ??= [[.3,.35],[.34,.8],[.82,0]].map(([roughness,metalness]) =>
  noSnow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness })));

// tools/assets/models/mountain_bike.py writes five parts (frame, wheel, what steers, cranks, pedal),
// each as three triangle lists (paint, metal, rubber) with 12 bytes per vertex.
export function decodeBike(buffer) {
  const view = new DataView(buffer);
  let offset = 0;
  return Array.from({length:5}, () => {
    const g = new THREE.BufferGeometry(), rgb = new THREE.Color();
    const position = [], normal = [], color = [];
    for (let kind=0; kind<3; kind++) {
      const n = view.getUint32(offset,true);
      offset += 4;
      if(n) g.addGroup(position.length/3,n,kind);
      for(let i=0;i<n;i++,offset+=12){
        for(let j=0;j<3;j++){
          position.push(view.getInt16(offset+2*j,true)/10000);
          normal.push(view.getInt8(offset+6+j)/127);
        }
        color.push(...rgb.setHex(view.getUint32(offset+8)&0xffffff).toArray());
      }
    }
    for (const [k,v] of Object.entries({position,normal,color})) g.setAttribute(k,new THREE.Float32BufferAttribute(v,3));
    return g;
  });
}

// What the model lacks: a bell, the housing of the speedometer, the chain and a rack for parcels.
function extras() {
  const bell = merge([
    tint(new THREE.SphereGeometry(.028,20,10,0,Math.PI*2,0,Math.PI/2).translate(-.17,1.025,.113),'#b88d4c'),
    rod([-.17,1.0,.113],[-.17,1.025,.113],.012,black)
  ]);
  const housing = box(.066,.022,.09,0,1.048,.112,black);
  return merge([bell,housing]);
}
const chain = () => merge([
  rod([.05,hub.y+.105,hub.z],[.05,.385,.526],.006,black),
  rod([.05,hub.y-.105,hub.z],[.05,.27,.526],.006,black)
]);
const rack = () => merge([
  ...sides.flatMap(s => [
    rod([s*.07,.34,.53],[s*.09,.72,.5],.006,silver),
    rod([s*.07,.34,.53],[s*.09,.72,.72],.006,silver),
    rod([s*.09,.72,.4],[s*.09,.72,.78],.008,silver),
    rod([s*.09,.72,.4],[s*.02,.68,.29],.006,silver)
  ]),
  ...[.46,.6,.74].map(z => rod([-.09,.72,z],[.09,.72,z],.006,silver))
]);

export function mountBike(root, man, fallback) {
  const bike = new THREE.Group(), fork = new THREE.Group(), crank = new THREE.Group();
  root.add(bike);
  fork.position.copy(pivot);
  crank.position.copy(hub);
  bike.add(fork,crank);
  const add = (group,g,material=bikeMat) => {
    const mesh = new THREE.Mesh(g,material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const bars = add(fork,extras()); bars.visible = false;
  const lcd = canvas(144,184), ctx = lcd.getContext('2d');
  const texture = new THREE.CanvasTexture(lcd);
  texture.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.052,.068),new THREE.MeshBasicMaterial({map:texture}));
  screen.rotation.x = -Math.PI/2;
  screen.position.set(0,1.061,.112);
  fork.add(screen);
  let speed = -1;
  const pedals = [];
  let wheels = [];
  // In the 1990s look the plain shared bicycle stays; it only needs pedals under the feet.
  if(RETRO) for(const s of sides){
    const m = add(crank,box(.11,.035,.09,0,0,0,black));
    m.position.set(s*(PEDAL.x+.03),s*PEDAL.r,0);
    pedals.push(m);
  }
  else fetchInflated('./models/city-bike.mesh').then(data => {
    const [frame,wheel,steering,arms,pedal] = decodeBike(data);
    add(bike,frame,finishes());
    add(bike,merge([rack(),chain()]));
    add(fork,steering,finishes());
    wheels = [add(bike,wheel,finishes()),add(fork,wheel,finishes())];
    wheels[0].position.set(0,WHEEL,.526);
    wheels[1].position.set(0,WHEEL,-.539-pivot.z);
    add(crank,arms,finishes());
    for(const s of sides){
      const m = add(crank,pedal,finishes());
      m.position.set(s*PEDAL.x,s*PEDAL.r,0);
      pedals.push(m);
    }
    fallback.visible = false; bars.visible = true;
  }).catch(err => console.warn('Using shared bicycle',err));
  return (me,rotation,first) => {
    bike.position.set(me.x,me.y,me.z);
    const kmh = Math.round(Math.abs(me.v)*3.6);
    screen.visible = first && bars.visible;
    if(screen.visible && kmh !== speed){
      speed = kmh;
      ctx.fillStyle = '#bac8b5';
      ctx.fillRect(0,0,lcd.width,lcd.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#132221';
      ctx.font = 'bold 98px monospace';
      ctx.fillText(String(kmh),72,109);
      ctx.font = 'bold 31px sans-serif';
      ctx.fillText('km/h',72,155);
      texture.needsUpdate = true;
    }
    bike.rotation.copy(rotation);
    if (man.holder.parent !== bike) bike.add(man.holder);
    fork.rotation.y = -me.steer;
    for(const wheel of wheels) wheel.rotation.x = -me.roll/WHEEL;
    crank.rotation.x = -me.stride*2*Math.PI;
    for (const m of pedals) m.rotation.x = -crank.rotation.x;
    const feet = sides.map(s => V(s*PEDAL.x,s*PEDAL.r,0).applyQuaternion(crank.quaternion).add(hub).add(V(0,.017,.065)));
    if(Math.abs(me.v)<.4) feet[0].set(-.29,.01,.09);
    man.pose({hip:V(0,1.02,.27),lean:.42,bar:fork.quaternion,feet,bare:first,
      hands:sides.map(s=>grip(s).applyQuaternion(fork.quaternion).add(pivot))});
    return bike;
  };
}
