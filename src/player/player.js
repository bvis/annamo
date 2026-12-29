import {LIZARD,SWINGER} from '#city/scenery';
import {THREE} from '../shared/util.js';
import {Fleet} from '../traffic/fleet.js';
import {rollingGeometry,radiusOf} from '../traffic/rolling.js';
import {ridingBike,bikeMat} from '../traffic/bike.js';
import {WalkingPlayer} from './walkingPlayer.js';
import {Swinger} from './swinger.js';
import {LizardBody} from './lizardBody.js';
import {CROWD} from '../people/crowd.js';
import {mountBike} from '../traffic/cityBike.js';
import {carCabin,EYE} from '../traffic/carCabin.js';
import {makeWing} from './wing.js';
import {makeLoad} from './parcel.js';
import {makeDroneModel} from './droneModel.js';

const RED=[.72,.055,.025];
const seatTurn=new THREE.Euler(0,0,0,'YXZ');
const driverPitch=me=>(me.carGrade?.pitch ?? me.tilt ?? 0)+(me.dive ?? 0);
const carRoll=me=>(me.carGrade?.roll ?? 0)-me.lean;
const carHeight=me=>me.carGrade?.y ?? me.y;
/** Where the driver of the car has their eyes. */
export function driverEye(me,out){
  out.set(...EYE).applyEuler(seatTurn.set(driverPitch(me),-me.yaw,carRoll(me))).add(me);
  out.y+=carHeight(me)-me.y;
  return out;
}

export function playerModels(scene,traffic,rider,hi,probe,aranya,lizard,drone,eye){
  const root=new THREE.Group(),pose=new THREE.Matrix4(),rotation=new THREE.Euler(0,0,0,'YXZ');
  scene.add(root);
  root.add(rider.root);
  let quad,walker,wing,swinger,giant,bike,wheels,car,kind,cabin,cycle,fallback;
  function makeBike(){
    const [frame,wheel]=ridingBike();
    fallback=new THREE.Group();
    const chassis=new THREE.Mesh(frame,bikeMat);
    chassis.castShadow=chassis.receiveShadow=true;
    fallback.add(chassis);
    wheels=[.5,-.56].map(z=>{
      const m=new THREE.Mesh(wheel,bikeMat);
      m.position.set(0,.34,z);m.castShadow=true;fallback.add(m);
      return m;
    });
    cycle=mountBike(root,rider.man,fallback);
  }
  function makeCar(){
    const fiat=traffic.kinds.fiat5;
    car=new Fleet(root,[Infinity]);
    // The player needs a separate spin buffer from the traffic batch.
    kind={mat:fiat.go,roll:true,geos:[rollingGeometry(fiat.geos[0],'fiat5',0,fiat.l)]};
  }
  const load=makeLoad(root);
  return {
    loaded:false, // whether the rider has a parcel
    hide(on){root.visible=!on;},
    update(me,dt,first){
      load.update(me,this.loaded,first);
      const id=me.travel,cycling=id==='bike',walking=id==='foot'||(id==='glider' && !me.flight),driving=id==='car';
      rider.root.visible=id==='scooter';
      if(bike) bike.visible=cycling;
      if(car) car.g.visible=driving;
      if(cabin) cabin.root.visible=driving && first;
      const unfolded = !first && id === 'glider' && !!(me.roof || me.runUp || me.flight);
      if (wing) wing.visible = unfolded;
      if (unfolded) {
        if (!wing) root.add(wing = makeWing());
        wing.pose(me, dt);
      }
      if(quad) quad.root.visible=id==='drone' && !first;
      if(walker && id!=='drone'){ walker.g.visible=walking && !first; if(!walker.g.visible) walker.rest(); }
      if(swinger){ swinger.root.visible=id==='aranya'; if(id!=='aranya') swinger.rest(); }
      if(id==='aranya'){ swinger??=new Swinger(root,CROWD,SWINGER); swinger.update(me,dt,aranya.swing,eye,first); return; }
      if(giant) giant.g.visible=id==='lizard';
      if(id==='lizard'){ giant??=new LizardBody(root,LIZARD); giant.update(me,lizard.walk,first); return; }
      if(id==='drone'){
        // The pilot waits where the drone left, seen also through its lens.
        walker??=new WalkingPlayer(root);
        walker.g.visible=true;
        walker.update(drone.home,dt);
        if(!quad) root.add((quad=makeDroneModel()).root);
        quad.root.visible=!first;
        quad.pose(me,dt);
        return;
      }
      if(id==='scooter'){
        if(rider.man.holder.parent!==rider.tilt) rider.tilt.add(rider.man.holder);
        rider.pose({...me,yaw:me.yaw+me.slip},dt,first);
        return;
      }
      if(walking){
        if(first) return;
        walker??=new WalkingPlayer(root);
        walker.update(me,dt);
        return;
      }
      pose.makeRotationFromEuler(rotation.set(driving ? driverPitch(me) : me.tilt ?? 0,-me.yaw,driving ? carRoll(me) : -me.lean));
      pose.setPosition(me.x,driving ? carHeight(me) : me.y,me.z);
      if(driving){
        if(!car) makeCar();
        car.g.visible=!first;
        if(first){
          if(!cabin) root.add((cabin=carCabin(traffic.kinds.fiat5.geos[0],RED,probe,hi)).root);
          cabin.root.visible=true;
          cabin.root.position.set(me.x,carHeight(me),me.z);cabin.root.rotation.copy(rotation);
          cabin.update(me,dt);
          return;
        }
        car.begin(me.x,me.z);
        car.put('fiat5',kind,0,pose.elements,RED,me.braking?1:0,-me.roll/radiusOf('fiat5'),undefined,me.steer);
        car.end();
        return;
      }
      if(cycling){
        if(!bike) makeBike();
        bike=cycle(me,rotation,first);
        if(!fallback.parent) bike.add(fallback);
        for(const wheel of wheels) wheel.rotation.x=-me.roll/.34;
        wheels[1].rotation.y=-me.steer;
        return;
      }
    }
  };
}
