import assert from 'node:assert/strict';
import test from 'node:test';
import { trainingIncidentId, builtInScenarios } from './scenarioCatalog.js';
import { RECOVERY_STEPS, UPS_SCENARIO_ID, canRecoverUps, upsReadings } from './upsRecovery.js';

const scenario = builtInScenarios.find(item => item.id === UPS_SCENARIO_ID);

test('only the A feed opens the UPS recovery, and only while SC-03 runs on it', () => {
  const running = new Set([
    trainingIncidentId(scenario, 'UPS-A01'),
    trainingIncidentId(scenario, 'UPS-B01'),
  ]);
  assert.equal(canRecoverUps({ id: 'UPS-A01' }, running), true);
  assert.equal(canRecoverUps({ id: 'UPS-B01' }, running), false);
  assert.equal(canRecoverUps({ id: 'UPS-A01' }, new Set()), false);
});

test('redundancy is restored only after every recovery step', () => {
  for (let done = 0; done < RECOVERY_STEPS.length; done++) {
    assert.equal(upsReadings(done).restored, false);
  }
  const final = upsReadings(RECOVERY_STEPS.length);
  assert.equal(final.restored, true);
  assert.ok(final.rows.every(row => row.state === 'ok'));
});
