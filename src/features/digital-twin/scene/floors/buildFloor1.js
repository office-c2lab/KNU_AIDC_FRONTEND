export function buildFloor1(context) {
  const {
    f1,
    area,
    glassPartitionWithGap,
    partitionSegment,
    box,
    M,
    makeMainEntrance,
    networkCabinet,
    shortText,
    cableTray,
  } = context;
  // 1F: secured pedestrian arrival, logistics staging, MDF access and spare-parts maintenance.
  area(f1, 'SECURITY', -7.6, 4.25, 7.7, 9.4, 0x244b61);
  area(f1, 'LOADING / STAGING', 0.25, 4.25, 7.4, 9.4, 0x2b5164);
  area(f1, 'SPARE INVENTORY', 7.65, 4.25, 7.45, 9.4, 0x2f5362);
  area(f1, 'MDF NETWORK', -5.56, -5.25, 11.15, 7.8, 0x255365);
  area(f1, 'FACILITY SUPPORT', 5.78, -5.25, 10.75, 7.8, 0x25465b);
  // Public-side rooms: security, equipment receiving and spares are three separated bays.
  // Door openings at z=4.95 keep the workstation footprints clear.
  for (const x of [-3.75, 3.95]) {
    glassPartitionWithGap(
      f1,
      1.3,
      9.03,
      x,
      4.9,
      1.9,
      'v',
      'glass',
      x < 0 ? 'SECURE ENTRY' : 'SPARES ACCESS'
    );
    // Close the unprotected rear skirt; otherwise visitors could bypass the security bays.
    partitionSegment(f1, x, 0.18, 2.34, 'v', 'solid');
  }
  // Rear technical line: MDF and plant support are independent enclosed rooms.
  // The interior divider is moved to x=+0.35, away from the rear MDF rack row.
  glassPartitionWithGap(f1, -8.94, -0.91, 0.35, -3.3, 1.75, 'v', 'solid', 'TECH STAFF ONLY');
  // Physical controlled doors from the staging/receiving front into each rear room.
  glassPartitionWithGap(f1, -11.23, 0.25, -0.91, -1.12, 1.74, 'h', 'solid', 'MDF CONTROL');
  glassPartitionWithGap(f1, 0.47, 11.22, -0.91, 7.08, 1.9, 'h', 'glass', 'MAINTENANCE');
  // Metal kick guards beside the logistics entrance, leaving the passage unobstructed.
  for (const x of [-3.54, 3.72])
    box(f1, 0.12, 0.88, 0.3, x, 0.84, 8.42, M.brushed, { cast: false });
  makeMainEntrance(f1);
  networkCabinet(f1, -8.1, -6.1, 'CORE-01');
  networkCabinet(f1, -4.1, -6.1, 'FW-01');
  networkCabinet(f1, -8.1, -3.0, 'WAN-01');
  networkCabinet(f1, -4.1, -3.0, 'SEC-SW-01');
  for (const [n, x, z] of [
    ['출입·보안', -8.3, 8.0],
    ['장비 검수', -0.1, 8.0],
    ['예비품 보관', 7.6, 8.0],
    ['MDF · 네트워크', -6.7, -8.1],
    ['설비 지원', 6.8, -8.1],
  ])
    shortText(f1, n, x, z, 3.6);
  cableTray(f1, -5.9, -5.6, 5, 5, 'x');
}
