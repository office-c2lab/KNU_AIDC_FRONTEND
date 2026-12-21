// 1F: base facility floor. Power room (left) and cooling plant (right) share the
// ground floor; the emergency generator stands on an outdoor pad west of the building.
// Power/cooling equipment lives in two sub-groups so picking a room selects that zone.
export const FLOOR1_LAYOUT = {
  divideX: 0.2, // power room | cooling room partition
  lobbyZ: 4.9, // equipment rooms | entry lobby partition
  generator: [-16.6, 2.6],
};

export function buildFloor1(context) {
  const {
    THREE,
    f1,
    powerZone,
    coolingZone,
    area,
    multiDoorPartition,
    partitionSegment,
    box,
    M,
    mat,
    makeMainEntrance,
    upsCabinet,
    chiller,
    pump,
    pipe,
    register,
    cylinder,
    textPlate,
    floorDecal,
    shortText,
    cableTray,
  } = context;
  const { divideX, lobbyZ, generator } = FLOOR1_LAYOUT;
  const powerX = (-11.2 + divideX) / 2; // -5.5
  const coolX = (divideX + 11.2) / 2; // 5.7
  const roomZ = (-9.0 + lobbyZ) / 2;
  const roomD = lobbyZ + 9.0;

  area(f1, 'POWER ROOM', powerX, roomZ, 11.3, roomD, 0x5b4a26);
  area(f1, 'COOLING PLANT', coolX, roomZ, 10.9, roomD, 0x1f5462);
  area(f1, 'ENTRY / LOBBY', 0, (lobbyZ + 9.2) / 2, 22.4, 9.2 - lobbyZ, 0x244b61);

  // Rooms are entered from the lobby; the two plant rooms are separated by a glazed wall
  // so both remain visible from the overview camera.
  partitionSegment(f1, divideX, (-9.12 + lobbyZ) / 2, lobbyZ + 9.12, 'v', 'glass');
  multiDoorPartition(
    f1,
    -11.2,
    11.2,
    lobbyZ,
    [
      { pos: -3.2, width: 1.95, label: 'POWER ROOM' },
      { pos: 3.4, width: 1.95, label: 'COOLING PLANT' },
    ],
    'h',
    'glass'
  );
  makeMainEntrance(f1);
  // Lobby security desk beside the main entrance (decorative).
  box(f1, 2.6, 0.95, 0.8, -3.6, 0.86, 7.3, M.cabinet, { rounded: true });
  box(f1, 2.7, 0.06, 0.9, -3.6, 1.36, 7.3, M.brushed, { cast: false });
  shortText(f1, '출입·보안', -7.25, 6.6, 2.6);

  // --- Power room -------------------------------------------------------
  // Rear row: UPS A · battery · UPS B. Front row: transfer switch · switchgear.
  upsCabinet(powerZone, -8.9, -6.2, 'UPS-01');
  upsCabinet(powerZone, -6.3, -6.2, 'BAT-01', 'BATTERY');
  upsCabinet(powerZone, -3.7, -6.2, 'UPS-02');
  upsCabinet(powerZone, -8.0, -2.1, 'ATS-01', 'SWITCHGEAR');
  upsCabinet(powerZone, -4.6, -2.1, 'SWGR-01', 'SWITCHGEAR');
  // Overhead copper bus duct and distribution boards along the west wall (decorative).
  box(powerZone, 7.6, 0.37, 0.46, -6.3, 2.84, -7.25, M.brushed);
  for (const z of [-3.4, -1.6, 0.2])
    box(powerZone, 0.45, 1.85, 1.2, -10.85, 1.31, z, mat(0x7d8f99, 0.5, 0.4), { rounded: true });
  // Clean-agent fire suppression cylinders in the front corner.
  for (const [x, z] of [
    [-10.6, 3.6],
    [-10.05, 3.6],
    [-9.5, 3.6],
  ]) {
    cylinder(powerZone, 0.2, 1.5, x, 1.14, z, mat(0xc4473f, 0.35, 0.45), 18);
    cylinder(powerZone, 0.07, 0.18, x, 1.98, z, M.brushed, 12);
  }
  // Danger floor markings in front of the switchgear.
  for (let x = -10.4; x < -1.6; x += 1.15)
    box(powerZone, 0.34, 0.012, 0.08, x, 0.41, -0.75, M.gold, { cast: false });
  floorDecal(f1, 'POWER ROOM / UPS · BATTERY', powerX, 1.9, 4.2, '#4a3c1d');
  cableTray(f1, powerX, -7.9, 9.6, 0, 'x');

  // Outdoor generator pad (west side, outside the façade).
  const [gx, gz] = generator;
  box(powerZone, 4.4, 0.35, 2.7, gx, 0.2, gz, mat(0x48626e, 0.18, 0.8));
  for (let x = gx - 1.9; x < gx + 2.0; x += 0.95)
    box(powerZone, 0.4, 0.012, 0.08, x, 0.385, gz + 1.25, M.gold, { cast: false });
  const genRoot = new THREE.Group();
  genRoot.position.set(gx, 0.39, gz);
  powerZone.add(genRoot);
  box(genRoot, 3.0, 1.4, 1.45, 0, 0.73, 0, mat(0x718e88, 0.52, 0.45), { rounded: true });
  for (let i = 0; i < 13; i++)
    box(genRoot, 0.03, 0.75, 0.018, -1.18 + i * 0.19, 0.74, 0.74, M.dark, { cast: false });
  cylinder(genRoot, 0.24, 1.1, 1.0, 1.78, -0.3, M.brushed);
  textPlate(genRoot, 'GEN 01', 0, 0.35, 0.75, 1.2, 0.2);
  register(genRoot, 'GEN-01');
  // Day tank behind the generator (decorative).
  const tank = cylinder(powerZone, 0.42, 2.2, gx, 0.85, gz - 1.05, mat(0x5e7480, 0.55, 0.4), 20);
  tank.rotation.z = Math.PI / 2;

  // --- Cooling plant ----------------------------------------------------
  chiller(coolingZone, coolX - 2.35, -6.2, 'CH-01');
  chiller(coolingZone, coolX + 2.1, -6.2, 'CH-02');
  pump(coolingZone, coolX - 2.6, -1.8, 'PUMP-01');
  const exchanger = new THREE.Group();
  exchanger.position.set(coolX + 1.7, 0.45, -1.8);
  coolingZone.add(exchanger);
  box(exchanger, 2.6, 1.65, 1.35, 0, 0.82, 0, M.brushed, { rounded: true });
  for (let i = 0; i < 18; i++)
    box(exchanger, 0.05, 1.4, 0.12, -1.14 + i * 0.134, 0.86, 0.7, M.cool, { cast: false });
  pipe(
    exchanger,
    [
      [-1.8, 0.9, -0.36],
      [-1.35, 0.9, -0.36],
      [1.25, 0.9, -0.36],
      [1.7, 0.9, -0.36],
    ],
    0.13,
    0x60cfec
  );
  register(exchanger, 'HEX-01');
  // Expansion tank and make-up water header (decorative).
  cylinder(coolingZone, 0.48, 1.7, 10.3, 1.24, -2.9, mat(0x5aa3c2, 0.45, 0.4), 22);
  box(coolingZone, 0.18, 0.18, 4.6, 10.75, 2.55, -5.2, M.cool, { cast: false });
  for (let x = coolX - 4.6; x < coolX + 4.8; x += 1.2)
    box(coolingZone, 0.34, 0.025, 0.07, x, 0.411, 0.4, M.cool, { cast: false });
  floorDecal(f1, 'COOLING PLANT / CHILLED WATER', coolX, 1.9, 4.4, '#1b4a58');

  // Lobby wayfinding to each plant room.
  shortText(f1, '전력실', -3.2, 6.6, 2.0, '#4a3c1d');
  shortText(f1, '냉각실', 3.4, 6.6, 2.0, '#1f5462');
}
