// For each visible face of a facility's bounding box, build the pyramid between
// that face and the eye. Its end plane excludes objects behind the facility.
const faces = [
  [0, 1, 3, 2],
  [4, 6, 7, 5],
  [0, 4, 5, 1],
  [2, 3, 7, 6],
  [0, 2, 6, 4],
  [1, 5, 7, 3],
];

export function createSceneryCutaway({ THREE }) {
  const objects = [];
  const pyramids = [];
  const corners = Array.from({ length: 8 }, () => new THREE.Vector3());
  const world = new THREE.Box3();
  const frustum = new THREE.Frustum();
  const viewProjection = new THREE.Matrix4();
  const center = new THREE.Vector3();
  let count = 0;

  function register(bounds, setOpacity) {
    objects.push({ bounds, setOpacity, opacity: 1 });
  }

  function addSightlines(bounds, eye) {
    for (let i = 0; i < 8; i++) {
      corners[i].set(
        i & 4 ? bounds.max.x : bounds.min.x,
        i & 2 ? bounds.max.y : bounds.min.y,
        i & 1 ? bounds.max.z : bounds.min.z
      );
    }
    bounds.getCenter(center);
    for (const face of faces) {
      const [a, b, c] = face;
      const pyramid = (pyramids[count] ??= {
        bounds: new THREE.Box3(),
        planes: Array.from({ length: 5 }, () => new THREE.Plane()),
        faces: Array.from({ length: 6 }, () => new THREE.Triangle()),
      });
      const { planes } = pyramid;
      const cap = planes[4].setFromCoplanarPoints(corners[a], corners[b], corners[c]);
      if (cap.distanceToPoint(center) > 0) cap.negate();
      if (cap.distanceToPoint(eye) <= 0.001) continue;
      pyramid.bounds.makeEmpty().expandByPoint(eye);
      pyramid.faces[4].set(corners[a], corners[b], corners[c]);
      pyramid.faces[5].set(corners[c], corners[face[3]], corners[a]);
      for (let i = 0; i < 4; i++) {
        pyramid.bounds.expandByPoint(corners[face[i]]);
        pyramid.faces[i].set(eye, corners[face[i]], corners[face[(i + 1) % 4]]);
        const side = planes[i].setFromCoplanarPoints(
          eye,
          corners[face[i]],
          corners[face[(i + 1) % 4]]
        );
        if (side.distanceToPoint(corners[face[(i + 2) % 4]]) < 0) side.negate();
      }
      count++;
    }
  }

  function blocksSightline(bounds) {
    for (let i = 0; i < count; i++) {
      const pyramid = pyramids[i];
      if (!pyramid.bounds.intersectsBox(bounds)) continue;
      bounds.getCenter(center);
      if (pyramid.planes.every(plane => plane.distanceToPoint(center) >= 0)) return true;
      if (pyramid.faces.some(triangle => bounds.intersectsTriangle(triangle))) return true;
    }
    return false;
  }

  function update(targets, focus, camera, dt) {
    count = 0;
    frustum.setFromProjectionMatrix(
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    );
    for (const { key, group, bounds } of targets) {
      if ((focus && key !== focus) || !group.visible) continue;
      group.updateWorldMatrix(true, false);
      world.copy(bounds).applyMatrix4(group.matrixWorld);
      if (frustum.intersectsBox(world)) addSightlines(world, camera.position);
    }
    const step = 1 - Math.exp(-12 * dt);
    for (const item of objects) {
      const target = blocksSightline(item.bounds) ? 0.12 : 1;
      if (item.opacity === target) continue;
      item.opacity += (target - item.opacity) * step;
      if (Math.abs(target - item.opacity) < 0.008) item.opacity = target;
      item.setOpacity(item.opacity);
    }
  }

  return { register, update };
}
