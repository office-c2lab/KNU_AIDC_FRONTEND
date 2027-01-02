import assert from 'node:assert/strict';
import test from 'node:test';
import { backupName, formatBackupTime } from './backupHistory.js';

test('backup names and displayed times use the same Seoul date around midnight', () => {
  const createdAt = '2026-12-30T15:02:18.000Z';
  assert.equal(backupName(createdAt), 'backup_20261231_000218');
  assert.equal(formatBackupTime(createdAt), '2026.12.31 00:02');
});
