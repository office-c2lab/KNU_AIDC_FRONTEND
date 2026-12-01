// The cabinet bases and partitions are stationary in floor coordinates. Bake their
// contact shadows once so they follow the floor in section and exploded views.
export function bakeFloorOcclusion(THREE, floor, assets) {
  const surface = floor.getObjectByName(floor.userData.floorKey + ' / SURFACE');
  const { width, height: depth } = surface.geometry.parameters;
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = Math.round((640 * depth) / width);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const scale = canvas.width / width;
  ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  ctx.shadowColor = '#111111';
  ctx.shadowBlur = scale * 0.48;
  ctx.fillStyle = '#383838';
  const bounds = new THREE.Box3();
  floor.updateWorldMatrix(true, true);
  for (const asset of assets) {
    if (asset.floor !== floor.userData.floorKey) continue;
    bounds.setFromObject(asset.root);
    if (bounds.isEmpty() || bounds.min.y > floor.position.y + 0.9) continue;
    const w = bounds.max.x - bounds.min.x;
    const d = bounds.max.z - bounds.min.z;
    ctx.fillRect(bounds.min.x + w * 0.05, bounds.min.z + d * 0.05, w * 0.9, d * 0.9);
  }
  const occlusion = new THREE.CanvasTexture(canvas);
  // aoMap and the repeating tile map use the same UVs with independent transforms.
  surface.material.aoMap = occlusion;
  surface.material.aoMapIntensity = 0.92;
}
