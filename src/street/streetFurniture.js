import {THREE, tint, merge, rod, box, ball} from '../shared/propGeometry.js';

const iron='#343e42', steel='#879298', dark='#182326', red='#c73230', ivory='#e9e5d9';
const pair=fn=>[-1,1].flatMap(fn);
export function turned(profile,color,n=12){
  return tint(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),n),color);
}

// Keep the seat at 47 cm for the seated character rig.
export function parkSeat(){
  const slat=(i,y,z,angle)=>box(1.7,.04,.09,0,0,0,
    ['#97613b','#875232','#9b6440','#895739'][i]).rotateX(angle).translate(0,y,z);
  return merge([
    ...[0,1,2,3].map(i=>slat(i,.45,.17-i*.105,0)),
    ...[0,1,2].map(i=>slat(i,.59+i*.104,.204+i*.026,1.32)),
    ...pair(s=>{
      const x=s*.65;
      return [rod([x,.04,-.17],[x,.44,-.095],.034,iron,.043),
        rod([x,.04,.16],[x,.45,.12],.034,iron,.043),
        rod([x,.42,.18],[x,.83,.284],.027,iron),
        box(.076,.056,.43,x,.405,0,iron),
        box(.081,.052,.44,x,.026,0,iron),
        rod([x,.44,-.16],[x,.64,-.125],.02,iron),
        rod([x,.64,-.125],[x,.64,.235],.022,iron)];
    })
  ]);
}

export function fountain(){
  const enamel='#29483d', brass='#b79354';
  return merge([
    turned([[.19,0],[.19,.07],[.15,.095],[.14,.18],[.115,.21],[.115,.83],
      [.145,.86],[.145,.9],[.135,.91],[.122,.965],[.08,1.01],[0,1.025]],enamel),
    ...[.22,.81,.9].map(y=>rod([0,y,0],[0,y+.016,0],.146,enamel,.146,12)),
    ...Array.from({length:10},(_,i)=>rod([0,.23,.115],[0,.8,.115],.009,iron,.009,5).rotateY(i*Math.PI/5)),
    rod([0,.73,.11],[0,.73,.24],.03,brass),
    rod([0,.74,.23],[0,.68,.26],.027,brass),
    rod([0,.75,.174],[0,.793,.174],.02,brass,.036),
    turned([[.21,0],[.21,.06],[.184,.08],[.176,.04],[0,.04]],iron).translate(0,0,.37),
    ...Array.from({length:7},(_,i)=>{
      const x=(i-3)*.045;
      return box(.022,.02,2*Math.sqrt(.18**2-x*x),x,.053,.37,steel);
    })
  ]);
}

export function parasol(){
  const panels=[];
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4, b=a+Math.PI/4;
    const edge=(angle,h,r=1.55)=>[r*Math.cos(angle),h,r*Math.sin(angle)];
    const p=edge(a,2.25),q=edge(b,2.25),u=edge(a,2.46,1.12),v=edge(b,2.46,1.12);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute([
      [0,2.74,0],v,u,u,v,q,u,q,p,p,q,edge(b,2.14),p,edge(b,2.14),edge(a,2.14)
    ].flat(),3));
    geo.computeVertexNormals();
    panels.push(tint(geo,i%2?'#f3f1e9':'#ffffff'),
      rod([0,2.71,0],p,.014,'#bcaf97',.011,5),
      rod([0,2.06,0],edge(a,2.53,.71),.012,'#b4a78b',.012,5));
  }
  return merge([...panels,rod([0,0,0],[0,2.77,0],.025,ivory),
    rod([0,0,0],[0,.06,0],.24,'#857e73',.19),ball(.05,0,2.77,0,ivory)]);
}

export function dock(){
  return merge([box(.21,.055,.32,0,.027,0,iron),
    rod([0,.04,0],[0,.65,0],.102,steel,.086),
    box(.155,.125,.22,0,.64,0,dark),
    ...pair(s=>[box(.052,.15,.25,s*.073,.675,.03,red)]),
    rod([-.095,.736,0],[.095,.736,0],.112,red),
    box(.083,.045,.02,0,.746,.112,dark),
    box(.032,.014,.013,0,.747,.126,'#87d8a4')]);
}

export function terminal(){
  return merge([box(.59,.12,.27,0,.06,0,iron),box(.48,2.01,.16,0,1.115,0,red),
    ...pair(s=>[rod([s*.236,.11,0],[s*.236,2.12,0],.08,red)]),
    rod([-.24,2.105,0],[.24,2.105,0],.081,red),
    box(.416,.76,.04,0,1.54,.085,dark),box(.36,.43,.01,0,1.655,.109,'#739399'),
    box(.24,.044,.035,0,1.32,.12,steel),box(.18,.014,.012,0,1.32,.14,dark),
    ...pair(s=>[tint(new THREE.TorusGeometry(.065,.009,4,12).translate(.095*s,.94,.085),ivory),
      rod([s*.095,.94,.085],[0,1.025,.085],.009,ivory)])]);
}

export function shelter(){
  return merge([
    box(4.12,.071,1.58,0,2.54,0,steel),box(4.14,.035,1.6,0,2.49,0,iron),
    box(3.8,.02,.1,0,2.46,-.53,ivory),
    ...pair(s=>[rod([s*1.83,0,.62],[s*1.83,2.51,.62],.063,steel),
      rod([s*1.83,2.08,.62],[s*1.83,2.48,-.48],.035,iron),
      box(.062,2.36,.06,s*.65,1.29,.62,steel),
      rod([s*.97,0,.29],[s*.97,.48,.29],.042,iron)]),
    ...[.15,.97,2.38].map(y=>box(3.7,.045,.06,0,y,.62,iron)),
    ...[0,1,2,3].map(i=>box(2.44,.035,.086,0,.46,.14+i*.095,steel)),
    box(2.44,.16,.042,0,.76,.535,steel),
    box(.11,2.08,1.24,-1.83,1.26,0,iron),
    box(.117,1.96,1.18,-1.83,1.26,0,dark),
    box(.68,.35,.08,1.57,2.26,-.713,red),
    // Front-facing bus pictogram and two route stripes.
    box(.195,.204,.009,1.735,2.26,-.755,ivory),
    box(.154,.097,.009,1.735,2.28,-.76,red),
    ...pair(s=>[box(.032,.046,.01,1.735+s*.066,2.153,-.755,ivory),
      box(.25,.026,.008,1.45,2.26+s*.038,-.756,ivory)]),
    box(.71,.055,.105,1.57,2.43,-.713,iron)
  ]);
}

// Individual curved hoods leave the phase-driven lenses unobstructed.
export function visors(heights){
  return heights.map(y=>tint(new THREE.CylinderGeometry(.104,.104,.144,8,1,true,-Math.PI/2,Math.PI)
    .rotateX(-Math.PI/2).translate(0,y,.272),iron));
}
