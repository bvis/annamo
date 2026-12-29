import { RETRO } from '../render/retro.js';
import { THREE, rod, box, tint, merge, canvas } from '../shared/util.js';
import { fetchInflated } from '../shared/packed.js';
import { bikeMat } from './bike.js';

const V = (...a) => new THREE.Vector3(...a);
const green = '#21796e', silver = '#c2cbce', black = '#202327', leather = '#653b26';
const sides = [-1,1];
const grip = s => V(s*.294,1.14,.135);
const pivot = V(0,0,-.466);
const hub = V(0,.261,-.033);

// tools/models/city_bike.py writes four triangle lists with 12 bytes per vertex.
export function decodeBike(buffer) {
  const view = new DataView(buffer);
  let offset = 0;
  return Array.from({length:4}, () => {
    const n = view.getUint32(offset,true);
    offset += 4;
    const g = new THREE.BufferGeometry(), rgb = new THREE.Color();
    const p = new Float32Array(n*3), normal = new Float32Array(n*3), colors = new Float32Array(n*3);
    for(let i=0;i<n;i++,offset+=12){
      for(let j=0;j<3;j++){
        p[i*3+j] = view.getInt16(offset+2*j,true)/10000;
        normal[i*3+j] = view.getInt8(offset+6+j)/127;
      }
      rgb.setHex(view.getUint32(offset+8)&0xffffff).toArray(colors,i*3);
    }
    for (const [k,v] of Object.entries({position:p,normal,color:colors})) g.setAttribute(k,new THREE.BufferAttribute(v,3));
    return g;
  });
}

function cockpit() {
  const parts = [
    rod([0,.66,0],[0,1.08,.113],.016,silver),
    rod([0,1.08,.113],[0,1.125,.025],.018,black),
    rod([-.07,1.125,.025],[.07,1.125,.025],.016,silver),
    rod([-.021,1.125,.025],[.021,1.125,.025],.022,black),
    box(.066,.022,.09,0,1.148,.015,black),

    tint(new THREE.SphereGeometry(.032,20,10,0,Math.PI*2,0,Math.PI/2).translate(-.169,1.17,.064),'#b88d4c'),
    rod([-.17,1.13,.061],[-.17,1.17,.064],.019,black),
    tint(new THREE.TorusGeometry(.354,.021,8,36,2.4).rotateZ(.23).rotateY(-Math.PI/2).translate(0,.318,-.072),green)
  ];
  for (const s of sides) {
    parts.push(rod([s*.051,.318,-.072],[s*.036,.67,0],.014,green,.02),
      rod([s*.065,1.125,.025],[s*.19,1.14,.08],.013,silver),
      rod([s*.19,1.14,.08],[s*.35,1.14,.165],.012,silver),
      rod([s*.228,1.14,.1],[s*.36,1.14,.17],.021,leather,.023,24),
      rod([s*.205,1.14,.088],[s*.231,1.14,.102],.023,black),
      rod([s*.21,1.14,.09],[s*.215,1.119,.04],.012,black),
      rod([s*.215,1.119,.04],[s*.326,1.11,.087],.008,silver,.005));
    for(let i=0;i<12;i++){
      const x=.235+i*.01, z=.104+i*.0053;
      parts.push(rod([s*x,1.14,z],[s*(x+.002),1.14,z+.001],.022+i*.00017,'#45291d',undefined,16));
    }
    const cable = new THREE.CatmullRomCurve3([V(s*.215,1.12,.04),V(s*.14,1.09,-.09),V(-s*.04,.97,-.12),V(-s*.04,.69,-.01)]);
    parts.push(tint(new THREE.TubeGeometry(cable,24,.0035,6,false),black));
  }
  return merge(parts);
}

export function mountBike(root, man, fallback) {
  const bike = new THREE.Group(), fork = new THREE.Group(), crank = new THREE.Group();
  root.add(bike);
  fork.position.copy(pivot);
  crank.position.copy(hub);
  bike.add(fork,crank);
  const add = (group,g) => {
    const mesh = new THREE.Mesh(g,bikeMat);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const bars = add(fork,cockpit()); bars.visible = false;
  const lcd = canvas(144,184), ctx = lcd.getContext('2d');
  const texture = new THREE.CanvasTexture(lcd);
  texture.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.052,.068),new THREE.MeshBasicMaterial({map:texture}));
  screen.rotation.x = -Math.PI/2;
  screen.position.set(0,1.161,.015);
  fork.add(screen);
  let speed = -1;
  const pedals = [];
  let wheels = [];
  // In the 1990s look the plain shared bicycle stays; it only needs pedals under the feet.
  if(RETRO) for(const s of sides){
    const m = add(crank,box(.11,.035,.09,0,0,0,black));
    m.position.set(s*.182,s*.159,0);
    pedals.push(m);
  }
  else fetchInflated('./models/city-bike.mesh').then(data => {
    const [frame,wheel,arms,pedal] = decodeBike(data);
    add(bike,merge([frame,rod([.06,.21,-.033],[.06,.26,.525],.005,black),
      rod([.06,.36,-.033],[.06,.36,.525],.005,black)]));
    wheel.translate(0,-.318,-.525);
    wheels = [add(bike,wheel),add(fork,wheel)];
    wheels[0].position.set(0,.32,.525);
    wheels[1].position.set(0,.32,-.072);
    add(crank,arms.translate(0,-hub.y,-hub.z));
    pedal.translate(.2035,-.1023,.033);
    for(const s of sides){
      const m = add(crank,pedal);
      m.position.set(s*.2035,s*.159,0);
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
    for(const wheel of wheels) wheel.rotation.x = -me.roll/.32;
    crank.rotation.x = -me.stride*2*Math.PI;
    for (const m of pedals) m.rotation.x = -crank.rotation.x;
    const feet = sides.map(s => V(s*.182,s*.159,0).applyQuaternion(crank.quaternion).add(hub).add(V(0,.017,.065)));
    if(Math.abs(me.v)<.4) feet[0].set(-.29,.01,.09);
    man.pose({hip:V(0,1.017,.16),lean:.26,bar:fork.quaternion,feet,bare:first,
      hands:sides.map(s=>grip(s).applyQuaternion(fork.quaternion).add(pivot))});
    return bike;
  };
}
