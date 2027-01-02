import { SCENARIO_BY_ID } from './scene/config/scenarioConfig.js';
import { createIncidentSelectors } from './scene/systems/createIncidentSelectors.js';
import { HISTORY_MAX_SAMPLES, HISTORY_RETENTION_SECONDS } from './operatingHistory.js';

const baselineInterval = 5 * 60;
const plotInterval = 30;

function point(simulationTime, { gpuPercent, gpuChipTempC }) {
  return { simulationTime, gpuPercent, gpuChipTempC };
}

export function recordGpuSamples(previous, assets, getOperatingData, time) {
  return Object.fromEntries(
    assets
      .filter(asset => asset.type === 'GPU SERVER RACK')
      .map(asset => [
        asset.id,
        [
          ...(previous[asset.id] ?? [])
            .filter(sample => sample.simulationTime >= time - HISTORY_RETENTION_SECONDS)
            .slice(-(HISTORY_MAX_SAMPLES - 1)),
          point(time, getOperatingData(asset).values),
        ],
      ])
  );
}

export function createGpuTrend(asset, samples, time, currentValues) {
  const oldest = time - HISTORY_RETENTION_SECONDS;
  const baseline = [];
  // Use a fault-free virtual baseline only for the portion before this tab started.
  const baselineTimes = [];
  if (oldest < 0) baselineTimes.push(oldest);
  for (
    let time = (Math.floor(oldest / baselineInterval) + 1) * baselineInterval;
    time < 0;
    time += baselineInterval
  ) {
    baselineTimes.push(time);
  }
  for (const sampleTime of baselineTimes) {
    const selectors = createIncidentSelectors({
      clock: { elapsedTime: sampleTime },
      activeIncidents: new Map(),
      scenarioById: SCENARIO_BY_ID,
    });
    baseline.push(point(sampleTime, selectors.getOperatingData(asset).values));
  }
  const buckets = new Map();
  for (const sample of samples) {
    if (sample.simulationTime >= oldest && sample.simulationTime < time) {
      const bucket = Math.floor(sample.simulationTime / plotInterval);
      buckets.set(bucket, sample);
    }
  }
  return [...baseline, ...buckets.values(), point(time, currentValues)];
}
