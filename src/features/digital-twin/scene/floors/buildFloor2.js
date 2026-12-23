// 2F: integrated data hall — network·security cage, GPU zone and server zone on one floor.
// Every rack/cabinet front faces +Z. Two equipment rows per zone (z -4.2 / z 0.6),
// each with its own cold aisle; the shared access gallery stays at z 7.67-9.2.
export const FLOOR2_LAYOUT = {
  cageX: -4.55, // network cage | GPU zone partition
  serverX: 3.55, // GPU zone | server zone partition
  row1Z: -4.2,
  row2Z: 0.6,
  rearZ: -7.35,
};

export function buildFloor2(context) {
  const {
    THREE,
    f2,
    area,
    glassPartitionWithGap,
    multiDoorPartition,
    partitionSegment,
    raisedAisle,
    rack,
    crac,
    cdu,
    storageRack,
    networkCabinet,
    coolingCircuit,
    flange,
    box,
    M,
    engineeringMats,
    tubeCylinder,
    cableTray,
    floorDecal,
    shortText,
  } = context;
  const { cageX, serverX, row1Z, row2Z, rearZ } = FLOOR2_LAYOUT;
  const netX = (-11.2 + cageX) / 2; // -7.875
  const gpuX = (cageX + serverX) / 2; // -0.5
  const srvX = (serverX + 11.2) / 2; // 7.375

  // Zone tints (front gallery excluded).
  area(f2, 'NETWORK · SECURITY CAGE', netX, -0.7, 11.2 + cageX - 0.1, 16.6, 0x1f5a5c);
  area(f2, 'GPU ZONE', gpuX, -0.7, serverX - cageX - 0.1, 16.6, 0x34385d);
  area(f2, 'SERVER ZONE', srvX, -0.7, 11.2 - serverX - 0.1, 16.6, 0x23495d);

  // Secure cage: continuous wall, entered only from the front gallery.
  partitionSegment(f2, cageX, (-9.12 + 7.67) / 2, 7.67 + 9.12, 'v', 'glass');
  // GPU ↔ server zones share a service door at mid-depth.
  glassPartitionWithGap(f2, -9.12, 7.67, serverX, 3.4, 1.9, 'v', 'glass', 'GPU / SERVER');
  multiDoorPartition(
    f2,
    -11.17,
    11.17,
    7.67,
    [
      { pos: netX, width: 1.9, label: 'SECURE CAGE ENTRY' },
      { pos: gpuX, width: 2.04, label: 'GPU ZONE ENTRY' },
      { pos: srvX, width: 2.04, label: 'SERVER ZONE ENTRY' },
    ],
    'h',
    'glass'
  );

  // --- Network · security cage: WAN → FW → CORE in the first row, security switch behind CORE.
  networkCabinet(f2, -9.6, row1Z, 'WAN-01');
  networkCabinet(f2, -7.9, row1Z, 'FW-01');
  networkCabinet(f2, -6.2, row1Z, 'CORE-01');
  networkCabinet(f2, -6.2, row2Z, 'SEC-SW-01');
  raisedAisle(f2, netX, row1Z + 1.55, 5.9, 1.2, 0x5fd6c4);
  raisedAisle(f2, netX, row2Z + 1.55, 5.9, 1.2, 0x5fd6c4);
  cableTray(f2, netX, row1Z - 0.9, 5.6, 0, 'x');
  floorDecal(f2, 'SECURE CAGE', netX, row2Z + 1.55, 3.0, '#1b4a4c');

  // --- GPU zone: air-cooled row in front, liquid-cooled rack + CDU behind it.
  const liquidRackX = gpuX - 0.85;
  const cduX = gpuX + 1.05;
  rack(f2, 'GPU-01', gpuX - 0.85, row1Z, true);
  rack(f2, 'GPU-03', gpuX + 0.85, row1Z, true);
  rack(f2, 'LIQ-GPU-01', liquidRackX, row2Z, true);
  cdu(f2, cduX, row2Z, 'CDU-01');
  crac(f2, gpuX, rearZ, 'CRAC-03');
  raisedAisle(f2, gpuX, row1Z + 1.9, 7.4, 1.3, 0x8d90f5);
  raisedAisle(f2, gpuX, row2Z + 1.9, 7.4, 1.3, 0x63d4e7);
  floorDecal(f2, 'AIR-COOLED GPU', gpuX, row1Z + 1.9, 3.4, '#32395c');
  floorDecal(f2, 'DIRECT LIQUID COOLING', gpuX, row2Z + 1.9, 3.4, '#204a60');

  const f2CoolingOverlay = new THREE.Group();
  f2CoolingOverlay.name = '2F GPU 냉각 계통';
  f2.add(f2CoolingOverlay);
  // Secondary supply / return between the CDU and the liquid-cooled rack beside it.
  for (const [offset, color] of [
    [-0.2, 0x78dfff],
    [0.2, 0x369ecb],
  ]) {
    const lineZ = row2Z + offset;
    const points = [
      [cduX - 0.52, 2.88, lineZ],
      [cduX - 0.9, 3.13, lineZ],
      [liquidRackX, 3.13, lineZ],
      [liquidRackX, 2.53, row2Z - 0.46 + offset],
    ];
    coolingCircuit(f2CoolingOverlay, offset > 0 ? points.reverse() : points, color, 'CDU-01', 0.12);
    flange(f2CoolingOverlay, liquidRackX, 2.56, row2Z - 0.46 + offset, 0.078, 'y');
    const supportX = (cduX - 0.9 + liquidRackX) / 2;
    box(f2CoolingOverlay, 0.09, 0.4, 0.08, supportX, 3.3, lineZ, engineeringMats.titanium, {
      cast: false,
    });
    tubeCylinder(
      f2CoolingOverlay,
      0.072,
      0.065,
      supportX,
      3.13,
      lineZ,
      engineeringMats.silver,
      'x',
      12
    );
  }
  cableTray(f2, gpuX, -1.0, 0.6, 15);

  // --- Server zone: servers in front, storage behind, precision cooling at the rear wall.
  rack(f2, 'SRV-01', srvX - 0.85, row1Z, false);
  rack(f2, 'WEB-01', srvX + 0.85, row1Z, false);
  storageRack(f2, srvX - 0.85, row2Z, 'STO-01');
  storageRack(f2, srvX + 0.85, row2Z, 'BAK-01');
  crac(f2, srvX, rearZ, 'CRAC-01');
  raisedAisle(f2, srvX, row1Z + 1.9, 7.0, 1.3);
  raisedAisle(f2, srvX, row2Z + 1.9, 7.0, 1.3);
  floorDecal(f2, 'COLD AISLE', srvX, row1Z + 1.9, 3.2, '#1c4960');
  floorDecal(f2, 'STORAGE / BACKUP', srvX, row2Z + 1.9, 3.2, '#1c4960');
  cableTray(f2, srvX, -1.0, 0.6, 15);

  // Gallery wayfinding.
  for (let x = -9; x <= 9; x += 3)
    box(f2, 0.85, 0.035, 0.2, x, 0.426, 8.7, M.cool, { cast: false });
  shortText(f2, '네트워크·보안 존', netX, 8.38, 3.8, '#1f5257');
  shortText(f2, 'GPU 존', gpuX, 8.38, 2.6, '#393a68');
  shortText(f2, '서버 존', srvX, 8.38, 2.6, '#20445a');

  return f2CoolingOverlay;
}
