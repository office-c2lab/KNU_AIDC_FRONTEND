import { mockAccounts } from '../demo/mockAccounts.js';
import { DEFAULT_ASSET_CATALOG } from '../digital-twin/scene/config/assetCatalog.js';
import { collectOperatingSnapshot } from '../digital-twin/operatingSnapshot.js';
import { FIREWALL_RULES_BY_RACK } from '../firewall-policy/firewallRules.js';
import { backupName } from './backupHistory.js';
import { createBackupSnapshot } from './backupSnapshot.js';

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const seoulOffset = 9 * hour;
const full = ['settings', 'operations'];
const settings = ['settings'];
const operations = ['operations'];

function createMockFile(entry, elapsedSeconds) {
  const snapshot = collectOperatingSnapshot(DEFAULT_ASSET_CATALOG, [], elapsedSeconds);
  const readings = Object.values(snapshot.byAsset);
  const backup = createBackupSnapshot({
    targets: entry.targets,
    createdAt: entry.createdAt,
    accounts: mockAccounts,
    firewallRules: FIREWALL_RULES_BY_RACK,
    twin: {
      viewMode: 'normal',
      utilities: { power: false, coolant: false },
      assetCatalog: DEFAULT_ASSET_CATALOG,
      incidents: [],
      auditEvents: [],
      simulationTime: elapsedSeconds,
      energyKwhByAsset: Object.fromEntries(
        readings.map(({ id, power }) => [id, Math.round((power * elapsedSeconds) / 36) / 100])
      ),
      gpuHistory: Object.fromEntries(
        readings
          .filter(item => item.type === 'GPU SERVER RACK')
          .map(({ id, gpuPercent, operatingData }) => [
            id,
            [
              {
                simulationTime: elapsedSeconds,
                gpuPercent,
                gpuChipTempC: operatingData.values.gpuChipTempC,
              },
            ],
          ])
      ),
    },
  });

  if (backup.data.operations) {
    const cutoff = Date.parse(entry.createdAt);
    backup.data.operations.practiceHistory = backup.data.operations.practiceHistory.flatMap(
      item => {
        const records = item.records.filter(record => record.startedAt.getTime() <= cutoff);
        return records.length ? [{ ...item, records }] : [];
      }
    );
  }

  return new Blob([JSON.stringify({ ...backup, source: 'mock-example' }, null, 2)], {
    type: 'application/json',
  });
}

export function createMockBackups(now) {
  const recent = Math.floor(now / hour) * hour;
  const midnight = Math.floor((now + seoulOffset) / day) * day - seoulOffset;
  const scheduled = daysAgo => midnight - daysAgo * day + 3 * hour;
  const examples = [
    { at: recent - 8 * minute, type: 'automatic', status: 'running', targets: full },
    {
      at: recent - 24 * minute,
      type: 'manual',
      status: 'failure',
      targets: operations,
      failure: '운영 데이터 수집 시간이 초과되었습니다.',
    },
    { at: recent - 46 * minute, type: 'manual', status: 'waiting', targets: settings },
    { at: scheduled(1), type: 'automatic', status: 'success', targets: full },
    {
      at: scheduled(2) + 13 * hour + 20 * minute,
      type: 'manual',
      status: 'success',
      targets: operations,
    },
    { at: scheduled(4), type: 'automatic', status: 'success', targets: settings },
    {
      at: scheduled(10),
      type: 'automatic',
      status: 'failure',
      targets: full,
      failure: '저장 공간 부족으로 백업을 완료하지 못했습니다.',
    },
    { at: scheduled(34), type: 'automatic', status: 'success', targets: operations },
  ];
  const files = new Map();
  const records = examples.map(({ at, type, status, targets, failure }, index) => {
    const createdAt = new Date(at).toISOString();
    const name = backupName(createdAt);
    const id = `sample-backup-${index + 1}`;
    const entry = {
      id,
      name,
      type,
      status,
      targets,
      actor: type === 'automatic' ? '시스템' : index === 4 ? '박수현' : '시스템 관리자',
      createdAt,
      sample: true,
    };
    if (status !== 'success') return failure ? { ...entry, failure } : entry;
    const file = createMockFile(entry, 120 + index * 90);
    files.set(id, file);
    return { ...entry, bytes: file.size, fileName: `${name}_sample.json` };
  });

  return { records, files };
}
