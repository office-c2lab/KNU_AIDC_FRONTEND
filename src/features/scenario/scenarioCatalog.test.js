import assert from 'node:assert/strict';
import test from 'node:test';
import { builtInScenarios, getScenarioAlerts, sanitizeRuns } from './scenarioCatalog.js';

test('every scenario raises an alert that selects one of its target devices', () => {
  for (const scenario of builtInScenarios) {
    assert.ok(['warning', 'danger'].includes(scenario.alert.level), scenario.code);
    assert.ok(scenario.alert.message.length, scenario.code);
    assert.ok(Object.hasOwn(scenario.equipmentLabels, scenario.alert.assetId), scenario.code);
  }
});

test('only running scenarios raise alerts, newest first, with both UPS messages', () => {
  const [first, second, third] = builtInScenarios;
  const runs = {
    [first.id]: { active: true, startedAt: '2026-12-22T01:00:00.000Z', targetIds: ['SRV-04'] },
    [second.id]: { active: false, startedAt: '2026-12-22T03:00:00.000Z', targetIds: ['SRV-04'] },
    [third.id]: { active: true, startedAt: '2026-12-22T02:00:00.000Z', targetIds: ['UPS-01'] },
  };
  const alerts = getScenarioAlerts(runs);
  assert.deepEqual(
    alerts.map(alert => alert.scenario.code),
    ['SC-03', 'SC-03', 'SC-01']
  );
  assert.equal(alerts[0].assetId, 'UPS-01');
  assert.equal(alerts[1].message, '전력 이중화 상실');
  const restarted = getScenarioAlerts({
    ...runs,
    [third.id]: { ...runs[third.id], startedAt: '2026-12-22T04:00:00.000Z' },
  });
  assert.notEqual(restarted[0].id, alerts[0].id);
});

test('older runs keep only fixed targets and include the matching PDU for each UPS', () => {
  const runs = sanitizeRuns({
    'mvp-cpu-overload': { active: true, targetIds: ['SRV-01', 'SRV-04'] },
    'mvp-ups-output': { active: true, targetIds: ['UPS-01', 'UPS-02'] },
  });
  assert.deepEqual(runs['mvp-cpu-overload'].targetIds, ['SRV-04']);
  assert.deepEqual(runs['mvp-ups-output'].targetIds, ['UPS-01', 'UPS-02', 'PDU-A', 'PDU-B']);
});
