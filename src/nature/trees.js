import * as THREE from 'three';
import scans from './treeMeshes.json' with { type: 'json' };

const tau = Math.PI*2;
const noise = i => {
  const x = Math.sin(i*12.9898+1.23)*43758.5453;
  return x-Math.floor(x);
};
const V = (x,y,z) => new THREE.Vector3(x,y,z);

function mesh(){
  const p=[],uv=[],color=[],index=[];
  return {
    add(x,y,z,u,v,shade=1){
      p.push(x,y,z); uv.push(u,v); color.push(shade,shade,shade);
      return p.length/3-1;
    },
    tri(a,b,c){ index.push(a,b,c); },
    scan(name, shade){
      const [a,b]=scans[name].map(s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer);
      const verts=new Int16Array(a), start=p.length/3;
      for(let i=0;i<verts.length;i+=5){
        const [x,y,z,u,v]=Array.from(verts.subarray(i,i+5),n=>n/2000);
        const edge=name==='roots' ? .008 + Math.max(0,Math.hypot(x,z)-.46) : 0;
        this.add(x,y-edge,z,u,v,shade(y));
      }
      for(const i of new Uint16Array(b)) index.push(i+start);
    },
    finish(){
      const g=new THREE.BufferGeometry();
      for(const [name,values,n] of [['position',p,3],['uv',uv,2],['color',color,3]])
        g.setAttribute(name,new THREE.Float32BufferAttribute(values,n));
      g.setIndex(index);
      g.computeVertexNormals();
      return g;
    }
  };
}

// Limbs belong to the crown (crown.js), which is as wide as the kind of tree asks.
// A connected root collar. Ridges widen and descend into the soil between
// the exposed roots. UVs follow the stem, including bends in the palm.
// Trunks of their own: [height, radius] from the ground up.
const STEMS={
  // the stone pine's bole stays thick up to where the limbs leave it
  pine:[[-.045,.31],[.05,.3],[.15,.27],[.4,.235],[1.2,.215],[2.6,.2],[4,.18],[5.2,.15],[5.9,.05]],
  // the kurrajong, the bottle tree of most streets: only a little stouter at the foot
  kurrajong:[[-.045,.3],[.06,.285],[.3,.26],[.8,.245],[1.4,.23],[2.2,.205],[3.2,.17],[4.4,.12],[6.2,.04]],
  // the swollen ones, ceiba and Queensland bottle tree: a belly over the ground, then a neck
  bottle:[[-.045,.44],[.06,.43],[.3,.42],[.8,.45],[1.4,.41],[2.2,.29],[3.2,.19],[4.4,.13],[6.2,.04]],
  // the olive: short, stout and twisted
  olive:[[-.045,.38],[.05,.35],[.2,.29],[.45,.23],[.75,.25],[1.1,.2],[1.5,.22],[1.9,.15],[2.6,.03]],
  // the ombu: a swollen foot wider than a man
  ombu:[[-.045,.72],[.07,.7],[.2,.62],[.45,.46],[.9,.36],[1.6,.29],[2.6,.24],[4.2,.15],[6.2,.04]]
};
export function wood(palm, distant=false) {
  const g=mesh(), sides=distant?6:24, stem=typeof palm==='string' ? STEMS[palm] : null;
  if(stem) palm=false;
  const rings=stem ?? (palm ?
    [[-.045,.32],[.04,.31],[.12,.294],[.34,.265],[.85,.237],[2,.20],[3.6,.176],[5.4,.15],[6.8,.145],[7.38,.26],[7.72,.24],[8,.095]]:
    [[-.045,.245],[.045,.24],[.085,.237],[.147,.221],[.265,.207],[.55,.202],[1.27,.194],[2.65,.173],[3.48,.168],[4.36,.126],[6.35,.043]]);
  let last;
  for(const [h,r] of distant ? stem ? [0,3,5,7,8].map(i=>rings[i]) : [rings[0],rings[6],rings.at(-2),rings.at(-1)] : rings){
    const t=Math.max(0,h)/8;
    const x=palm ? -.15*Math.sin(t*4.4) : Math.sin(h*1.6)*.039;
    const z=palm ? .83*t**1.25 : h*.019;
    const row=[];
    for(let i=0;i<=sides;i++){
      const a=i*tau/sides+.12*Math.sin(h*3.1);
      const rib=Math.max(0, .51+.49*Math.cos(6*a+.4*Math.sin(a*3)+h*2.7));
      const root=Math.pow(rib,1.97)*(.68+.32*Math.sin(a*5+1));
      const extra=(palm ? .105 : .228)*Math.exp(-Math.max(0,h)*(palm ? 10 : 6));
      const radius=r*(1+.042*Math.sin(3*a+h)) + (distant ? 0 : extra*root);
      const shade=(.19+.81*Math.min(1,Math.max(0,h)*1.6))*(.79+.21*root);
      row.push(g.add(x+Math.cos(a)*radius,h,z+Math.sin(a)*radius,i/sides,h*(palm ? .39 : .67)-extra*root*.4,shade));
      if(i && last){
        g.tri(last[i-1],row[i-1],row[i]);
        g.tri(last[i-1],row[i],last[i]);
      }
    }
    last=row;
  }
  return g.finish();
}

