export function createCampusTrees({
  THREE,
  foundation,
  trees,
  poles,
  random,
  onFoliageLoaded,
  cutaway,
}) {
  const foliage = new THREE.TextureLoader().load(
    '/digital-twin/assets/landscape/zelkova.webp',
    () => {
      stand.visible = true;
      faded.visible = true;
      onFoliageLoaded();
    },
    undefined,
    onFoliageLoaded
  );
  foliage.colorSpace = THREE.SRGBColorSpace;
  const leaf = new THREE.MeshBasicMaterial({
    map: foliage,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
  });
  const geometry = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const stand = new THREE.InstancedMesh(geometry, leaf, trees.length);
  // Each tree occupies exactly one batch. Opaque trees keep normal depth sorting.
  const fadedGeometry = geometry.clone();
  const coverage = new THREE.InstancedBufferAttribute(new Float32Array(trees.length), 1);
  fadedGeometry.setAttribute('treeOpacity', coverage);
  const translucent = leaf.clone();
  translucent.transparent = true;
  translucent.depthWrite = false;
  translucent.onBeforeCompile = shader => {
    shader.vertexShader =
      'attribute float treeOpacity; varying float vTreeOpacity;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vTreeOpacity = treeOpacity;'
      );
    shader.fragmentShader =
      'varying float vTreeOpacity;\n' +
      shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        '#include <alphatest_fragment>\n diffuseColor.a *= vTreeOpacity;'
      );
  };
  const faded = new THREE.InstancedMesh(fadedGeometry, translucent, trees.length);
  faded.frustumCulled = false;
  faded.visible = false;
  faded.renderOrder = 5;
  faded.count = 0;
  foundation.add(faded);
  const opacities = new Float32Array(trees.length).fill(1);
  const colors = [];
  let dirty = true;
  const pose = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < trees.length; i++) {
    const tree = trees[i];
    const nearestLamp = Math.min(...poles.map(([x, z]) => Math.hypot(tree.x - x, tree.z - z)));
    const spillAtTree = Math.max(0, 1 - nearestLamp / 21);
    tint.setHSL(
      0.26 + random() * 0.04,
      0.08 + random() * 0.1,
      0.32 + random() * 0.18 + spillAtTree * 0.25,
      THREE.SRGBColorSpace
    );
    colors.push(tint.clone());
    const radius = tree.width * 0.43;
    const bounds = new THREE.Box3(
      new THREE.Vector3(tree.x - radius, -0.48, tree.z - radius),
      new THREE.Vector3(tree.x + radius, tree.height - 0.48, tree.z + radius)
    );
    cutaway.register(bounds, opacity => {
      opacities[i] = opacity;
      dirty = true;
    });
  }
  stand.visible = false;
  stand.frustumCulled = false;
  foundation.add(stand);
  let lastYaw = Infinity;
  let lastPitch = Infinity;
  function faceCamera(camera) {
    const yaw = Math.atan2(camera.matrixWorld.elements[8], camera.matrixWorld.elements[10]);
    const pitch = Math.asin(THREE.MathUtils.clamp(camera.matrixWorld.elements[9], -1, 1));
    if (!dirty && Math.abs(lastYaw - yaw) < 0.003 && Math.abs(lastPitch - pitch) < 0.01) return;
    lastPitch = pitch;
    lastYaw = yaw;
    pose.rotation.set(-Math.max(0, pitch - 0.45) * 0.65, yaw, 0, 'YXZ');
    stand.count = faded.count = 0;
    dirty = false;
    trees.forEach(({ x, z, width, height }, index) => {
      pose.position.set(x, -0.48, z);
      pose.scale.set(width, height, 1);
      pose.updateMatrix();
      const batch = opacities[index] < 1 ? faded : stand;
      const slot = batch.count++;
      batch.setMatrixAt(slot, pose.matrix);
      batch.setColorAt(slot, colors[index]);
      if (batch === faded) coverage.setX(slot, opacities[index]);
    });
    for (const batch of [stand, faded]) {
      if (!batch.count) continue;
      batch.instanceMatrix.needsUpdate = true;
      batch.instanceColor.needsUpdate = true;
    }
    coverage.needsUpdate = true;
  }
  return faceCamera;
}
