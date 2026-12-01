import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Each crown has overlapping clusters with real depth. The leaf texture supplies
// the small leaf silhouettes without building a mesh for every leaf in the grove.
function makeLeafTexture(THREE, random) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tufts = [
    [124, 128, 84],
    [76, 84, 55],
    [165, 73, 51],
    [171, 153, 59],
    [84, 172, 55],
  ];
  for (const [x, y, radius] of tufts) {
    for (let i = 0; i < 980; i++) {
      const angle = random() * 2 * Math.PI;
      const distance = Math.sqrt(random()) * radius;
      const leafX = x + Math.cos(angle) * distance;
      const leafY = y + Math.sin(angle) * distance * 0.86;
      const ridge = Math.sin(leafX * 0.12 + leafY * 0.055) * Math.cos(leafY * 0.13);
      const brightness = 13 + random() * 17 + (1 - leafY / 256) * 14 + ridge * 9;
      ctx.fillStyle = `hsl(${72 + random() * 34}, ${26 + random() * 21}%, ${brightness}%)`;
      ctx.beginPath();
      ctx.ellipse(leafX, leafY, 1.2 + random() * 3.4, 0.66 + random() * 1.6, angle, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createCampusTrees({ THREE, foundation, trees, poles, random }) {
  const leaves = new THREE.MeshStandardMaterial({
    map: makeLeafTexture(THREE, random),
    alphaTest: 0.47,
    side: THREE.DoubleSide,
    roughness: 0.93,
    envMapIntensity: 0.23,
  });
  const bark = new THREE.MeshStandardMaterial({ color: 0x675542, roughness: 0.94 });
  const branchGeometry = new THREE.CylinderGeometry(0.31, 1, 1, 6);
  const boards = [];
  const branches = [];
  const up = new THREE.Vector3(0, 1, 0);
  const pose = new THREE.Object3D();
  const delta = new THREE.Vector3();
  const tint = new THREE.Color();
  const variants = [];

  // Cluster planes are fixed in the scene so the crown reads from above and during orbit.
  for (let i = 0; i < 3; i++) {
    const patches = [];
    for (let j = 0; j < 4; j++) {
      const patch = new THREE.PlaneGeometry(1, 0.86);
      patch.rotateX(j === 3 ? Math.PI / 2.35 : j % 2 ? -0.26 : 0.39);
      patch.rotateY((j * Math.PI) / 3 + i * 0.2);
      patch.translate(0, j === 3 ? -0.1 : 0, 0);
      patches.push(patch);
    }
    variants.push(mergeGeometries(patches));
    patches.forEach(patch => patch.dispose());
    boards.push([]);
  }

  function branch(start, end, radius) {
    delta.subVectors(end, start);
    pose.position.copy(start).lerp(end, 0.5);
    pose.quaternion.setFromUnitVectors(up, delta.clone().normalize());
    pose.scale.set(radius, delta.length(), radius);
    pose.updateMatrix();
    branches.push(pose.matrix.clone());
  }

  for (const { x, z, height, width, base = -0.49 } of trees) {
    const mature = height > 2;
    const phase = random() * Math.PI * 2;
    const lamp = Math.min(...poles.map(([px, pz]) => Math.hypot(x - px, z - pz)));
    const glow = Math.max(0, 1 - lamp / 9);
    const tone = 0.43 + random() * 0.12 + glow * 0.12;
    const fork = new THREE.Vector3(x, base + height * 0.39, z);
    if (mature) {
      branch(
        new THREE.Vector3(x, base, z),
        new THREE.Vector3(x + 0.18, base + height * 0.79, z),
        height * 0.026
      );
    }
    const clusters = mature ? 12 : 4;
    for (let i = 0; i < clusters; i++) {
      const angle = phase + i * 2.4;
      const top = i < 2 && mature;
      const radius = width * (top ? 0.12 : 0.12 + random() * 0.24);
      const level = mature ? (top ? 0.83 : 0.51 + random() * 0.27) : 0.46 + random() * 0.18;
      const end = new THREE.Vector3(
        x + Math.cos(angle) * radius,
        base + height * level,
        z + Math.sin(angle) * radius
      );
      if (mature && i >= 2 && i % 2 === 0) branch(fork, end, height * (0.008 + random() * 0.008));
      pose.position.copy(end);
      pose.rotation.set((random() - 0.5) * 0.48, angle, (random() - 0.5) * 0.38);
      const size = width * (0.47 + random() * 0.15);
      pose.scale.set(size, size * (mature ? 0.98 : 0.68), size);
      pose.updateMatrix();
      tint.setHSL(
        0.18 - glow * 0.055 + random() * 0.05,
        0.1 + random() * 0.16,
        tone + (top ? 0.19 : random() * 0.13),
        THREE.SRGBColorSpace
      );
      boards[i % variants.length].push([pose.matrix.clone(), tint.clone().multiplyScalar(2.0)]);
    }
  }

  const wood = new THREE.InstancedMesh(branchGeometry, bark, branches.length);
  branches.forEach((matrix, index) => wood.setMatrixAt(index, matrix));
  foundation.add(wood);
  variants.forEach((geometry, i) => {
    const grove = new THREE.InstancedMesh(geometry, leaves, boards[i].length);
    boards[i].forEach(([matrix, color], index) => {
      grove.setMatrixAt(index, matrix);
      grove.setColorAt(index, color);
    });
    grove.receiveShadow = true;
    foundation.add(grove);
  });
}
