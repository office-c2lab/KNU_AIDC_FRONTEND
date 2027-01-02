import assert from 'node:assert/strict';
import test from 'node:test';
import { createAxis, createOperationsOverview } from './operationsOverview.js';
import { collectOperatingSnapshot } from './operatingSnapshot.js';
import { DEFAULT_ASSET_CATALOG } from './scene/config/assetCatalog.js';
import { TRAINING_SCENARIOS } from './scene/config/scenarioConfig.js';

test('overview readings are finite and every history ends at the live value', () => {
  const data = createOperationsOverview(DEFAULT_ASSET_CATALOG, [], 40);
  for (const [key, value] of Object.entries(data)) {
    for (const item of [value].flat()) assert.ok(Number.isFinite(item), key);
  }
  assert.equal(data.temperatureHistory.at(-1), data.temperature);
  assert.equal(data.humidityHistory.at(-1), data.humidity);
  assert.equal(data.powerHistory.at(-1), data.powerKw);
  assert.ok(data.pue > 1);
});

test('GPU gauges use live GPU-rack readings and report missing racks', () => {
  const incidents = [{ id: 'gpu' }];
  const time = 40;
  const { byAsset, summary } = collectOperatingSnapshot(DEFAULT_ASSET_CATALOG, incidents, time);
  const values = Object.values(byAsset)
    .filter(item => item.type === 'GPU SERVER RACK')
    .map(item => item.operatingData.values);
  const used = values.reduce((total, item) => total + item.vramUsedGiB, 0);
  const capacity = values.reduce((total, item) => total + item.vramTotalGiB, 0);
  const data = createOperationsOverview(DEFAULT_ASSET_CATALOG, incidents, time);
  assert.equal(data.gpu, summary.averageGpuPercent);
  assert.equal(data.vram, (used / capacity) * 100);

  const noGpu = DEFAULT_ASSET_CATALOG.filter(item => item.type !== 'GPU SERVER RACK');
  const withoutRacks = createOperationsOverview(noGpu, [], time);
  assert.equal(withoutRacks.gpu, null);
  assert.equal(withoutRacks.vram, null);
});

test('the CPU overload scenario raises the CPU, power and temperature cards', () => {
  const { id } = TRAINING_SCENARIOS.find(item => item.training === 'mvp-cpu-overload');
  const before = createOperationsOverview(DEFAULT_ASSET_CATALOG, [], 40);
  const after = createOperationsOverview(DEFAULT_ASSET_CATALOG, [{ id }], 40);
  for (const key of ['cpu', 'powerKw', 'temperature']) assert.ok(after[key] > before[key], key);
});

test('login failures barely raise the CPU; connection faults lower it and leave the rest alone', () => {
  const before = createOperationsOverview(DEFAULT_ASSET_CATALOG, [], 40);
  const during = training => {
    const { id } = TRAINING_SCENARIOS.find(item => item.training === training);
    return createOperationsOverview(DEFAULT_ASSET_CATALOG, [{ id }], 40);
  };
  const login = during('mvp-login-anomaly');
  assert.ok(login.cpu > before.cpu && login.cpu < before.cpu + 5);
  for (const training of ['mvp-interserver-communication', 'mvp-web-firewall']) {
    const after = during(training);
    assert.ok(after.cpu < before.cpu, training);
    for (const key of ['temperature', 'humidity', 'memory', 'disk', 'powerKw']) {
      assert.equal(after[key], before[key], `${training} ${key}`);
    }
  }
});

test('the axis covers its values', () => {
  for (const values of [
    [66.2, 71.9],
    [5, 5],
    [0.4, 99.7],
    [67.9, 72.1],
  ]) {
    const axis = createAxis(values);
    assert.equal(axis.length, 5);
    assert.ok(axis[0] <= Math.min(...values) && axis.at(-1) >= Math.max(...values));
  }
});
