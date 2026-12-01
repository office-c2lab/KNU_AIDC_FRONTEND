export const CAMPUS_BLOCKS = [
  { x: -49, z: -9, width: 25, depth: 13, floors: 4, facing: 0, approach: 10, tone: '#81868a' },
  { x: 11, z: -40, width: 23, depth: 14, floors: 5, facing: 0, approach: -25, tone: '#908278' },
  {
    x: -12,
    z: 36,
    width: 24,
    depth: 14,
    floors: 4,
    facing: Math.PI,
    approach: 21,
    tone: '#827e79',
  },
  { x: 48, z: -1, width: 21, depth: 13, floors: 4, facing: 0, approach: 10, tone: '#838681' },
];

const FLOOR_HEIGHT = 2.85;

function makeSurface(THREE, width, height, anisotropy) {
  const surface = document.createElement('canvas');
  surface.width = Math.ceil(width * 36);
  surface.height = Math.ceil(height * 36);
  const paint = surface.getContext('2d');
  paint.scale(36, 36);
  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return { paint, texture };
}

function paintMasonry(ctx, width, height, color, random, variation = 0.15) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  for (let y = 0; y < height; y += 0.95) {
    for (let x = -0.2; x < width; x += 1.53) {
      ctx.fillStyle =
        random() > 0.52
          ? `rgba(233,218,197,${random() * variation})`
          : `rgba(25,31,38,${random() * variation})`;
      ctx.fillRect(x + 0.012, y + 0.012, 1.51, 0.93);
    }
    ctx.fillStyle = '#262d3830';
    ctx.fillRect(0, y, width, 0.025);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, '#1118275c');
  shade.addColorStop(0.12, '#11182700');
  shade.addColorStop(0.81, '#131a2600');
  shade.addColorStop(1, '#131a265e');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < width * height * 46; i++) {
    ctx.fillStyle = i % 3 ? '#211c221b' : '#d2c3b019';
    ctx.fillRect(random() * width, random() * height, 0.025 + random() * 0.075, 0.025);
  }
}

function paintWindow(paint, light, x, y, width, height, random) {
  paint.fillStyle = '#151c24';
  paint.fillRect(x - 0.09, y - 0.09, width + 0.18, height + 0.18);
  paint.fillStyle = '#a4a9a5';
  paint.fillRect(x - 0.12, y + height + 0.04, width + 0.24, 0.065);
  const panes = Math.ceil(width / 0.83);
  for (let i = 0; i < panes; i++) {
    const pane = width / panes;
    const left = x + i * pane;
    const lit = random() > 0.4;
    const glass = paint.createLinearGradient(left, y, left + pane * 0.25, y + height);
    glass.addColorStop(0, lit ? '#c8af85' : '#2f4557');
    glass.addColorStop(0.35, lit ? '#a69375' : '#23303e');
    glass.addColorStop(1, lit ? '#656057' : '#111e26');
    paint.fillStyle = glass;
    paint.fillRect(left, y, pane - 0.035, height);
    if (!lit) {
      paint.fillStyle = '#adc6cc20';
      paint.fillRect(left + pane * 0.68, y, pane * 0.21, height);
      continue;
    }
    paint.fillStyle = '#fff4d7';
    paint.fillRect(left + pane * 0.19, y + height * 0.14, pane * 0.56, 0.055);
    paint.fillStyle = '#4d453d';
    paint.fillRect(left + pane * 0.47, y + height * 0.61, pane * 0.29, height * 0.4);
    paint.fillStyle = '#ded0aa';
    paint.fillRect(left, y + height * 0.77, pane * 0.44, height * 0.07);
    light.fillStyle = random() > 0.5 ? '#f6cd96' : '#f1d7a4';
    light.fillRect(left + 0.01, y + 0.08, pane - 0.055, height - 0.1);
    light.fillStyle = '#533e38';
    light.fillRect(left + pane * 0.47, y + height * 0.61, pane * 0.29, height * 0.4);
    light.fillStyle = '#fff4d7';
    light.fillRect(left + pane * 0.19, y + height * 0.14, pane * 0.56, 0.055);
  }
}

