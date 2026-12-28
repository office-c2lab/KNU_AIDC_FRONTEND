import assert from 'node:assert/strict';
import test from 'node:test';
import { getAssetSummaryMetrics } from './assetSummaryMetrics.js';
import { DEFAULT_ASSET_CATALOG } from './scene/config/assetCatalog.js';
import { SCENARIO_BY_ID, TRAINING_SCENARIOS } from './scene/config/scenarioConfig.js';
import { createIncidentSelectors } from './scene/systems/createIncidentSelectors.js';

function summarize(asset, incidents = [], elapsedTime = 0) {
  const selectors = createIncidentSelectors({
    clock: { elapsedTime },
    activeIncidents: new Map(incidents.map(item => [item.id, item])),
    scenarioById: SCENARIO_BY_ID,
  });
  return getAssetSummaryMetrics({
    ...asset,
    ...selectors.getSensor(asset),
    operatingData: selectors.getOperatingData(asset),
  });
}

test('every device has complete summary readings', () => {
  for (const asset of DEFAULT_ASSET_CATALOG) {
    const metrics = summarize(asset);
    assert.ok(metrics.length === 4 || asset.type === 'BATTERY', asset.id);
    for (const { label, value } of metrics) {
      assert.ok(value && !/NaN|undefined/.test(value), `${asset.id} ${label}: ${value}`);
    }
  }
});

test('the CPU overload scenario shows on the WEB-01 card', () => {
  const web = DEFAULT_ASSET_CATALOG.find(asset => asset.id === 'WEB-01');
  const overload = TRAINING_SCENARIOS.find(item => item.training === 'mvp-cpu-overload');
  for (const time of [0, 20, 40]) {
    assert.equal(summarize(web, [], time)[0].level, 'normal');
    assert.equal(summarize(web, [{ id: overload.id }], time)[0].level, 'danger');
  }
});

test('bars stay in the normal colour while nothing is wrong', () => {
  for (const asset of DEFAULT_ASSET_CATALOG) {
    for (let time = 0; time < 200; time += 5) {
      for (const { label, value, level = 'normal' } of summarize(asset, [], time)) {
        assert.equal(level, 'normal', `${asset.id} ${label} ${value} at ${time}s`);
      }
    }
  }
});

test('usage bars change colour at 80 and 90, and a low battery counts as bad', () => {
  const server = cpuPercent => ({
    category: 'server',
    values: { cpuPercent, memoryUsedGiB: 1, memoryTotalGiB: 2, diskUsedTiB: 1, diskTotalTiB: 2 },
  });
  const cpuLevel = cpu => getAssetSummaryMetrics({ operatingData: server(cpu) })[0].level;
  assert.deepEqual([79, 80, 89, 90].map(cpuLevel), ['normal', 'warning', 'warning', 'danger']);
  const batteryLevel = batteryPercent =>
    getAssetSummaryMetrics({
      type: 'BATTERY',
      operatingData: { category: 'facility', values: { loadPercent: 0, batteryPercent } },
    })[0].level;
  assert.deepEqual([96, 50, 20].map(batteryLevel), ['normal', 'warning', 'danger']);
});
