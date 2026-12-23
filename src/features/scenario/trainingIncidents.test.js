import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_ASSET_CATALOG } from '../digital-twin/scene/config/assetCatalog.js';
import { SCENARIO_BY_ID, TRAINING_SCENARIOS } from '../digital-twin/scene/config/scenarioConfig.js';
import { createIncidentSelectors } from '../digital-twin/scene/systems/createIncidentSelectors.js';
import { digitalTwinStore } from '../../stores/digitalTwinStore.js';
import { builtInScenarios, getTrainingIncidents, withoutRunTarget } from './scenarioCatalog.js';

const [cpu, login, ups] = builtInScenarios;
const startedAt = '2026-12-22T01:00:00.000Z';

test('each target device of each scenario has a complete twin scenario', () => {
  const assetIds = new Set(DEFAULT_ASSET_CATALOG.map(asset => asset.id));
  for (const training of builtInScenarios) {
    const targets = Object.keys(training.equipmentLabels);
    assert.ok(targets.length, training.code);
    for (const assetId of targets) {
      const scenario = TRAINING_SCENARIOS.find(
        item => item.training === training.id && item.asset === assetId
      );
      assert.ok(scenario, `${training.code} ${assetId}`);
      for (const key of ['title', 'condition', 'cause', 'impact', 'status', 'level', 'zone'])
        assert.ok(scenario[key]?.length, `${scenario.id}: missing ${key}`);
      assert.ok(scenario.related.every(item => assetIds.has(item.id)));
    }
  }
});

test('SC-03 interrupts only the A-side output and PDU supply', () => {
  const runs = {
    [ups.id]: { active: true, startedAt, targetIds: Object.keys(ups.equipmentLabels) },
  };
  const selectors = createIncidentSelectors({
    clock: { elapsedTime: 0 },
    activeIncidents: new Map(getTrainingIncidents(runs).map(incident => [incident.id, incident])),
    scenarioById: SCENARIO_BY_ID,
  });
  for (const id of ['UPS-A01', 'PDU-A', 'UPS-B01', 'PDU-B']) {
    const asset = DEFAULT_ASSET_CATALOG.find(item => item.id === id);
    const interrupted = id === 'UPS-A01' || id === 'PDU-A';
    assert.equal(selectors.getAssetStatus(asset), interrupted ? '장애' : '정상');
    assert.equal(selectors.getSensor(asset).power, interrupted ? 0 : asset.power);
  }
});

test('a running scenario puts its target devices into the scenario state', () => {
  const runs = {
    [cpu.id]: { active: true, startedAt, targetIds: ['WEB-01'] },
    [login.id]: { active: false, startedAt, targetIds: ['WEB-01'] },
    [ups.id]: { active: true, startedAt, targetIds: ['UPS-A01'] },
  };
  const incidents = getTrainingIncidents(runs);
  assert.deepEqual(
    incidents.map(item => SCENARIO_BY_ID.get(item.id).asset),
    ['WEB-01', 'UPS-A01']
  );
  const selectors = createIncidentSelectors({
    clock: { elapsedTime: 0 },
    activeIncidents: new Map(incidents.map(item => [item.id, item])),
    scenarioById: SCENARIO_BY_ID,
  });
  const asset = id => DEFAULT_ASSET_CATALOG.find(item => item.id === id);
  assert.equal(selectors.getAssetStatus(asset('WEB-01')), '장애');
  assert.equal(selectors.getAssetStatus(asset('UPS-A01')), '장애');
  assert.equal(selectors.getAssetStatus(asset('UPS-B01')), '정상');
  assert.equal(selectors.getAssetStatus(asset('GPU-01')), '정상');
});