function facade(THREE, width, floors, tone, front, anisotropy, random) {
  const height = floors * FLOOR_HEIGHT;
  const wall = makeSurface(THREE, width, height, anisotropy);
  const glow = makeSurface(THREE, width, height, anisotropy);
  glow.paint.fillStyle = 'black';
  glow.paint.fillRect(0, 0, width, height);
  paintMasonry(wall.paint, width, height, tone, random);
  for (let row = 0; row < floors; row++) {
    const y = row * FLOOR_HEIGHT + 0.91;
    wall.paint.fillStyle = '#24293736';
    wall.paint.fillRect(0, y - 0.21, width, 0.17);
    const count = Math.floor(width / 3.15);
    const bay = width / count;
    for (let col = 0; col < count; col++) {
      const x = (col + 0.17) * bay;
      const opening = bay * 0.76;
      if (front && Math.abs(x + opening / 2 - width / 2) < 2.55) continue;
      paintWindow(wall.paint, glow.paint, x, y, opening, 1.06, random);
    }
  }
  return new THREE.MeshStandardMaterial({
    map: wall.texture,
    emissive: 0xffffff,
    emissiveMap: glow.texture,
    emissiveIntensity: 1.02,
    roughness: 0.86,
    envMapIntensity: 0.25,
  });
}

