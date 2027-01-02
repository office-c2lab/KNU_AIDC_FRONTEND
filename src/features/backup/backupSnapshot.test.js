import assert from 'node:assert/strict';
import test from 'node:test';
import { createBackupSnapshot } from './backupSnapshot.js';

const input = {
  createdAt: '2026-12-21T12:00:00.000Z',
  accounts: [
    {
      id: 'admin',
      name: '관리자',
      username: 'admin',
      email: '',
      role: 'admin',
      active: true,
      password: 'demo-password-verifier',
    },
    {
      id: 'mock-2024102141',
      name: '김민준',
      username: '2024102141',
      role: 'student',
      active: true,
    },
  ],
  twin: {
    viewMode: 'normal',
    utilities: { power: true },
    assetCatalog: [{ id: 'GPU-01' }],
    incidents: [],
    auditEvents: [],
    simulationTime: 12,
    energyKwhByAsset: { 'GPU-01': 0.2 },
    gpuHistory: {},
    terminalTabs: [{ sessionId: 'private-session' }],
  },
  firewallRules: {},
};

test('a settings backup contains the selected settings and omits credentials and operating data', () => {
  const snapshot = createBackupSnapshot({ ...input, targets: ['settings'] });
  assert.deepEqual(Object.keys(snapshot.data), ['settings']);
  assert.equal(snapshot.data.settings.accounts[0].role, 'admin');
  assert.equal(snapshot.data.settings.digitalTwin.utilities.power, true);
  assert.doesNotMatch(JSON.stringify(snapshot), /demo-password-verifier|private-session/);
});

test('an operations backup includes current readings and practice records for the current roster', () => {
  const snapshot = createBackupSnapshot({ ...input, targets: ['operations'] });
  assert.deepEqual(Object.keys(snapshot.data), ['operations']);
  const operations = snapshot.data.operations;
  assert.equal(operations.equipment[0].id, 'GPU-01');
  assert.equal(operations.simulation.elapsedSeconds, 12);
  assert.deepEqual(
    operations.practiceHistory.map(item => item.accountId),
    ['mock-2024102141']
  );
  assert.doesNotMatch(JSON.stringify(snapshot), /demo-password-verifier|private-session/);
});
