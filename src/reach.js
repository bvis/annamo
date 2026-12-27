import { Matrix4, Quaternion, Vector3 } from 'three';

// The last character is the cyclist. Append a reaching variant of each walk
// after the original poses, sharing the same bone texture and draw calls.
export function reachTable(walk, people, frames) {
  const result=new Float32Array(walk.length*2);
  result.set(walk);
  result.set(walk,walk.length);
  const matrix=new Matrix4(), pivot=new Matrix4(), offset=new Matrix4();
  const shoulder=new Vector3(), hand=new Vector3(), target=new Vector3(), rotation=new Quaternion();
  for(let w=0;w<people.length-1;w++) for(let f=0;f<frames;f++){
    const start=(w*frames+f)*22*12;
    const read=j=>{
      const a=start+j*12;
      return matrix.set(walk[a],walk[a+1],walk[a+2],walk[a+3],
        walk[a+4],walk[a+5],walk[a+6],walk[a+7],
        walk[a+8],walk[a+9],walk[a+10],walk[a+11],0,0,0,1);
    };
    for(const arm of [7,15]){
      const side=arm===7 ? -1 : 1;
      const phase=f*2*Math.PI/frames+w;
      shoulder.fromArray(people[w].joints[arm]).applyMatrix4(read(arm));
      hand.fromArray(people[w].joints[arm+2]).applyMatrix4(read(arm+2));
      target.set(side*.14,.16+side*.17*Math.sin(phase),-1).normalize();
      rotation.setFromUnitVectors(hand.sub(shoulder).normalize(),target);
      pivot.makeRotationFromQuaternion(rotation).setPosition(shoulder);
      pivot.multiply(offset.makeTranslation(-shoulder.x,-shoulder.y,-shoulder.z));
      for(let j=arm;j<=arm+2;j++){
        const m=read(j).premultiply(pivot).elements;
        const a=walk.length+start+j*12;
        for(let r=0;r<3;r++) for(let c=0;c<4;c++) result[a+r*4+c]=m[c*4+r];
      }
    }
  }
  return result;
}
