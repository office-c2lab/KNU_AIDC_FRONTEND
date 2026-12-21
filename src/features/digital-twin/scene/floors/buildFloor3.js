export function buildFloor3(context) {
  const {
    THREE,
    f3,
    area,
    glassPartitionWithGap,
    multiDoorPartition,
    raisedAisle,
    rack,
    crac,
    cdu,
    coolingCircuit,
    flange,
    box,
    engineeringMats,
    tubeCylinder,
    cableTray,
    floorDecal,
    shortText,
  } = context;
  // 3F: separation between air-cooled GPU, liquid GPU and the CDU service lane.
  area(f3, 'AIR GPU', -5.35, 0, 11.35, 16.55, 0x34385d);
  area(f3, 'LIQUID GPU', 4.42, 0, 7.15, 16.55, 0x244b60);
  area(f3, 'CDU MAINTENANCE', 9.67, 0, 2.95, 16.55, 0x1f5462);
  // Hall-to-hall access and a lockable CDU service bay, both with clear openings.
  glassPartitionWithGap(f3, -9.12, 7.68, 0.77, 0.55, 2.06, 'v', 'glass', 'GPU ZONE ACCESS');
  glassPartitionWithGap(f3, -9.12, 7.68, 8.12, 0.48, 1.94, 'v', 'solid', 'CDU AUTHORIZED');
  // Each technical zone is reached from a shared 1.7 m front service gallery.
  // All three doors lead into empty inspection space, not into GPU racks or the CDU housing.
  multiDoorPartition(
    f3,
    -11.2,
    11.2,
    7.68,
    [
      { pos: -6.12, width: 2.04, label: 'AIR GPU ENTRY' },
      { pos: 4.4, width: 2.04, label: 'LIQUID GPU ENTRY' },
      { pos: 9.58, width: 1.74, label: 'CDU SERVICE ENTRY' },
    ],
    'h',
    'glass'
  );
  for (const [x, w] of [
    [-6.3, 9.4],
    [4.55, 6.15],
  ]) {
    raisedAisle(f3, x, -2.33, w, 1.3, 0x8d90f5);
    raisedAisle(f3, x, 6.13, w, 1.38, 0x63d4e7);
  }
  const liquidRackX = 4.52;
  const cduX = 9.6;
  const liquidRowZ = -4.1;
  rack(f3, 'GPU-01', -8.25, -4.15, true);
  rack(f3, 'GPU-03', -4.35, -4.15, true);
  rack(f3, 'LIQ-GPU-01', liquidRackX, liquidRowZ, true);
  crac(f3, -10.47, 0.22, 'CRAC-03');
  cdu(f3, cduX, liquidRowZ, 'CDU-01');

  const f3CoolingOverlay = new THREE.Group();
  f3CoolingOverlay.name = '3F 냉각 계통';
  f3.add(f3CoolingOverlay);
  // The secondary supply and return connect the CDU to the single liquid-cooled rack.
  for (const [offset, color] of [
    [-0.2, 0x78dfff],
    [0.2, 0x369ecb],
  ]) {
    const lineZ = liquidRowZ + offset;
    const points = [
      [cduX - 0.52, 2.88, lineZ],
      [cduX - 0.9, 3.13, lineZ],
      [liquidRackX, 3.13, lineZ],
      [liquidRackX, 2.53, liquidRowZ - 0.46 + offset],
    ];
    coolingCircuit(f3CoolingOverlay, offset > 0 ? points.reverse() : points, color, 'CDU-01', 0.12);
    flange(f3CoolingOverlay, liquidRackX, 2.56, liquidRowZ - 0.46 + offset, 0.078, 'y');
    for (const x of [5.65, 7.35, 8.45]) {
      box(f3CoolingOverlay, 0.09, 0.4, 0.08, x, 3.3, lineZ, engineeringMats.titanium, {
        cast: false,
      });
      tubeCylinder(f3CoolingOverlay, 0.072, 0.065, x, 3.13, lineZ, engineeringMats.silver, 'x', 12);
    }
  }
  for (const x of [-6.5, 5.5]) cableTray(f3, x, 0, 0.6, 15);
  floorDecal(f3, 'AIR-COOLED GPU', -6.3, -2.3, 3.6, '#32395c');
  floorDecal(f3, 'DIRECT LIQUID COOLING', 5.55, -2.3, 3.4, '#204a60');
  shortText(f3, '공랭 GPU 존', -6.5, 8.3, 3.2, '#393a68');
  shortText(f3, '액체냉각 GPU 존', 6.2, 8.3, 4.3, '#275569');

  return f3CoolingOverlay;
}
