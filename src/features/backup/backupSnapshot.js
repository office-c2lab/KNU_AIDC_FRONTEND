import { createMockStudentPractice } from '../dashboard/mockStudentPractice.js';

export const backupTargets = {
  settings: {
    label: '시스템 설정',
    description: '계정 정보와 역할, 방화벽 설정, 디지털 트윈 표시 설정',
  },
  operations: {
    label: '운영 데이터',
    description: '장비 목록, 시나리오와 감사 기록, 가상 운영 지표, 실습 이력',
  },
};

export function createBackupSnapshot({ targets, createdAt, accounts, twin, firewallRules }) {
  const data = {};
  if (targets.includes('settings')) {
    data.settings = {
      accounts: accounts.map(({ id, name, username, email, role, active }) => ({
        id,
        name,
        username,
        email,
        role,
        active,
      })),
      firewallRules,
      digitalTwin: { viewMode: twin.viewMode, utilities: twin.utilities },
    };
  }
  if (targets.includes('operations')) {
    const accountIds = new Set(accounts.map(account => account.id));
    data.operations = {
      equipment: twin.assetCatalog,
      activeIncidents: twin.incidents,
      auditEvents: twin.auditEvents,
      simulation: {
        elapsedSeconds: twin.simulationTime,
        energyKwhByAsset: twin.energyKwhByAsset,
        gpuHistory: twin.gpuHistory,
      },
      practiceHistory: createMockStudentPractice().filter(item => accountIds.has(item.accountId)),
    };
  }
  return {
    format: 'knu-aidc-backup',
    version: 1,
    source: 'browser-demo',
    createdAt,
    targets,
    data,
  };
}
