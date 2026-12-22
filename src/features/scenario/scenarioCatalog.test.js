import assert from 'node:assert/strict';
import test from 'node:test';
import { builtInScenarios, getScenarioAlerts } from './scenarioCatalog.js';

test('every scenario raises an alert that selects one of its target devices', () => {
  for (const scenario of builtInScenarios) {
    assert.ok(['warning', 'danger'].includes(scenario.alert.level), scenario.code);
    assert.ok(scenario.alert.message.length, scenario.code);
    assert.ok(Object.hasOwn(scenario.equipmentLabels, scenario.alert.assetId), scenario.code);
  }
});

test('only running scenarios raise alerts, newest first, one per run start', () => {
  const [first, second, third] = builtInScenarios;
  const runs = {
    [first.id]: { active: true, startedAt: '2026-12-22T01:00:00.000Z', targetIds: ['SRV-04'] },
    [second.id]: { active: false, startedAt: '2026-12-22T03:00:00.000Z', targetIds: ['SRV-04'] },
    [third.id]: { active: true, startedAt: '2026-12-22T02:00:00.000Z', targetIds: ['UPS-01'] },
  };
  const alerts = getScenarioAlerts(runs);
  assert.deepEqual(
    alerts.map(alert => alert.scenario.code),
    ['SC-03', 'SC-01']
  );
  assert.equal(alerts[0].assetId, 'UPS-01');
  const restarted = getScenarioAlerts({
    ...runs,
    [third.id]: { ...runs[third.id], startedAt: '2026-12-22T04:00:00.000Z' },
  });
  assert.notEqual(restarted[0].id, alerts[0].id);
});
