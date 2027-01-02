import assert from 'node:assert/strict';
import test from 'node:test';
import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';
import { createGpuTrend } from './gpuMonitoring.js';
import { collectOperatingSnapshot } from './operatingSnapshot.js';

test('GPU monitoring retains sampled chip values and only fills time before the simulation started', () => {
  const store = useDigitalTwinStore.getState;
  store().resetTwinState();
  try {
    store().advanceSimulation(2);
    const early = store().gpuHistory['GPU-03'][0];
    assert.ok(!store().gpuHistory['WEB-01']);
    store().runIncident('gpu');
    store().advanceSimulation(30);

    const { gpuHistory, simulationTime, assetCatalog, incidents } = store();
    const rack = assetCatalog.find(asset => asset.id === 'GPU-03');
    const snapshot = collectOperatingSnapshot(assetCatalog, incidents, simulationTime);
    const values = snapshot.byAsset[rack.id].operatingData.values;
    assert.equal(gpuHistory[rack.id][0], early);
    assert.equal(gpuHistory[rack.id].at(-1).gpuChipTempC, values.gpuChipTempC);

    const trend = createGpuTrend(rack, gpuHistory[rack.id], simulationTime, values);
    assert.equal(trend[0].simulationTime, simulationTime - 3600);
    assert.equal(
      trend.find(sample => sample.simulationTime === 2),
      early
    );
    assert.deepEqual(trend.at(-1), {
      simulationTime,
      gpuPercent: values.gpuPercent,
      gpuChipTempC: values.gpuChipTempC,
    });

    store().advanceSimulation(3602);
    const latest = store().gpuHistory[rack.id];
    assert.equal(latest.length, 1);
    assert.ok(
      createGpuTrend(rack, latest, store().simulationTime, values).every(
        sample => sample.simulationTime > 0
      )
    );
  } finally {
    store().resetTwinState();
  }
});
