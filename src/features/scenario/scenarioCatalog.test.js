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

test('only running scenarios raise alerts, newest first, with a symptom-only SC-03 alert', () => {
  const [first, second, third] = builtInScenarios;
  const runs = {
    [first.id]: { active: true, startedAt: '2026-12-22T01:00:00.000Z', targetIds: ['WEB-01'] },
    [second.id]: { active: false, startedAt: '2026-12-22T03:00:00.000Z', targetIds: ['WEB-01'] },
    [third.id]: { active: true, startedAt: '2026-12-22T02:00:00.000Z', targetIds: ['WEB-01'] },
  };
  const alerts = getScenarioAlerts(runs);
  assert.deepEqual(
    alerts.map(alert => alert.scenario.code),
    ['SC-03', 'SC-01']
  );
  assert.equal(alerts[0].assetId, 'WEB-01');
  assert.equal(alerts[0].message, 'WEB-01 서비스 오류 발생');
  assert.doesNotMatch(JSON.stringify(alerts[0]), /방화벽|8080/);
  const restarted = getScenarioAlerts({
    ...runs,
    [third.id]: { ...runs[third.id], startedAt: '2026-12-22T04:00:00.000Z' },
  });
  assert.notEqual(restarted[0].id, alerts[0].id);
});

test('retired UPS runs are dropped and only affected devices are restored', () => {
  const third = builtInScenarios[2];
  const runs = sanitizeRuns({
    'mvp-cpu-overload': { active: true, targetIds: ['SRV-01', 'WEB-01'] },
    'mvp-ups-output': { active: true, targetIds: ['UPS-A01', 'UPS-B01'] },
    [third.id]: { active: true, targetIds: ['SRV-01', 'WEB-01', 'WEB-01'] },
  });
  assert.deepEqual(runs['mvp-cpu-overload'].targetIds, ['WEB-01']);
  assert.equal(runs['mvp-ups-output'], undefined);
  assert.deepEqual(runs[third.id].targetIds, ['WEB-01']);
});
