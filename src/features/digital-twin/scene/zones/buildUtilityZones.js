export function buildUtilityZones(context) {
  const {
    THREE,
    region,
    platform,
    wall,
    column,
    upsCabinet,
    box,
    M,
    register,
    chiller,
    pump,
    pipe,
  } = context;
  // Electrical annex.
  const powerZone = region('power');
  platform(powerZone, -18, 0, 10.6, 12, 0xe1b16a);
  wall(powerZone, -18, -5.86, 10.5, 2.4);
  wall(powerZone, -23.2, 0, 11.6, 2.4, 'vertical', true);
  for (const x of [-22.7, -18, -13.3]) column(powerZone, x, -5.58, 2.55);
  upsCabinet(powerZone, -20.75, -3.35, 'UPS-01');
  upsCabinet(powerZone, -15.35, -3.35, 'UPS-02');
  upsCabinet(powerZone, -18.05, -3.35, 'BAT-01', 'BATTERY');
  upsCabinet(powerZone, -19.9, 0.5, 'ATS-01', 'SWITCHGEAR');
  upsCabinet(powerZone, -16.1, 0.5, 'SWGR-01', 'SWITCHGEAR');
  // Danger floor markings and overhead copper-colored bus ducts.
  for (let x = -22.1; x < -13.8; x += 1.15)
    box(powerZone, 0.34, 0.012, 0.08, x, 0.41, 4.95, M.gold, { cast: false });
  box(powerZone, 8.6, 0.37, 0.46, -18.2, 2.84, -4.8, M.brushed);

  // Cooling annex: chillers, pumps, cooling-water piping.
  const coolingZone = region('cooling');
  platform(coolingZone, 18, -3, 10.6, 11.5, 0x68cddd);
  wall(coolingZone, 18, -8.58, 10.2, 2.3);
  wall(coolingZone, 23.15, -3, 10.8, 2.3, 'vertical', true);
  chiller(coolingZone, 16.24, -5.44, 'CH-01');
  chiller(coolingZone, 20.23, -5.44, 'CH-02');
  pump(coolingZone, 16.7, -0.65, 'PUMP-01');
  const exchanger = new THREE.Group();
  exchanger.position.set(20.2, 0.45, 0.23);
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
  for (let x = 15; x < 22; x += 1.2)
    box(coolingZone, 0.34, 0.025, 0.07, x, 0.411, 2.2, M.cool, { cast: false });
  return { powerZone, coolingZone };
}