export function rootBed(){
  const g=mesh();
  g.scan('roots',y=>.42+Math.max(0,y)*3);
  return g.finish();
}

// Keep the square footprint aligned with the pavement opening. Darken
// the soil beneath the root collar without an extra transparent shadow.
export function soilBed(){
  const g=mesh(),n=6;
  for(let i=0;i<=n;i++) for(let j=0;j<=n;j++){
    const u=i/n,v=j/n,r=Math.hypot(u-.5,v-.5);
    const k=g.add((u-.5)*1.13,.027+.009*noise(i+j*7),(v-.5)*1.13,u,v,
      (.12+.88*Math.min(1,r*2))*(.78+.22*noise(i*8+j)));
    if(i && j){g.tri(k-n-2,k-n-1,k);g.tri(k-n-2,k,k-1);}
  }
  // Small angular gravel breaks up the flat edge of the tree pit.
  for(let i=0;i<24;i++){
    const a=2.4*i,r=.37+.15*noise(i),x=r*Math.cos(a),z=r*Math.sin(a);
    const w=.009+.022*noise(i+9),u=x+.5,v=z+.5;
    const k=g.add(x,.035+w*.74,z,u,v,1.3);
    for(let j=0;j<=4;j++){
      const b=j*tau/4+a;
      g.add(x+Math.cos(b)*w,.025,z+Math.sin(b)*w*1.35,u+.02*Math.cos(b),v+.02*Math.sin(b),.65);
      if(j)g.tri(k,k+j+1,k+j);
    }
  }
  return g.finish();
}

// The lowest atlas strip holds the fibres around the base of the palm.
export function palmCrown(distant=false){
  const g=mesh();
  if(!distant){
    g.scan('fronds',y=>.53+.11*(y-5));
    g.scan('skirt',()=>.69);
  } else {
    // The top two strips of the same cutout atlas on folded, arching leaves.
    for(let i=0;i<30;i++){
      const a=i*2.4,c=Math.cos(a),s=Math.sin(a),slope=-1.35+3.1*i/29;
      const length=(2.65+noise(i)*.83)*(1-.32*Math.abs(slope));
      let last;
      for(let j=0;j<=4;j++){
        const t=j/4,r=t*length,y=7.65+3.25*t*slope-2.03*t*t;
        const row=[];
        for(const sign of [-1,1]){
          const w=sign*(.39+noise(i)*.16);
          row.push(g.add(.11+c*r-s*w,y,.79+s*r+c*w,t*.998,.875-(i%2)*.25+sign*.122,.52+i*.018));
        }
        if(j){g.tri(last[0],row[0],row[1]);g.tri(last[0],row[1],last[1]);}
        last=row;
      }
    }
  }
  return g.finish();
}

// Washingtonia grows pleated fans around long petioles. Each fan splits
// into narrow drooping fingers at the edge, with a folded central ridge.
export function fanCrown(distant=false){
  const g=mesh(), n=distant?23:44, fingers=distant?5:13;
  for(let i=0;i<n;i++){
    const a=2.4*i,c=Math.cos(a),s=Math.sin(a),f=i/(n-1);
    const angle=-.91+f*2.38+.18*(noise(i+9)-.5), reach=.66+noise(i)*.73;
    const radial=V(c,0,s),across=V(-s,0,c);
    const dir=radial.clone().multiplyScalar(Math.cos(angle)).add(V(0,Math.sin(angle),0));
    const origin=V(.11,7.6,.79), centre=origin.clone().addScaledVector(dir,reach);
    const brightness=.51+.4*f+.24*noise(i+8);
    const vertex=(p,u,shade)=>g.add(p.x,p.y,p.z,u,.875,brightness*shade);
    const left=vertex(centre.clone().addScaledVector(across,-.046),.44,1);
    const right=vertex(centre.clone().addScaledVector(across,.046),.44,1);
    const stem=vertex(origin,.1,.56);
    g.tri(stem,left,right);
    g.tri(stem,right,vertex(origin.clone().addScaledVector(across,.06),.1,.56));
    const base=vertex(centre,.43,.73);
    function blade(j,span,ridge){
      const theta=(j/fingers-.5)*2.12;
      const p=centre.clone().addScaledVector(dir,Math.cos(theta)*span)
        .addScaledVector(across,Math.sin(theta)*span);
      p.y+=ridge+.18*span-.52*span*span*span;
      return p;
    }
    for(let j=0;j<fingers;j++){
      const len=.91+.38*noise(j*5+i)+.13*Math.sin(Math.PI*j/fingers);
      const l=vertex(blade(j,.69,0),.61,.71);
      const r=vertex(blade(j+1,.69,0),.61,.84);
      const tip=vertex(blade(j+.5,len,0),.85,.88);
      if(distant){ g.tri(base,l,r);g.tri(l,tip,r); }
      else {
        const mid=vertex(blade(j+.5,.71,.084),.67,1.22);
        g.tri(base,l,mid);g.tri(base,mid,r);
        g.tri(l,tip,mid);g.tri(mid,tip,r);
      }
    }
  }
  return g.finish();
}
