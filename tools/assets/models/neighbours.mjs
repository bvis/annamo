import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import fs from 'node:fs';
globalThis.self = globalThis;
globalThis.createImageBitmap = async (blob) => ({ blob });
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// Run from the project root with the unpacked rocketbox-threejs low release.
// As with people.mjs, install sharp and meshoptimizer for offline processing.
import sharp from 'sharp';
import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready;
const src = process.argv[2],
  out = 'public/models/neighbours';
const base = JSON.parse(fs.readFileSync('public/models/people.json'));
const names = fs
  .readdirSync(src)
  .filter((f) => f.endsWith('.low.glb'))
  .map((f) => f.split('.')[0])
  .filter((n) => !/Military|Police|Security|Wood/.test(n) && !base.people.some((p) => p.name === n));
const side = (s) =>
    ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0'].map(
      (b) => `Bip01_${s}_${b}`,
    ),
  BONES = [
    'Bip01_Pelvis',
    'Bip01_Spine',
    'Bip01_Spine1',
    'Bip01_Spine2',
    'Bip01_Neck',
    'Bip01_Head',
    ...side('L'),
    ...side('R'),
  ];
const main = (b) => {
    while (b && !BONES.includes(b.name)) b = b.parent;
    return b ? BONES.indexOf(b.name) : 0;
  },
  b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
for (const name of names) {
  const b = fs.readFileSync(src + '/' + name + '.low.glb');
  const { scene } = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
  scene.rotation.y = Math.PI;
  scene.updateMatrixWorld(true);
  const meshes = [],
    layers = [],
    pos = [],
    nor = [],
    tex = [],
    wi = [],
    ww = [],
    ix = [];
  scene.traverse((o) => {
    if (o.isSkinnedMesh) meshes.push(o);
  });
  const joints = BONES.map((n) => scene.getObjectByName(n).getWorldPosition(new THREE.Vector3()).toArray());
  let accessory = 0;
  for (const mesh of meshes) {
    const g = mesh.geometry,
      a = g.attributes,
      start = pos.length / 3,
      map = mesh.material.map;
    const body = /body/i.test(mesh.material.name) || meshes.length === 1;
    const head = /head/i.test(mesh.material.name);
    const slot = body || head ? 0 : accessory++;
    const size = body ? 256 : head ? 128 : 64,
      left = body ? 0 : 256 + (slot % 2) * 64,
      top = body || head ? 0 : 128 + (slot >> 1) * 64;
    map.updateMatrix();
    layers.push({
      input: await sharp(Buffer.from(await map.image.blob.arrayBuffer()))
        .resize(size, size)
        .png()
        .toBuffer(),
      left,
      top,
    });
    for (const i of g.index.array) ix.push(start + i);
    const v = new THREE.Vector3(),
      matrix = new THREE.Matrix4();
    for (let i = 0; i < a.position.count; i++) {
      pos.push(...mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).toArray());
      matrix.elements.fill(0);
      for (let j = 0; j < 4; j++) {
        const k = a.skinIndex.getComponent(i, j),
          weight = a.skinWeight.getComponent(i, j);
        const bone = mesh.skeleton.bones[k];
        wi.push(main(bone));
        ww.push(weight);
        const m = new THREE.Matrix4().multiplyMatrices(bone.matrixWorld, mesh.skeleton.boneInverses[k]);
        m.elements.forEach((x, t) => (matrix.elements[t] += weight * x));
      }
      nor.push(
        ...v.fromBufferAttribute(a.normal, i).transformDirection(matrix.multiply(mesh.bindMatrix)).toArray(),
      );
      v.fromBufferAttribute(a.uv, i).applyMatrix3(map.matrix);
      const uv = (x) => 1 + Math.min(1, Math.max(0, x)) * (size - 2);
      tex.push((left + uv(v.x)) / 384, (top + uv(v.y)) / 256);
    }
  }
  const lods = [],
    idx0 = new Uint32Array(
      ix.filter((_, i) => {
        const t = i - (i % 3);
        return ix[t] !== ix[t + 1] && ix[t + 1] !== ix[t + 2] && ix[t] !== ix[t + 2];
      }),
    ),
    at5 = new Float32Array((pos.length / 3) * 5);
  for (let i = 0; i < pos.length / 3; i++)
    at5.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], tex[i * 2] * 10, tex[i * 2 + 1] * 5], i * 5);
  for (const goal of [3600, 1200, 360]) {
    let idx = idx0;
    if (idx.length / 3 > goal)
      idx = S.simplifyWithAttributes(
        idx0,
        new Float32Array(pos),
        3,
        at5,
        5,
        [0.25, 0.25, 0.25, 0.6, 0.6],
        null,
        goal * 3,
        0.2,
        goal < 1000 ? ['Prune', 'Permissive'] : ['Prune'],
      )[0];
    if (idx.length / 3 > goal * 1.4)
      idx = S.simplifyWithAttributes(
        idx0,
        new Float32Array(pos),
        3,
        at5,
        5,
        [0.25, 0.25, 0.25, 0.6, 0.6],
        null,
        goal * 3,
        0.4,
        ['Prune', 'Permissive'],
      )[0];
    const re = new Map(),
      t = [];
    for (const i of idx) {
      let j = re.get(i);
      if (j === undefined) re.set(i, (j = re.size));
      t.push(j);
    }
    const n = re.size,
      p = new Int16Array(n * 3),
      q = new Int8Array(n * 4),
      x = new Uint16Array(n * 2),
      b = new Uint8Array(n * 4),
      a = new Uint8Array(n * 4);
    for (const [i, j] of re) {
      for (let d = 0; d < 3; d++) {
        p[j * 3 + d] = Math.round(pos[i * 3 + d] * 12000);
        q[j * 4 + d] = Math.round(nor[i * 3 + d] * 127);
      }
      for (let d = 0; d < 2; d++) x[j * 2 + d] = Math.round(tex[i * 2 + d] * 65535);
      for (let d = 0; d < 4; d++) {
        b[j * 4 + d] = wi[i * 4 + d];
        a[j * 4 + d] = Math.round(ww[i * 4 + d] * 255);
      }
    }
    lods.push({
      n,
      t: t.length / 3,
      p: b64(p),
      v: b64(q),
      u: b64(x),
      b: b64(b),
      a: b64(a),
      i: b64(new Uint16Array(t)),
    });
  }
  const image = await sharp({ create: { width: 384, height: 256, channels: 4, background: '#0000' } })
    .composite(layers)
    .webp({ quality: 85 })
    .toBuffer();
  const h = Math.max(...pos.filter((_, i) => i % 3 === 1));
  console.log(
    name,
    h,
    lods.map((l) => l.t),
    meshes.map((m) => m.material.name),
  );
  fs.writeFileSync(out + '/' + name + '.json', JSON.stringify({ name, joints, h, lods, image: b64(image) }));
}
fs.writeFileSync(out + '/index.json', JSON.stringify(names));
