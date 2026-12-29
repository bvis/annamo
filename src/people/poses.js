import {Vector3,Matrix4,Quaternion} from 'three';
const V=(...a)=>new Vector3(...a);
// How many bodies know these poses. The first ones of the crowd are as many women as men: see ORDER in crowd.js.
export const variants=8;
export const SIT=0, CYCLE=1, WAIT=2, WAIT_UMBRELLA=3, TALK=4, PHONE=5, SNAP=6, CHAT=7; // CHAT talks sitting down
export const PALM=8, LOOK=9, WIPE=10, MASK=11; // a hand held out for drops, eyes on the sky, a hand across the forehead, one over the mouth
export const POSE_COUNT=12, UMBRELLA=POSE_COUNT, DODGE=UMBRELLA+1;
export const UMBRELLA_ARM=15, UMBRELLA_REACH=V(-.03,-.2,-.29);
export const poseRow=(pose,w,crowdCount,tone=1)=>
  pose===DODGE ? 2*(crowdCount+1)+POSE_COUNT*variants+crowdCount+w :
  pose>=0 ? 2*(crowdCount+1)+pose*variants+w : tone<0 ? w+crowdCount+1 : w;

// Solve elbow/knee position on a two-link chain without stretching either bone.
export function bend(a,b,pole,l,r) {
  const d=b.clone().sub(a), length=Math.max(.001,d.length());
  d.normalize();
  const along=Math.min(l,Math.max(-l,(length*length+l*l-r*r)/(2*length)));
  const side=pole.addScaledVector(d,-d.dot(pole)).normalize();
  return a.clone().addScaledVector(d,along).addScaledVector(side,Math.sqrt(Math.max(0,l*l-along*along)));
}

