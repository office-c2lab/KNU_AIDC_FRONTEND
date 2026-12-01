// Normalized clump profiles let the same planting fit narrow borders and deep beds.
export function createFlowerBeds({ THREE, foundation, plants, random }) {
  const vertices = [];
  const colors = [];
  const color = new THREE.Color();
  function triangle(a, b, c, shade, brightness = 1) {
    vertices.push(...a, ...b, ...c);
    color.setHex(shade).multiplyScalar(brightness);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }

  for (const { kind, x, z, base, height, width } of plants) {
    const grass = kind === 'grass';
    const broad = kind === 'hosta';
    const leaves = grass ? 40 : broad ? 16 : 22;
    const phase = random() * Math.PI * 2;
    for (let i = 0; i < leaves; i++) {
      const angle = phase + i * 2.4;
      const dx = Math.cos(angle);
      const dz = Math.sin(angle);
      const reach = width * (0.22 + random() * 0.27);
      const halfBlade = width * (grass ? 0.014 : broad ? 0.071 : 0.037);
      const rise = height * (0.58 + random() * 0.42) * (grass || broad ? 1 : 0.52);
      const leaf = grass ? (i % 3 ? 0x929656 : 0xbdac75) : broad ? 0x779361 : 0x527353;
      const shade = 0.63 + random() * 0.52;
      const lift = grass ? 0.76 : 0.55;
      const foot = [x + dx * reach * 0.13, base, z + dz * reach * 0.13];
      let left = foot,
        right = foot,
        rib = foot;
      for (let step = 1; step <= 4; step++) {
        const t = step / 4;
        const distance = reach * (0.13 + 0.87 * t ** 1.35);
        const mx = x + dx * distance;
        const mz = z + dz * distance;
        const y = base + rise * (lift * t + 0.53 * Math.sin(Math.PI * t));
        const span = halfBlade * Math.sin(Math.PI * t) ** 0.7;
        const nextLeft = [mx - dz * span, y, mz + dx * span];
        const nextRight = [mx + dz * span, y, mz - dx * span];
        const nextRib = [mx, y + span * 0.33, mz];
        if (step > 1) {
          triangle(left, nextLeft, rib, leaf, shade);
          triangle(rib, nextRight, right, leaf, shade * 0.85);
        }
        if (step < 4) {
          triangle(nextLeft, nextRib, rib, leaf, shade);
          triangle(rib, nextRib, nextRight, leaf, shade * 0.85);
        }
        left = nextLeft;
        right = nextRight;
        rib = nextRib;
      }
    }

    if (grass || broad) continue;
    // Several whorls on each stem give the spikes a scalloped edge from above.
    const petal = kind === 'salvia' ? 0xaf89c9 : 0xe4d7b1;
    for (let i = 0; i < 16; i++) {
      const angle = phase + i * 2.4 + random() * 0.45;
      const reach = Math.sqrt((i + 0.5) / 16) * width * 0.35;
      const sx = x + Math.cos(angle) * reach;
      const sz = z + Math.sin(angle) * reach;
      const rise = height * (0.68 + random() * 0.32);
      const daisy = kind === 'ivory';
      const stem = [sx, base + rise * (daisy ? 0.95 : 0.67), sz];
      triangle(
        [sx - 0.011, base + rise * 0.2, sz],
        [sx + 0.011, base + rise * 0.2, sz],
        stem,
        0x87905d
      );
      if (daisy) {
        const radius = width * (0.044 + random() * 0.024);
        const point = (a, r, dy) => [sx + Math.cos(a) * r, stem[1] + dy, sz + Math.sin(a) * r];
        for (let j = 0; j < 8; j++) {
          const a = angle + (j * Math.PI) / 4;
          const inner = point(a, radius * 0.25, 0);
          triangle(inner, point(a - 0.28, radius * 0.87, 0.013), point(a, radius, 0.018), petal);
          triangle(inner, point(a, radius, 0.018), point(a + 0.28, radius * 0.87, 0.013), petal);
          triangle(
            inner,
            point(a + Math.PI / 4, radius * 0.25, 0),
            [sx, stem[1] + 0.012, sz],
            0xd9af56
          );
        }
        continue;
      }
      for (let tier = 0; tier < 4; tier++) {
        const y = stem[1] + tier * rise * 0.075;
        const radius = width * (0.055 - tier * 0.008);
        for (let j = 0; j < 5; j++) {
          const a = angle + j * Math.PI * 0.4 + tier;
          const b = a + Math.PI * 0.4;
          triangle(
            [sx, y, sz],
            [sx + Math.cos(a) * radius, y + rise * 0.085, sz + Math.sin(a) * radius],
            [sx + Math.cos(b) * radius, y + rise * 0.085, sz + Math.sin(b) * radius],
            petal,
            0.83 + j * 0.05
          );
        }
      }
    }
  }

  if (!vertices.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const bed = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.93,
    })
  );
  bed.receiveShadow = true;
  foundation.add(bed);
}
