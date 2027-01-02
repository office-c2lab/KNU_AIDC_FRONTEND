import assert from 'node:assert/strict';
import test from 'node:test';
import { createMockBackups } from './mockBackups.js';

test('backup fixtures cover the history filters and only completed records have files', async () => {
  const now = Date.parse('2027-01-02T09:00:00.000Z');
  const { records, files } = createMockBackups(now);
  assert.equal(records.length, 8);
  assert.equal(new Set(records.map(record => record.id)).size, 8);
  assert.deepEqual(new Set(records.map(record => record.type)), new Set(['automatic', 'manual']));
  assert.deepEqual(
    new Set(records.map(record => record.status)),
    new Set(['running', 'waiting', 'success', 'failure'])
  );
  assert.ok(records.every(record => record.sample && Date.parse(record.createdAt) <= now));
  assert.ok(records.some(record => Date.parse(record.createdAt) < now - 30 * 86_400_000));

  for (const record of records) {
    const file = files.get(record.id);
    if (record.status !== 'success') {
      assert.equal(file, undefined);
      continue;
    }
    assert.equal(file.size, record.bytes);
    const data = JSON.parse(await file.text());
    assert.equal(data.source, 'mock-example');
    assert.equal(data.createdAt, record.createdAt);
    assert.deepEqual(Object.keys(data.data), record.targets);
  }
});