// Bake the extra frames once. All poses share the existing instanced walker shader.
export function streetPoses(original,people,frames,dodging=false) {
  const count=dodging ? people.length-1 : variants, modes=dodging ? 1 : POSE_COUNT;
  const data=new Float32Array(original.length+modes*count*frames*22*12);
  data.set(original);
  for(let mode=0;mode<modes;mode++) for(let w=0;w<count;w++){
    const J=people[w].joints.map(v=>V(...v));
    const riding=mode===CYCLE, sitting=!dodging && (mode===SIT || mode===CHAT), holding=mode===WAIT_UMBRELLA;
    const talking=!dodging && (mode===TALK || mode===CHAT), reading=!dodging && mode===PHONE, snapping=!dodging && mode===SNAP;
    const palm=!dodging && mode===PALM, looking=!dodging && mode===LOOK, wiping=!dodging && mode===WIPE, masked=!dodging && mode===MASK;
    for(let i=0;i<frames;i++){
      const phase=i*Math.PI*2/frames, sway=Math.sin(phase);
      const start=original.length+((mode*count+w)*frames+i)*22*12;
      const put=(j,p,q=new Quaternion())=>{
        const m=new Matrix4().makeRotationFromQuaternion(q);
        m.setPosition(p.clone().sub(J[j].clone().applyQuaternion(q)));
        for(let r=0;r<3;r++) for(let c=0;c<4;c++) data[start+j*12+r*4+c]=m.elements[c*4+r];
      };
      const segment=(j,a,b)=>{
        const q=new Quaternion().setFromUnitVectors(
          J[j+1].clone().sub(J[j]).normalize(),b.clone().sub(a).normalize());
        put(j,a,q);
        return q;
      };
      // Preparation, knee tuck, and a second compression on landing.
      const t=i/(frames-1);
      const pulse=(centre,width)=>Math.max(0,1-((t-centre)/width)**2)**2;
      const tuck=pulse(.41,.31), brace=pulse(.14,.14)+pulse(.73,.22);
      const hip=dodging?V(0,J[0].y-.13*brace-.04*tuck,.055*brace):riding?V(0,1.025,.245):sitting?V(0,.54,0):J[0].clone();
      const rot=new Quaternion().setFromAxisAngle(V(1,0,0),dodging?-.32*brace+.13*tuck:riding?-.44:sitting?-.055-.045*(w%3)+.012*sway:0);
      // Who talks moves the hands for half of the round and listens for the other half, so two half a round apart take turns.
      const says=talking ? Math.max(0,sway)**.85 : 0, beat=Math.sin(phase*5+w), other=Math.sin(phase*3+2*w);
      if((talking && !sitting) || reading || snapping) hip.x+=.014*Math.sin(phase+w);
      const torso=j=>J[j].clone().sub(J[0]).applyQuaternion(rot).add(hip);
      for(let j=0;j<=4;j++) put(j,torso(j),rot);
      const head=new Quaternion().setFromAxisAngle(V(0,1,0),sway*(riding ? .06 : talking ? .07 : reading || snapping || wiping || masked ? .04 : palm || looking ? .12 : .32));
      if(talking) head.multiply(new Quaternion().setFromAxisAngle(V(1,0,0),says ? .03*beat : -.05+.05*Math.sin(phase*4)));
      if(snapping) head.multiply(new Quaternion().setFromAxisAngle(V(1,0,0),.1));
      if(reading) head.multiply(new Quaternion().setFromAxisAngle(V(1,0,0),-.42));
      if(palm || looking) head.multiply(new Quaternion().setFromAxisAngle(V(1,0,0),looking ? .45 : .28));
      if(masked) head.multiply(new Quaternion().setFromAxisAngle(V(1,0,0),-.2+.05*Math.max(0,Math.sin(phase*3)))); // a cough now and then
      if(wiping) head.multiply(new Quaternion().setFromAxisAngle(V(1,0,0),-.12));
      put(5,torso(5),head);
      for(const sign of [-1,1]){
        const arm=sign<0?7:15,leg=arm+3, brolly=holding && arm===UMBRELLA_ARM;
        put(arm-1,torso(arm-1),rot);
        const shoulder=torso(arm);
        const hand=dodging?shoulder.clone().add(V(sign*(.08+.22*tuck),-.4+.43*tuck,-.18-.13*tuck)):riding?V(sign*.286,1.08,-.28):sitting?V(sign*((w%2?.105:.165)+says*(.05+.05*other)),.627+.008*sway+says*(sign>0?.27+.06*beat:.12+.07*other*(w%3)),-.235-.035*(w%3)-says*(sign>0?.1+.04*other:.05)):
          snapping?shoulder.clone().add(V(-sign*(sign>0?.12:.1),(sign>0?.07:.035)+.006*sway,-.37)):
          brolly?J[arm].clone().add(UMBRELLA_REACH):
          palm && sign>0?shoulder.clone().add(V(.09,-.2+.008*sway,-.37)):
          masked && sign>0?shoulder.clone().add(V(-.18,.08,-.2)):
          wiping && sign>0?shoulder.clone().add(V(-.17+.07*Math.sin(phase*2),.2,-.17)):
          reading && (sign>0 || w%2)?shoulder.clone().add(V(-sign*(sign>0?.1:.13),-.25+(sign>0?0:-.03),-.27+(sign>0?0:.03))):
          talking?shoulder.clone().add(V(sign*(.05+says*(.03+.05*other)),-.51+says*(sign>0?.24+.06*beat:.1+.06*other*(w%3)),-.115-says*(sign>0?.17+.04*other:.12))):shoulder.clone().add(V(sign*.05,-.51,-.115));
        const foot=dodging?V(sign*(.12+.1*tuck),J[leg+2].y+tuck*(sign>0?.11:.055),.02+sign*.16*tuck):riding?V(sign*.14,.425+sign*.16*sway,.1-sign*.16*Math.cos(phase)):
          sitting?V(sign*(.105+.016*w),J[leg+2].y,-.405+.047*sign):J[leg+2].clone();
        for(const [j,a,b,pole] of [[arm,shoulder,hand,brolly?V(.6,-1,.25):sitting?V(sign*.38,-.6,1):V(sign*.55,-1,.3)],
          [leg,J[leg].clone().sub(J[0]).add(hip),foot,V(sign*.08,.16,-1)]]){
          const l=J[j].distanceTo(J[j+1]), r=J[j+1].distanceTo(J[j+2]);
          const end=b.clone().sub(a).clampLength(Math.abs(l-r)+.001,l+r-.001).add(a);
          const mid=bend(a,end,pole,l,r);
          segment(j,a,mid); const q2=segment(j+1,mid,end); if(sitting && j===arm){
            const rest=J[j+2].clone().sub(J[j+1]).normalize();
            put(j+2,end,new Quaternion().setFromUnitVectors(rest,V(-sign*.26,-.27,-1).normalize()));
          } else put(j+2,end,(brolly || dodging || talking || reading || snapping || palm || wiping || masked) && j===arm ? q2 : undefined);
          if(j===leg) put(j+3,J[j+3].clone().sub(J[j+2]).add(end));
        }
      }
    }
  }
  return data;
}

/** The crowd in another order, women and men by turns, with the table of their strides. The cyclist stays last. */
export function shuffled(people,walk,frames,first=[0,8,1,9,2,10,4,13]) {
  const size=frames*22*12, order=[...first,...people.keys()].filter((v,i,l)=>l.indexOf(v)===i);
  const table=new Float32Array(walk.length);
  order.forEach((from,to)=>table.set(walk.subarray(from*size,(from+1)*size),to*size));
  return {people:order.map(i=>people[i]),walk:table};
}
