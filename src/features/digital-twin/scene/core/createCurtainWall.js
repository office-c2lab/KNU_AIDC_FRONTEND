// Keep each elevation in its floor's cutaway group. Repeated aluminium profiles
// share an instanced mesh, while each glass run is a single, outward-facing sheet.
export function createCurtainWall({ THREE, shell, box, instanceBoxes, groundFloor }) {
  const frame = new THREE.MeshStandardMaterial({
    color: 0xa1a5a4,
    metalness: 0.81,
    roughness: 0.25,
  });
  const fascia = new THREE.MeshStandardMaterial({
    color: 0x353b40,
    metalness: 0.66,
    roughness: 0.39,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x98bac1,
    metalness: 0.55,
    roughness: 0.065,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 2.1,
    clearcoat: 1,
  });
  glass.forceSinglePass = true;
  glass.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float grazing = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
       diffuseColor.a += 0.48 * grazing;
       #include <opaque_fragment>`
    );
  };
  const lamp = new THREE.MeshBasicMaterial({ color: groundFloor ? 0xffdda4 : 0xe0f1ff });
  for (const [face, span, fixed, sideways] of [
    ['front', 23.88, 9.49, false],
    ['back', 23.88, -9.49, false],
    ['right', 18.98, 11.94, true],
    ['left', 18.98, -11.94, true],
  ]) {
    const parent = shell[face];
    const position = (along, y, inset = 0) => {
      const axis = fixed - Math.sign(fixed) * inset;
      return sideways ? [axis, y, along] : [along, y, axis];
    };
    const size = (length, height, depth) =>
      sideways ? [depth, height, length] : [length, height, depth];
    const beam = (length, height, depth, along, y, material, inset = 0) =>
      box(parent, ...size(length, height, depth), ...position(along, y, inset), material, {
        cast: false,
      });
    const entrance = groundFloor && face === 'front';
    const runs = entrance
      ? [
          [-span / 2, -8.6],
          [-5.9, span / 2],
        ]
      : [[-span / 2, span / 2]];
    const posts = [],
      fixtures = [];
    for (const [start, end] of runs) {
      const width = end - start,
        center = (start + end) / 2;
      const count = Math.max(1, Math.round(width / 2.3));
      for (let i = 0; i <= count; i++) posts.push(position(start + (width * i) / count, 2.34));
      for (let i = 0; i < count; i += 2)
        fixtures.push(position(start + (width * (i + 0.5)) / count, 3.97, 0.25));
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, 3.91), glass);
      pane.position.set(...position(center, 2.35, 0.02));
      pane.rotation.y = sideways ? (Math.sign(fixed) * Math.PI) / 2 : fixed < 0 ? Math.PI : 0;
      parent.add(pane);
      beam(width, 0.13, 0.22, center, 0.39, frame);
      beam(width, 0.035, 0.08, center, 3.49, frame);
    }
    instanceBoxes(parent, ...size(0.066, 3.99, 0.13), posts, frame);
    instanceBoxes(parent, ...size(1.65, 0.052, 0.12), fixtures, lamp);
    beam(span + 0.14, 0.19, 0.23, 0, 4.36, fascia);
    beam(span + 0.19, 0.055, 0.3, 0, 4.48, frame);
    beam(span + 0.14, 0.055, 0.26, 0, 4.24, frame);
  }
  return glass;
}
