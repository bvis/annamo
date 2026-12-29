import { THREE, canvas } from '../shared/util.js';
import { H } from '../shared/land.js';

// Soft underbody occlusion stays visible on shaded streets. One draw per
// population, and parked contacts are refreshed only when the parked fleet is.
export function contacts(scene, capacity, pedestrian = false) {
  const c = canvas(64), ctx = c.getContext('2d');
  const img = ctx.createImageData(64,64);
  for (let i=0; i<4096; i++) {
    const x = (i%64-31.5)/32, z = (Math.floor(i/64)-31.5)/32;
    const d = pedestrian ? x*x + z*z : x**4 + z**4;
    img.data[4*i+3] = 255 * Math.max(0, 1-d)**2.4;
  }
  ctx.putImageData(img,0,0);
  const material = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2
  });
  material.opacity = pedestrian ? .67 : .74;
  material.color.setScalar(.002);
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float vContact;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvContact=instanceMatrix[1].y;');
    shader.fragmentShader = 'varying float vContact;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=vContact;');
  };
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2), material, capacity);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  scene.add(mesh);
  const matrix = new THREE.Matrix4();
  return {
    begin() { mesh.count = 0; },
    put(x,y,z,yaw,w,l,distance) {
      if (distance >= 58 || mesh.count >= capacity) return;
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const width = w * 1.48, length = l * 1.32;
      const dx = H(x+.5,z)-H(x-.5,z), dz = H(x,z+.5)-H(x,z-.5);
      matrix.set(
        width*cos, 0, length*sin, x,
        width*(cos*dx-sin*dz), 1, length*(sin*dx+cos*dz), y+.019,
        -width*sin, 0, length*cos, z,
        0,0,0,1
      );
      const fade = 1-THREE.MathUtils.smoothstep(distance,35,58);
      // Alpha is carried in the spare vertical scale of each flat instance.
      matrix.elements[5] = fade;
      mesh.setMatrixAt(mesh.count++, matrix);
    },
    end() {
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