test('the store follows the runs and keeps other incidents and progress', () => {
  const store = digitalTwinStore;
  store.setState({ incidents: [{ id: 'gpu', stage: 1, started: new Date() }] });
  const running = { [cpu.id]: { active: true, startedAt, targetIds: ['WEB-01'] } };
  store.getState().syncTrainingIncidents(getTrainingIncidents(running));
  const [, training] = store.getState().incidents;
  assert.equal(SCENARIO_BY_ID.get(training.id).asset, 'WEB-01');
  assert.equal(training.started.toISOString(), startedAt);

  store.setState({
    incidents: store.getState().incidents.map(item => ({ ...item, stage: 2 })),
  });
  const before = store.getState().incidents;
  store.getState().syncTrainingIncidents(getTrainingIncidents(running));
  assert.equal(store.getState().incidents, before, 'no change when already in step');

  store.getState().syncTrainingIncidents(getTrainingIncidents({}));
  assert.deepEqual(
    store.getState().incidents.map(item => item.id),
    ['gpu']
  );
});

test('ending a device incident ends that part of the run', () => {
  const runs = { [ups.id]: { active: true, startedAt, targetIds: ['UPS-A01', 'UPS-B01'] } };
  const one = withoutRunTarget(runs, ups.id, 'UPS-A01');
  assert.deepEqual(one[ups.id], { active: true, startedAt, targetIds: ['UPS-B01'] });
  const none = withoutRunTarget(one, ups.id, 'UPS-B01');
  assert.equal(none[ups.id].active, false);
  assert.equal(withoutRunTarget(none, ups.id, 'UPS-B01'), none);
});

test('the run store starts, stops and ends runs device by device', async () => {
  const { scenarioRunStore } = await import('../../stores/scenarioRunStore.js');
  const store = scenarioRunStore.getState();
  store.toggleRun(ups.id, []);
  assert.equal(scenarioRunStore.getState().runs[ups.id], undefined, 'no devices, no run');
  store.toggleRun(ups.id, ['UPS-A01', 'UPS-B01']);
  assert.equal(scenarioRunStore.getState().runs[ups.id].active, true);
  store.endRunTargets([{ scenarioId: ups.id, assetId: 'UPS-A01' }]);
  assert.deepEqual(scenarioRunStore.getState().runs[ups.id].targetIds, ['UPS-B01']);
  store.toggleRun(ups.id);
  assert.equal(scenarioRunStore.getState().runs[ups.id].active, false);
});

test('ending every training incident at once ends every run', async () => {
  const { scenarioRunStore } = await import('../../stores/scenarioRunStore.js');
  const { useTrainingIncidentSync } = await import('./useTrainingIncidentSync.js');
  assert.equal(typeof useTrainingIncidentSync, 'function');
  scenarioRunStore.setState({
    runs: {
      [cpu.id]: { active: true, startedAt, targetIds: ['WEB-01'] },
      [ups.id]: { active: true, startedAt, targetIds: ['UPS-A01', 'UPS-B01'] },
    },
  });
  digitalTwinStore.setState({ incidents: [] });
  digitalTwinStore
    .getState()
    .syncTrainingIncidents(getTrainingIncidents(scenarioRunStore.getState().runs));
  assert.equal(digitalTwinStore.getState().incidents.length, 3);
  // What the hook does on the admin side, wired by hand without React.
  const stopRuns = scenarioRunStore.subscribe(state =>
    digitalTwinStore.getState().syncTrainingIncidents(getTrainingIncidents(state.runs))
  );
  const previous = digitalTwinStore.getState().incidents;
  digitalTwinStore.getState().resetIncidents();
  scenarioRunStore.getState().endRunTargets(
    previous.map(incident => {
      const scenario = SCENARIO_BY_ID.get(incident.id);
      return { scenarioId: scenario.training, assetId: scenario.asset };
    })
  );
  stopRuns();
  const runs = scenarioRunStore.getState().runs;
  assert.equal(runs[cpu.id].active, false);
  assert.equal(runs[ups.id].active, false);
  assert.equal(digitalTwinStore.getState().incidents.length, 0);
});
