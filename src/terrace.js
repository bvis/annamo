import parts from './terrace.json';
import {THREE,tint,merge,rod,ball,box} from './util.js';

function part(name,color){
  const [mm,indices]=parts[name];
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(mm.map(v=>v*.001),3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return tint(g,color);
}

// Match the existing chair centres used by streetLife and the parasol height.
export function terrace(frame='#54645a',top='#b89467'){
  const chair=part('chair',frame).translate(.064,.005,.49).rotateY(.12);
  return merge([part('table',top).translate(.08,0,-.071),
    ...[0,2.1,4.2].map(a=>chair.clone().rotateY(-a-Math.PI/2)
      .translate(.72*Math.cos(a),0,.72*Math.sin(a))),
    rod([.11,.73,.11],[.11,.84,.11],.036,'#e1d5bc',.043,8),
    ball(.045,-.1,.78,.07,'#b16b3a')]);
}

/** The same from across the street: a few boxes in place of thousands of triangles. */
export function terraceFar(frame='#54645a',top='#b89467'){
  const chair=merge([box(.4,.03,.38,0,.45,0,frame),box(.4,.26,.025,0,.73,.2,frame),
    ...[-1,1].flatMap(s=>[box(.02,.9,.02,s*.19,.43,.19,frame),box(.02,.45,.02,s*.19,.22,-.17,frame)])]);
  return merge([box(.66,.03,.66,.08,.73,0,top),box(.05,.72,.05,.08,.36,0,frame),
    ...[0,2.1,4.2].map(a=>chair.clone().rotateY(-a+Math.PI/2)
      .translate(.76*Math.cos(a),0,.76*Math.sin(a)))]);
}

export function wasteBin(){
  const lid=box(.29,.006,.296,0,0,0,'#1f272a').rotateX(.273).translate(0,.771,0);
  return merge([part('bin','#444e50').scale(1.34,1.34,1.34),lid,
    ...[-1,1].flatMap(s=>[
      box(.25,.095,.009,0,.634,.154*s,'#161b1c'),
      box(.27,.018,.024,0,.69,.156*s,'#808884'),
      box(.082,.043,.005,0,.47,.155*s,'#abb8ae')])]);
}

// Small additions share one nearby instance, within the table footprint.
export function esmorzar(){
  const ivory='#efe4ce',coffee='#4b271c';
  const cup=(x,z)=>[
    rod([x,.75,z],[x,.76,z],.081,ivory,.081,10),
    rod([x,.76,z],[x,.824,z],.029,ivory,.044,10),
    rod([x,.824,z],[x,.826,z],.036,coffee,.036,10),
    tint(new THREE.TorusGeometry(.021,.005,4,8).translate(x+.044,.796,z),ivory)];
  return merge([...cup(.188,-.08),...cup(-.12,-.17),
    box(.102,.115,.049,-.21,.806,-.016,'#833c2c'),
    box(.088,.032,.028,-.21,.873,-.016,ivory)]);
}
