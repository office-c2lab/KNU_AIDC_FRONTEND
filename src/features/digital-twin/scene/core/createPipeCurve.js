import * as THREE from 'three';

// Straight runs joined by rounded elbows. A spline through the same points bows between
// them, which makes rigid pipe and conduit look like a loose hose.
export function createPipeCurve(points, bendRadius = 0.2) {
  const vertices = points.map(point => new THREE.Vector3(...point));
  const path = new THREE.CurvePath();
  let start = vertices[0];
  for (let i = 1; i < vertices.length - 1; i++) {
    const corner = vertices[i];
    const incoming = vertices[i - 1].clone().sub(corner);
    const outgoing = vertices[i + 1].clone().sub(corner);
    const radius = Math.min(bendRadius, incoming.length() / 2, outgoing.length() / 2);
    const entry = corner.clone().addScaledVector(incoming.normalize(), radius);
    const exit = corner.clone().addScaledVector(outgoing.normalize(), radius);
    if (start.distanceTo(entry) > 1e-4) path.add(new THREE.LineCurve3(start, entry));
    path.add(new THREE.QuadraticBezierCurve3(entry, corner, exit));
    start = exit;
  }
  const end = vertices[vertices.length - 1];
  if (start.distanceTo(end) > 1e-4) path.add(new THREE.LineCurve3(start, end));
  return path;
}
