import { noSnow } from '../shared/snowCover.js';
import { RETRO } from '../render/retro.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, canvas, merge, tint, rod, box } from '../shared/util.js';

// Use the existing hand bones and curl the thumbs under the grips.
// The grain and stitched cuff follow the rest pose through every trick.
export function gloves(mesh, wrists) {
  const { position, normal, skinIndex, skinWeight } = mesh.geometry.attributes;
  const glove = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  const local = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    for (let j = 0; j < 4; j++) {
      const bone = skinIndex.getComponent(i, j);
      if (!wrists.has(bone) || !skinWeight.getComponent(i, j)) continue;
      const [origin, along, across, side] = wrists.get(bone);
      local.fromBufferAttribute(position, i).sub(origin);
      const down = along.clone().cross(across).normalize().multiplyScalar(-side);
      const depth = local.dot(down), inward = local.dot(across);
      if (inward > .03 && depth > .032) {
        const joint = along.clone().multiplyScalar(.038).addScaledVector(down,.032);
        const angle = -side * 1.17 * THREE.MathUtils.smoothstep(depth,.032,.064);
        local.sub(joint).applyAxisAngle(across,angle).add(joint);
        position.setXYZ(i,local.x+origin.x,local.y+origin.y,local.z+origin.z);
        const n = new THREE.Vector3().fromBufferAttribute(normal,i).applyAxisAngle(across,angle);
        normal.setXYZ(i,n.x,n.y,n.z);
      }
      glove.setXYZ(i, skinWeight.getComponent(i, j), local.dot(along), local.dot(across));
    }
  }
  mesh.geometry.setAttribute('glove', glove);
  mesh.material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec3 glove; varying vec3 vGlove;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlove=glove;');
    shader.fragmentShader = 'varying vec3 vGlove;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        float leather = smoothstep(.10,.31,vGlove.x);
        vec2 st = vGlove.yz;
        float grain = fract(52.982 * fract(dot(floor(st*560.),vec2(.06711,.005837))));
        float seam = abs(st.x-.028-.7*st.y*st.y);
        float thread = (1.-smoothstep(.0008,.002,seam))*step(.35,fract(st.y*132.));
        vec3 hide = vec3(.034,.026,.021)*(.73+.54*grain);
        hide += vec3(.105,.078,.055)*thread;
        hide *= 1.-.39*(1.-smoothstep(.002,.005,abs(st.x-.02)));
        diffuseColor.rgb = mix(diffuseColor.rgb,hide,leather);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.40+.16*grain,leather);');
  };
}

export function cockpit(turn) {
  function add(parent, geo, mat) {
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const dark = new THREE.MeshStandardMaterial({ color: '#22292b', roughness: .48 });
  const alloy = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .85, roughness: .24 });
  const dash = new THREE.Group();
  turn.add(dash);
  dash.position.set(0, .805, .345);
  dash.rotation.x = -.99;
  add(dash, (RETRO ? new THREE.BoxGeometry(.145, .092, .029) : new RoundedBoxGeometry(.145, .092, .029, 3, .011)).translate(0,0,-.015), dark);
  const hardware = [], cables = [];
  for (const s of RETRO ? [] : [-1,1]) { // screws, cables and grip rings are too fine for the 1990s
    const x = s * .235;
    for (const y of [-.03,.03]) {
      hardware.push(tint(new THREE.CylinderGeometry(.003,.003,.002,10)
        .rotateX(Math.PI/2).translate(s*.063,y,.0006), '#adb0ad'));
      hardware.push(box(.004,.0009,.0005,s*.063,y,.0017,'#171b1b'));
    }
    const cable = new THREE.CubicBezierCurve3(
      new THREE.Vector3(x,.725,.413), new THREE.Vector3(x,.799,.38),
      new THREE.Vector3(.085*s,.772,.388), new THREE.Vector3(.045*s,.745,.335));
    cables.push(new THREE.TubeGeometry(cable,16,.0036,6));
    cables.push(new THREE.CylinderGeometry(.009,.014,.028,12).translate(x,.741,.397));
    for (let i=0; i<3; i++) {
      const a = .252+i*.004;
      cables.push(new THREE.CylinderGeometry(.021,.021,.002,20)
        .rotateZ(Math.PI/2).translate(s*a,.712,.41));
    }
  }
  if (cables.length) add(turn, merge(cables), dark);
  if (hardware.length) add(dash, merge(hardware), alloy);
  const panel = canvas(384,240), ctx = panel.getContext('2d');
  const map = new THREE.CanvasTexture(panel);
  map.colorSpace = THREE.SRGBColorSpace;
  add(dash, new THREE.PlaneGeometry(.112,.070), new THREE.MeshStandardMaterial({
    color: '#0d1416', emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 1.65,
    roughness: .15, envMapIntensity: .46
  }));
  noSnow(dash.children.at(-1).material);
  noSnow([dark, alloy]);
  let last = '';
  return (v, boost) => {
    const key = v + '|' + boost;
    if (key === last) return;
    last = key;
    ctx.fillStyle = '#071014';
    ctx.fillRect(0,0,384,240);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#effffb';
    ctx.font = 'italic 800 164px system-ui,sans-serif';
    ctx.fillText(v,145,164);
    ctx.font = 'bold 36px system-ui,sans-serif';
    ctx.fillText('km/h',303,156);
    ctx.fillStyle = boost ? '#ffa048' : '#79d9be';
    ctx.font = 'bold 29px system-ui,sans-serif';
    ctx.fillText(boost ? 'POWER' : 'ECO',302,74);
    for (let i=0; i<24; i++) {
      ctx.globalAlpha = i*4 <= v ? 1 : .15;
      ctx.fillRect(25+14*i,193,10,14);
    }
    ctx.globalAlpha = 1;
    map.needsUpdate = true;
  };
}

// A convex mirror needs a wider field than a planar chrome patch. Sample
// the unfiltered street probe directly, without rendering two more views.
export function mirrors(probe) {
  return new THREE.ShaderMaterial({
    uniforms: { street: { value: probe.rt.texture } },
    vertexShader: `
      varying vec3 ray;
      void main() {
        vec3 p = (modelMatrix * vec4(position,1.)).xyz;
        vec3 local = normal + vec3((uv.x-.5)*.57, .125+(uv.y-.5)*.57, 0.);
        vec3 n = normalize(mat3(modelMatrix)*local);
        ray = reflect(normalize(p-cameraPosition), n);
        gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform samplerCube street;
      varying vec3 ray;
      void main() {
        gl_FragColor = vec4(textureCube(street,ray).rgb * vec3(.79,.84,.86) + .018,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