export function createCampusBuildings({
  THREE,
  foundation,
  box,
  mat,
  random,
  anisotropy,
  cutaway,
}) {
  const fanGeometry = new THREE.CylinderGeometry(0.48, 0.48, 0.035, 16);
  for (const [index, { x, z, width, depth, floors, facing, tone }] of CAMPUS_BLOCKS.entries()) {
    const stone = mat(0x777c80, 0.08, 0.9);
    const trim = mat(0x525b60, 0.16, 0.71);
    const metal = mat(0x8d999f, 0.43, 0.57);
    const dark = mat(0x26323e, 0.26, 0.87);
    const glass = mat(0x476577, 0.58, 0.22, 0x233749, 0.36);
    const lobby = mat(0xa59b7d, 0.18, 0.43, 0xffcc89, 0.62);
    const lamp = mat(0xffefc7, 0, 0.55, 0xffce8c, 3.1);
    const block = new THREE.Group();
    block.position.set(x, -0.49, z);
    block.rotation.y = facing;
    foundation.add(block);
    const height = floors * FLOOR_HEIGHT;
    const equipmentZ = index % 2 ? -depth * 0.25 : depth * 0.09;
    const equipmentCount = index === 2 ? 5 : 3;
    const right = facade(THREE, depth, floors, tone, false, anisotropy, random);
    const left = facade(THREE, depth, floors, tone, false, anisotropy, random);
    const front = facade(THREE, width, floors, tone, true, anisotropy, random);
    const rear = facade(THREE, width, floors, tone, false, anisotropy, random);
    const roofSurface = makeSurface(THREE, width, depth, anisotropy);
    paintMasonry(roofSurface.paint, width, depth, '#424b58', random, 0.048);
    const roof = new THREE.MeshStandardMaterial({ map: roofSurface.texture, roughness: 0.94 });
    box(block, width, height, depth, 0, height / 2 + 0.04, 0, [
      right,
      left,
      roof,
      stone,
      front,
      rear,
    ]);
    for (const sign of [-1, 1]) {
      box(block, width + 0.22, 0.48, 0.21, 0, height + 0.22, (sign * depth) / 2, stone);
      box(block, 0.21, 0.48, depth, (sign * width) / 2, height + 0.22, 0, stone);
      box(block, width + 0.26, 0.08, 0.25, 0, height + 0.49, (sign * depth) / 2, trim);
      box(block, 0.25, 0.08, depth, (sign * width) / 2, height + 0.49, 0, trim);
    }
    const coreX = index % 2 ? width * 0.26 : -width * 0.26;
    box(block, 4.05, 1.72, 3.3, coreX, height + 0.88, -depth * 0.24, stone);
    box(block, 4.22, 0.09, 3.49, coreX, height + 1.78, -depth * 0.24, trim);
    box(block, 0.77, 0.32, 0.77, coreX + 0.9, height + 1.99, -depth * 0.24, metal);
    box(
      block,
      equipmentCount * 1.68 + 0.3,
      0.15,
      2.3,
      -coreX * 0.63,
      height + 0.12,
      equipmentZ,
      trim
    );
    for (let i = 0; i < equipmentCount; i++) {
      const dx = -coreX * 0.63 + (i - (equipmentCount - 1) / 2) * 1.68;
      box(block, 1.34, 0.78, 1.48, dx, height + 0.58, equipmentZ, metal);
      box(block, 1.1, 0.46, 0.035, dx, height + 0.58, equipmentZ + 0.755, dark);
      for (let louver = 0; louver < 4; louver++)
        box(
          block,
          1.11,
          0.034,
          0.045,
          dx,
          height + 0.41 + louver * 0.11,
          equipmentZ + 0.774,
          metal,
          {
            cast: false,
          }
        );
      const fan = new THREE.Mesh(fanGeometry, dark);
      fan.position.set(dx, height + 0.984, equipmentZ);
      block.add(fan);
      box(block, 0.69, 0.027, 0.08, dx, height + 1.01, equipmentZ, trim, { cast: false });
    }
    for (const offset of [-1.1, 1.1]) {
      const vent = new THREE.Mesh(fanGeometry, dark);
      vent.scale.set(0.38, 3.1, 0.38);
      vent.position.set(coreX + offset, height + 1.84, -depth * 0.24);
      block.add(vent);
    }
    const frontZ = depth / 2;
    // The protruding stair tower and its glazed lobby give the entrance its own volume.
    box(block, 4.45, height * 0.94, 0.48, 0, height * 0.5, frontZ + 0.19, glass);
    for (let level = 1; level < floors; level++) {
      box(block, 4.54, 0.12, 0.59, 0, level * FLOOR_HEIGHT, frontZ + 0.19, trim);
      box(block, 2.5, 0.043, 0.035, 0, level * FLOOR_HEIGHT + 1.96, frontZ + 0.444, lamp, {
        cast: false,
      });
    }
    for (const dx of [-2.29, 2.29])
      box(block, 0.24, height + 0.32, 0.63, dx, height / 2 + 0.16, frontZ + 0.2, stone);
    for (const dx of [-1.45, 0, 1.45])
      box(block, 0.077, height * 0.94, 0.12, dx, height * 0.5, frontZ + 0.46, trim);
    box(block, 5.7, 2.57, 0.16, 0, 1.63, frontZ + 0.53, lobby);
    for (const dx of [-2.64, -1.4, 0, 1.4, 2.64])
      box(block, 0.095, 2.57, 0.2, dx, 1.63, frontZ + 0.62, trim);
    box(block, 7.1, 0.23, 2.92, 0, 3.06, frontZ + 1.46, trim);
    for (const dx of [-3.14, 3.14]) box(block, 0.28, 2.68, 0.28, dx, 1.63, frontZ + 2.59, stone);
    for (const dx of [-2, 0, 2])
      box(block, 0.42, 0.065, 0.18, dx, 2.91, frontZ + 1.52, lamp, { cast: false });
    for (let step = 0; step < 4; step++)
      box(
        block,
        7.65,
        0.3 - step * 0.069,
        0.44,
        0,
        (0.3 - step * 0.069) / 2,
        frontZ + 2.59 + step * 0.39,
        stone
      );
    const surfaces = new Set();
    block.traverse(({ material }) => {
      if (Array.isArray(material)) material.forEach(item => surfaces.add(item));
      else if (material) surfaces.add(material);
    });
    cutaway.register(new THREE.Box3().setFromObject(block), opacity => {
      const fading = opacity < 1;
      block.renderOrder = fading ? 5 : 0;
      for (const surface of surfaces) {
        if (surface.transparent !== fading) {
          surface.transparent = fading;
          surface.needsUpdate = true;
        }
        surface.depthWrite = !fading;
        surface.opacity = opacity;
      }
    });
  }
}
