import { CAMPUS_BLOCKS, createCampusBuildings } from './createCampusBuildings.js';
import { createFlowerBeds } from './createFlowerBeds.js';
import { createCampusTrees } from './createCampusTrees.js';

// The ground map uses campus coordinates so light pools, crossings and tree shadows
// stay registered to the actual entrance and street furniture from every angle.
export function createCampusLandscape({
  THREE,
  foundation,
  box,
  mat,
  random,
  anisotropy,
  onFoliageLoaded,
  cutaway,
}) {
  const asphalt = '#343b48';
  const meadow = '#263420';
  // Keep the baked campus maps at their original world scale as the terrain grows.
  const siteSize = 180;
  const terrainSize = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  const resolution = canvas.width / siteSize;
  ctx.setTransform(resolution, 0, 0, resolution, canvas.width / 2, canvas.height / 2);
  const fill = (x, z, w, d, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, z, w, d);
  };
  fill(-90, -90, siteSize, siteSize, meadow);
  const rounded = (x, z, w, d, radius, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, z, w, d, radius);
    ctx.fill();
  };
  const roads = [];
  const pavedAreas = [];
  function road(x, z, w, d) {
    roads.push([x, z, w, d]);
    fill(x, z, w, d, asphalt);
  }
  // Two connecting streets and a continuous service loop around both annexes.
  road(-90, 12, 180, 7.5);
  road(-90, -23.5, 180, 7.5);
  // The service loop surrounds a paved island with dedicated planting beds.
  pavedAreas.push([-33, -23.5, 66, 43]);
  roads.push([-33, -16, 7.5, 28], [25.5, -16, 7.5, 28]);
  rounded(-33, -23.5, 66, 43, 5, asphalt);
  rounded(-25.7, -15.9, 51.4, 27.9, 2.5, '#d0d1c7');
  rounded(-25.46, -15.66, 50.92, 27.42, 2.3, '#9e9e95');
  ctx.save();
  ctx.clip();
  for (let x = -26; x < 26; x += 1.6) fill(x, -16, 0.033, 28, '#7c817d');
  for (let z = -16; z < 13; z += 1.1) fill(-26, z, 52, 0.034, '#7c817d');
  ctx.restore();
  ctx.lineWidth = 0.09;
  ctx.strokeStyle = '#d9aa59';
  ctx.beginPath();
  ctx.roundRect(-26.06, -16.26, 52.12, 28.62, 2.8);
  ctx.stroke();
  for (let x = -88; x < 90; x += 5) {
    if (Math.abs(x + 7.25) > 4 && Math.abs(Math.abs(x) - 29) > 5) {
      fill(x, 15.7, 2.4, 0.09, '#cab278');
    }
    if (Math.abs(Math.abs(x) - 29) > 5) fill(x, -19.8, 2.4, 0.09, '#cab278');
  }
  for (const x of [-29.35, 29.35])
    for (let z = -15; z < 13; z += 5) fill(x, z, 0.09, 2.25, '#cab278');
  for (let i = 0; i < 10; i++) fill(-8.65, 12.8 + i * 0.63, 2.8, 0.31, '#eeece2');

  // A curb and a grid of individual pavers follow the edge of each sidewalk.
  function pave(x, z, w, d) {
    pavedAreas.push([x, z, w, d]);
    fill(x, z, w, d, '#89857f');
    for (let dz = 0; dz < d; dz += 0.69) {
      for (let dx = 0; dx < w; dx += 0.91) {
        const tone = 128 + Math.floor(random() * 19);
        fill(
          x + dx,
          z + dz,
          Math.min(w - dx, 0.886),
          Math.min(d - dz, 0.665),
          `rgb(${tone + 4},${tone + 4},${tone + 3})`
        );
      }
    }
  }
  const streetGaps = [
    [-90, -33],
    [-25.5, 25.5],
    [33, 90],
  ];
  for (const [z, edge] of [
    [-23.5, -25.5],
    [-16, -16],
    [12, 10],
    [19.5, 19.5],
  ]) {
    for (const [from, to] of streetGaps) {
      pave(from, edge, to - from, 2);
      fill(from, z - 0.033, to - from, 0.065, '#c2b098');
    }
  }
  for (const x of [-33, 25.5]) {
    for (const [start, length] of [
      [-90, 66.5],
      [19.5, 70.5],
    ]) {
      road(x, start, 7.5, length);
      pave(x - 1.8, start, 1.8, length);
      pave(x + 7.5, start, 1.8, length);
      for (const edge of [x + 0.3, x + 7.1]) fill(edge, start, 0.074, length, '#b9a485');
      for (let z = start + 3; z < start + length - 3; z += 5)
        fill(x + 3.7, z, 0.09, 2.4, '#d4d5cd');
    }
  }
  for (const [x, z] of [
    [-37, 12],
    [36.3, 12],
    [17.5, -23.5],
  ]) {
    for (let i = 0; i < 10; i++) fill(x, z + 0.85 + i * 0.63, 2.2, 0.27, '#c4c4bc');
  }
  for (const { x, z, width, depth, facing, approach } of CAMPUS_BLOCKS) {
    pave(x - width / 2 - 1.55, z - depth / 2 - 1.6, width + 3.1, depth + 3.2);
    const direction = Math.cos(facing);
    const entrance = z + direction * (depth / 2 + 1.35);
    pave(x - 4.1, Math.min(entrance, approach), 8.2, Math.abs(approach - entrance));
    for (const dx of [-6.5, 6.5]) {
      const bedZ = z + direction * (depth / 2 + 2.7);
      rounded(x + dx - 2.1, bedZ - 0.9, 4.2, 1.8, 0.46, '#8e8c81');
      rounded(x + dx - 1.96, bedZ - 0.76, 3.92, 1.52, 0.38, '#3c3628');
    }
  }

  // Store fixture irradiance independently of the pavement color. Road markings
  // and tile joints remain visible through both the white and amber light pools.
  const spillCanvas = document.createElement('canvas');
  spillCanvas.width = spillCanvas.height = 1024;
  const spill = spillCanvas.getContext('2d');
  spill.fillStyle = 'black';
  spill.fillRect(0, 0, 1024, 1024);
  spill.setTransform(1024 / siteSize, 0, 0, 1024 / siteSize, 512, 512);
  spill.globalCompositeOperation = 'lighter';
  function pool(context, x, z, rx, rz, stops) {
    context.save();
    context.translate(x, z);
    context.scale(rx, rz);
    const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);
    context.fillStyle = gradient;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }
  const lamplight = [
    [0, '#ffdeb0df'],
    [0.22, '#f1be8478'],
    [0.58, '#dfa35d38'],
    [1, '#c2864c00'],
  ];
  const poles = [
    [-22, 11.3],
    [7, 11.3],
    [24.8, 3],
    [22, -15],
    [-7, -15],
    [-24.8, -8],
    ...[-62, -40, -21, 2, 16, 38, 58, 72].flatMap(x => [
      [x, -24.7],
      [x, 20.7],
    ]),
    ...[-46, 39, 57].flatMap(z => [
      [-35, z],
      [35, z],
    ]),
  ];
  const steel = mat(0x575c60, 0.76, 0.33);
  const lamp = mat(0xffe9c8, 0.08, 0.4, 0xffcb87, 4);
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 64;
  const glowCtx = glowCanvas.getContext('2d');
  const glow = glowCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, '#fff3d8');
  glow.addColorStop(0.12, '#ffe2afae');
  glow.addColorStop(0.34, '#ffd19a38');
  glow.addColorStop(1, '#ffc17a00');
  glowCtx.fillStyle = glow;
  glowCtx.fillRect(0, 0, 64, 64);
  const glowMap = new THREE.CanvasTexture(glowCanvas);
  glowMap.colorSpace = THREE.SRGBColorSpace;
  const halo = new THREE.SpriteMaterial({
    map: glowMap,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (const [x, z] of poles) {
    const direction = z < -12 ? -1 : 1;
    pool(spill, x, z + direction * 1.3, 5.7, 6.4, lamplight);
    pool(spill, x, z + direction * 2.4, 0.8, 3.8, lamplight);
    box(foundation, 0.21, 0.3, 0.21, x, -0.28, z, steel);
    box(foundation, 0.073, 3.8, 0.073, x, 1.57, z, steel);
    box(foundation, 0.13, 0.09, 0.84, x, 3.48, z + direction * 0.36, steel);
    box(foundation, 0.18, 0.06, 0.44, x, 3.46, z + direction * 0.57, lamp);
    const glowSprite = new THREE.Sprite(halo);
    glowSprite.position.set(x, 3.51, z + direction * 0.6);
    glowSprite.scale.setScalar(1.52);
    foundation.add(glowSprite);
  }
  for (const { x, z, depth, facing } of CAMPUS_BLOCKS) {
    const entrance = z + Math.cos(facing) * (depth / 2 + 2.7);
    pool(spill, x, entrance, 5.3, 4.25, lamplight);
  }
  pool(spill, -7.25, 10.8, 5, 5.8, lamplight);
  for (let x = -11; x < 12; x += 2.35) {
    pool(spill, x, 10.1, 2.4, 4.5, [
      [0, '#c4dfdd73'],
      [1, '#a8d0d000'],
    ]);
  }

  // The service yard has its own work lights along the equipment pad.
  for (const x of [14.2, 21.8]) {
    pool(spill, x, 2.9, 3.8, 3.4, lamplight);
    box(foundation, 0.16, 0.65, 0.16, x, 0.32, 2.88, steel);
    box(foundation, 0.14, 0.12, 0.14, x, 0.66, 2.88, lamp);
  }
  const yardLight = new THREE.PointLight(0xffdfb6, 90, 11);
  yardLight.position.set(21.8, 1.0, 2.88);
  foundation.add(yardLight);

  const trees = [];
  const bedPlants = [];
  function addPlant(plant, inBed = false) {
    // Reserve space for the crown as well as the trunk. Keep the planting beds
    // on the plazas, but apply the road clearance to their shrubs too.
    const { x, z, width } = plant;
    const radius = width * 0.84;
    const overlaps = ([left, top, w, d]) => {
      const dx = x - Math.max(left, Math.min(x, left + w));
      const dz = z - Math.max(top, Math.min(z, top + d));
      return dx * dx + dz * dz <= radius * radius;
    };
    if (roads.some(overlaps) || (!inBed && pavedAreas.some(overlaps))) return;
    if (inBed) bedPlants.push(plant);
    else trees.push(plant);
  }
  function addTree(x, z, height) {
    addPlant({ x, z, height, width: height * (0.7 + random() * 0.22) });
  }
  // Individual street trees frame the buildings; looser groves fill the outskirts.
  for (const side of [-1, 1]) {
    for (let i = -9; i <= 9; i++) {
      const x = i * 7.2 + (random() - 0.5) * 1.5;
      addTree(x, side < 0 ? -30.5 : 27.6, 5.4 + random() * 2.3);
    }
    for (let row = 0; row < 3; row++)
      for (let i = -10; i <= 10; i++)
        addTree(i * 7.5 + random() * 3, side * (49 + row * 9 + random() * 3), 7 + random() * 4);
    for (let i = -9; i <= 9; i++) {
      const z = i * 7 + random() * 2;
      addTree(side * 41, z, 5.6 + random() * 2.5);
      addTree(side * (65 + random() * 8), z, 7 + random() * 4);
    }
  }
  for (let i = 0; i < 490; i++) {
    const x = (random() - 0.5) * 152;
    const z = (random() - 0.5) * 142;
    if (Math.abs(x) < 38 && Math.abs(z) < 29) continue;
    if (trees.some(tree => Math.hypot(tree.x - x, tree.z - z) < 3.9)) continue;
    addTree(x, z, 5.4 + random() * 4.9);
  }
  const beds = [
    [-18, 9.5, 10.6, 1.1],
    [18.7, 8.7, 11.4, 2.5],
    [0, -12.6, 23.5, 1.85],
  ];
  const curb = mat(0x9da096, 0.06, 0.83);

  // Drifts of related plants read as planted borders even from the overview.
  const borderMixes = [
    ['hosta', 'ivory', 'grass', 'hosta'],
    ['salvia', 'grass', 'ivory', 'salvia', 'hosta'],
    ['grass', 'hosta', 'salvia', 'ivory', 'hosta', 'grass', 'ivory'],
  ];
  const plantHeight = { grass: 1.14, hosta: 0.47, salvia: 0.84, ivory: 0.71 };
  function plantBorder(x, z, width, depth, base, mix) {
    const rows = depth > 1.7 ? 2 : 1;
    const count = Math.max(3, Math.round(width / 0.93));
    const spacing = (width - 0.24) / count;
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < count; i++) {
        const section = Math.floor(((i + 0.5) / count) * mix.length);
        const kind = mix[(section + row) % mix.length];
        const size = Math.min(depth / rows - 0.22, spacing * 1.2) * (0.86 + random() * 0.14);
        const offset = i > 0 && i < count - 1 ? (row - 0.4) * 0.34 + (random() - 0.5) * 0.19 : 0;
        addPlant(
          {
            kind,
            base,
            x: x - width / 2 + 0.12 + (i + 0.5 + offset) * spacing,
            z: z + ((row + 0.5) / rows - 0.5) * depth + Math.sin(i * 0.81) * 0.07,
            height: plantHeight[kind] * (0.82 + random() * 0.25),
            width: size,
          },
          true
        );
      }
    }
  }
  for (const [index, [x, z, width, depth]] of beds.entries()) {
    box(foundation, width, 0.24, depth, x, -0.39, z, curb);
    const firstPlant = bedPlants.length;
    plantBorder(x, z, width, depth, -0.2475, borderMixes[index]);
    const mulch = document.createElement('canvas');
    const w = width - 0.18,
      d = depth - 0.18;
    mulch.width = Math.ceil(w * 60);
    mulch.height = Math.ceil(d * 60);
    const soil = mulch.getContext('2d');
    soil.scale(mulch.width / w, mulch.height / d);
    soil.fillStyle = '#443a2e';
    soil.fillRect(0, 0, w, d);
    for (let chip = 0; chip < w * d * 250; chip++) {
      soil.fillStyle = chip % 3 ? '#302a2399' : '#77624ca0';
      soil.fillRect(random() * w, random() * d, 0.025 + random() * 0.07, 0.02 + random() * 0.027);
    }
    for (const plant of bedPlants.slice(firstPlant)) {
      const r = plant.width * 0.55;
      pool(soil, plant.x - x + w / 2, plant.z - z + d / 2, r, r, [
        [0, '#131b12ca'],
        [1, '#17190e00'],
      ]);
    }
    const earth = mat(0xffffff, 0, 0.97);
    earth.map = new THREE.CanvasTexture(mulch);
    earth.map.colorSpace = THREE.SRGBColorSpace;
    earth.map.anisotropy = anisotropy;
    box(foundation, w, 0.025, d, x, -0.26, z, earth);
  }
  for (const [index, { x, z, depth, facing }] of CAMPUS_BLOCKS.entries()) {
    const bedZ = z + Math.cos(facing) * (depth / 2 + 2.7);
    for (const dx of [-6.5, 6.5]) {
      plantBorder(x + dx, bedZ, 3.92, 1.52, -0.49, borderMixes[index % borderMixes.length]);
    }
  }
  for (const { x, z, width, height } of trees) {
    if (height <= 2) continue;
    pool(ctx, x + width * 0.23, z - width * 0.18, width * 0.96, width * 0.66, [
      [0, '#0d1810c5'],
      [0.4, '#0e1b12a9'],
      [1, '#10190f00'],
    ]);
  }

  // Penumbra beneath the podium extends a short distance onto the pavement.
  ctx.save();
  ctx.shadowColor = 'rgba(16,19,20,0.6)';
  ctx.shadowBlur = 11;
  for (const [x, z, w, d] of [
    [-12.75, -10.95, 25.5, 21.9],
    [-23.45, -7.95, 10.9, 15.9],
    [12.55, -8.97, 10.9, 11.95],
  ])
    fill(x, z, w, d, '#383d3f');
  ctx.restore();
  ctx.save();
  ctx.shadowColor = '#060b12c4';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = 9;
  ctx.shadowOffsetY = -5;
  for (const { x, z, width, depth } of CAMPUS_BLOCKS)
    fill(x - width / 2, z - depth / 2, width, depth, '#272a2b');
  ctx.restore();
  // Fine aggregate breaks up the asphalt and paving between the light pools.
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (random() - 0.5) * 13;
    for (let c = 0; c < 3; c++) pixels.data[i + c] += grain;
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  // Break up road highlights with patches of finer and coarser aggregate.
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = roughCanvas.height = 256;
  const rough = roughCanvas.getContext('2d');
  rough.fillStyle = '#bcbcbc';
  rough.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const x = random() * 256;
    const y = random() * 256;
    const radius = 4 + random() * 24;
    // Wrap the brush at the texture boundary to keep the patches seamless.
    for (const dx of [-256, 0, 256])
      for (const dy of [-256, 0, 256]) {
        const gradient = rough.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, radius);
        gradient.addColorStop(0, i % 3 ? '#3a3a3a65' : '#ffffff70');
        gradient.addColorStop(1, '#88888800');
        rough.fillStyle = gradient;
        rough.fillRect(x + dx - radius, y + dy - radius, 2 * radius, 2 * radius);
      }
  }
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(12, 12);
  const lightMap = new THREE.CanvasTexture(spillCanvas);
  lightMap.colorSpace = THREE.SRGBColorSpace;
  lightMap.anisotropy = anisotropy;
  const groundGeometry = new THREE.PlaneGeometry(terrainSize, terrainSize);
  const uv = groundGeometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(
      i,
      0.5 + ((uv.getX(i) - 0.5) * terrainSize) / siteSize,
      0.5 + ((uv.getY(i) - 0.5) * terrainSize) / siteSize
    );
  }
  const groundMaterial = new THREE.MeshStandardMaterial({
    map,
    roughnessMap,
    lightMap,
    lightMapIntensity: 20,
    roughness: 0.65,
    metalness: 0.02,
    envMapIntensity: 0.18,
  });
  groundMaterial.onBeforeCompile = shader => {
    shader.uniforms.meadowColor = { value: new THREE.Color(0x18272f) };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_pars_fragment>',
        '#include <map_pars_fragment>\nuniform vec3 meadowColor;'
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 groundPosition = (vMapUv - 0.5) * ${siteSize.toFixed(1)};
        float terrainBlend = smoothstep(72.0, 88.0, max(abs(groundPosition.x), abs(groundPosition.y)));
        float fieldMask = texture2D(roughnessMap, vMapUv * 3.6).g;
        float surfaceDetail = texture2D(roughnessMap, vRoughnessMapUv).g;
        vec3 terrain = meadowColor * (0.32 + fieldMask * 0.66 + surfaceDetail * 0.18);
        float campusGrass = smoothstep(
          0.002, 0.007, diffuseColor.g - max(diffuseColor.r, diffuseColor.b)
        );
        float grass = mix(campusGrass, 1.0, terrainBlend);
        diffuseColor.rgb *= mix(0.84 + surfaceDetail * 0.23, 0.59 + fieldMask * 0.62 + surfaceDetail * 0.18, campusGrass);
        diffuseColor.rgb = mix(diffuseColor.rgb, terrain, terrainBlend);`
      )
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight -= totalSpecular * grass * 0.94;\n#include <opaque_fragment>'
      );
  };
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.49;
  ground.receiveShadow = true;
  foundation.add(ground);

  for (const [x, z] of [
    [-25, 28],
    [15, 28],
    [-36, -30],
    [35, -30],
    [-38, 26],
    [38, 27],
  ]) {
    for (let i = 0; i < 7; i++) {
      const angle = random() * Math.PI * 2;
      const spread = random() * 3.1;
      const height = 0.38 + random() * 0.82;
      addPlant({
        x: x + Math.cos(angle) * spread,
        z: z + Math.sin(angle) * spread,
        height,
        width: height * 1.55,
      });
    }
  }

  const plinth = mat(0x91968f, 0.14, 0.67);
  for (const [x, z, width, depth] of [
    [0, 0, 25.5, 21.9],
    [-18, 0, 10.9, 15.9],
    [18, -3, 10.9, 11.95],
  ]) {
    box(foundation, width, 0.46, depth, x, -0.24, z, plinth);
  }

  createCampusBuildings({ THREE, foundation, box, mat, random, anisotropy, cutaway });
  createFlowerBeds({ THREE, foundation, plants: bedPlants, random });
  return createCampusTrees({ THREE, foundation, trees, poles, random, onFoliageLoaded, cutaway });
}
