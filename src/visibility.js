import { Matrix4, Sphere } from 'three';

const matrix = new Matrix4(), sphere = new Sphere();

// Three asks separately for the eye, each side of the reflection and each shadow.
// A cell's single sphere frequently spans the whole close shadow map even when
// none of the things in it do. Stop at the first possible hit. No buffer edits.
function anyInstance(frustum) {
  const { geometry, instanceMatrix, count, matrixWorld } = this;
  const bound = geometry.boundingSphere;
  for (let i = 0; i < count; i++) {
    matrix.fromArray(instanceMatrix.array, i * 16);
    sphere.copy(bound);
    sphere.radius += this.motionMargin;
    sphere.applyMatrix4(matrix).applyMatrix4(matrixWorld);
    if (frustum.intersectsSphere(sphere)) return true;
  }
  return false;
}

function inCell(frustum) {
  return frustum.intersectsObject(this) && anyInstance.call(this, frustum);
}

// The old cell sphere continues to govern switching to the far model. Moving
// batches have no fixed cell and must use the current transforms and count.
export function cullInstances(mesh, margin, fixed = false) {
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  mesh.motionMargin = margin;
  mesh.intersectsFrustum = fixed ? inCell : anyInstance;
  mesh.frustumCulled = true;
}
