export function buildFloor2(context) {
  const {
    f2,
    area,
    glassPartitionWithGap,
    multiDoorPartition,
    raisedAisle,
    rack,
    crac,
    storageRack,
    cableTray,
    box,
    M,
    floorDecal,
    shortText,
  } = context;
  // 2F: all +Z-facing rack fronts now have two real cold/service aisles per hall.
  area(f2, 'SERVER HALL A', -5.9, 0, 11.1, 16.7, 0x23495d);
  area(f2, 'SERVER HALL B', 6.05, 0, 10.7, 16.7, 0x254d65);
  // Two properly enclosed server halls separated by a clear door at the service spine.
  glassPartitionWithGap(f2, -9.12, 7.67, 0, 0.5, 2.16, 'v', 'glass', 'HALL A / B');
  // Front shared access gallery (z 7.65-9.2) is separated from the rack inspection floor.
  // Both entries face an empty access aisle, never a rack or CRAC.
  multiDoorPartition(
    f2,
    -11.17,
    11.17,
    7.67,
    [
      { pos: -6.02, width: 2.1, label: 'HALL A ENTRY' },
      { pos: 6.18, width: 2.1, label: 'HALL B ENTRY' },
    ],
    'h',
    'glass'
  );
  for (const x of [-5.85, 6.05]) {
    raisedAisle(f2, x, -2.3, 9.8, 1.3);
    raisedAisle(f2, x, 6.13, 9.8, 1.46);
  }
  rack(f2, 'SRV-01', -5.85, -4.2, false);
  rack(f2, 'SRV-04', 6.05, -4.2, false);
  storageRack(f2, -5.85, -7.24, 'STO-01');
  storageRack(f2, 6.05, -7.24, 'BAK-01');
  crac(f2, -10.52, 0.2, 'CRAC-01');
  for (const x of [-6.6, 5.9]) cableTray(f2, x, -0.15, 0.6, 16);
  for (let x = -9; x <= 9; x += 3)
    box(f2, 0.85, 0.035, 0.2, x, 0.426, 8.7, M.cool, { cast: false });
  floorDecal(f2, 'COLD AISLE', -5.9, -2.3, 3.2, '#1c4960');
  floorDecal(f2, 'COLD AISLE', 6.05, -2.3, 3.2, '#1c4960');
  shortText(f2, 'SERVER HALL A', -6.3, 8.38, 4.1);
  shortText(f2, 'SERVER HALL B', 6.3, 8.38, 4.1);
}
