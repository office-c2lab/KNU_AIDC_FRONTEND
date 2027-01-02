import { collectOperatingSnapshot } from './operatingSnapshot.js';

export const OVERVIEW_HOURS = 6;
const mean = values =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

function readVram(readings) {
  let used = 0;
  let capacity = 0;
  for (const { operatingData } of readings) {
    if (operatingData.category !== 'gpu') continue;
    const { vramUsedGiB, vramTotalGiB } = operatingData.values;
    if (!Number.isFinite(vramUsedGiB) || !Number.isFinite(vramTotalGiB) || vramTotalGiB <= 0) {
      continue;
    }
    used += vramUsedGiB;
    capacity += vramTotalGiB;
  }
  return capacity > 0 ? (used / capacity) * 100 : null;
}

function readFacility(assets, incidents, time) {
  const { byAsset, summary } = collectOperatingSnapshot(assets, incidents, time);
  const readings = Object.values(byAsset);
  const values = readings.map(item => item.operatingData.values);
  const servers = readings
    .filter(item => item.operatingData.category === 'server')
    .map(item => item.operatingData.values);
  return {
    // Room climate is read where the racks are: the 2F data hall.
    temperature: mean(readings.filter(item => item.floor === '2F').map(item => item.temp)),
    humidity: mean(values.map(item => item.humidityPercent).filter(Number.isFinite)),
    cpu: mean(servers.map(item => item.cpuPercent)),
    memory: mean(servers.map(item => (item.memoryUsedGiB / item.memoryTotalGiB) * 100)),
    disk: mean(servers.map(item => (item.diskUsedTiB / item.diskTotalTiB) * 100)),
    gpu: summary.averageGpuPercent,
    vram: readVram(readings),
    powerKw: summary.totalPowerKw,
    pue: summary.power.pueEstimate,
  };
}

// Virtual history: a steady curve around the fault-free level that ends at the live value.
function createHistory(normal, current, count, amplitude, phase) {
  return Array.from({ length: count }, (_, index) =>
    index === count - 1
      ? current
      : normal +
        amplitude *
          (Math.sin(index * (15 / count) + phase) * 0.6 +
            Math.sin(index * (6 / count) + phase * 2) * 0.4)
  );
}

export function createOperationsOverview(assets, incidents, time = 0) {
  const now = readFacility(assets, incidents, time);
  const normal = readFacility(assets, [], 0);
  const yesterdayKw = normal.powerKw * 1.021;
  return {
    ...now,
    powerChangePercent: yesterdayKw > 0 ? (now.powerKw / yesterdayKw - 1) * 100 : 0,
    temperatureHistory: createHistory(normal.temperature, now.temperature, 25, 0.8, 0.4),
    humidityHistory: createHistory(normal.humidity, now.humidity, 13, 9, 1.1),
    powerHistory: createHistory(normal.powerKw, now.powerKw, 25, normal.powerKw * 0.035, 2.2),
  };
}

// Whole-number axis with a fixed number of steps that always contains every value.
export function createAxis(values, steps = 4) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  let step = Math.max(1, Math.ceil((max - min) / steps));
  let start = Math.floor(min / step) * step;
  while (start + step * steps < max) {
    step += 1;
    start = Math.floor(min / step) * step;
  }
  return Array.from({ length: steps + 1 }, (_, index) => start + step * index);
}
