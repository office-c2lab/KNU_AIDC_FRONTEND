import { assetDisplayId } from '../digital-twin/scene/config/assetCatalog.js';

const labelsFor = ids => Object.fromEntries(ids.map(id => [id, assetDisplayId(id)]));
const serverLabels = labelsFor(['WEB-01']);

export const trainingAssetLabel = assetDisplayId;
export const WEB_FIREWALL_SCENARIO_ID = 'mvp-web-firewall';

export const builtInScenarios = [
  {
    id: 'mvp-cpu-overload',
    code: 'SC-01',
    name: '서버 CPU 과부하 대응',
    goal: 'Linux 서버를 관제하며 이상을 발견하고, SSH로 접속해 프로세스를 분석한 뒤 서비스를 복구하는 방법을 익힙니다.',
    faults: [
      'WEB-01에 제어된 CPU 부하 발생',
      '부하로 인한 서버 지표 변화',
      '필요 시 웹 서비스 응답 지연',
    ],
    steps: [
      'CPU 경보 확인',
      '장비 선택',
      'SSH 접속',
      'CPU·프로세스 점검',
      '비정상 프로세스 조치',
      '정상화 확인',
      '조치 기록',
    ],
    recovery: ['비정상 부하 해소', 'CPU 지표 정상 범위 복귀', '대상 서비스 정상 응답'],
    description: [
      '선택한 서버에서 특정 프로세스가 CPU를 과도하게 사용해 웹 서비스 응답이 느려집니다.',
      '교육생은 SSH로 서버에 접속해 원인 프로세스를 찾아 조치합니다.\n이후 CPU 사용률과 웹 서비스 응답이 정상으로 돌아왔는지 확인합니다.',
    ],
    equipmentLabels: serverLabels,
    // Notification text is "[twin.status] alert.message"; popupTitle is the 3D popup's line.
    alert: { level: 'danger', message: 'WEB-01 서비스 성능 저하', assetId: 'WEB-01' },
    popupTitle: '서비스 성능 저하',
    // How the run shows on its device in the 3D view and the equipment list.
    twin: {
      status: '장애',
      level: '높음',
      mode: 'thermal',
      temp: 9.5,
      power: 1.4,
      cpuPercent: 96,
      keepsOperating: true,
    },
    mock: {
      field: '서버·Linux',
      target: 'WEB-01',
      implementation: '실제 환경 (Docker Linux)',
      action: 'SSH 접속 → 프로세스 분석 → 비정상 프로세스 조치',
      completion: '부하 해소, CPU 정상 범위 복귀, 서비스 정상 응답',
      stage: '1단계 (최우선)',
    },
  },
  {
    id: 'mvp-login-anomaly',
    code: 'SC-02',
    name: '반복 로그인 실패 및 보안 설정 대응',
    goal: '인증 로그를 분석해 로그인 이상을 파악하고, 실제 보안 설정을 점검해 접근 통제를 올바르게 구성하는 방법을 익힙니다.',
    faults: [
      '격리된 환경에서 테스트 계정으로 반복 로그인 실패 발생',
      '보안 이벤트 수집 및 관제 경보 발생',
    ],
    steps: [
      '로그인 실패 확인',
      '인증 로그 확인',
      'SSH·Fail2ban 점검',
      '보안 설정 수정',
      '테스트 재실행',
      '탐지·차단 검증',
      '정상 접속 확인',
    ],
    recovery: ['탐지 정책 정상 동작', '테스트 대상 차단 조건 충족', '정상 관리 접속 유지'],
    description: [
      '선택한 서버에서 로그인 실패가 반복됩니다.\n자동 차단을 담당하는 Fail2ban의 설정에 문제가 있습니다.',
      '교육생은 인증 로그를 확인하고 차단 설정을 바로잡습니다.\n반복 실패 시 정상적으로 차단되는지, 정상 사용자는 계속 접속할 수 있는지 확인합니다.',
    ],
    equipmentLabels: serverLabels,
    alert: { level: 'danger', message: 'WEB-01 보안 이상 감지', assetId: 'WEB-01' },
    popupTitle: '보안 이상 감지',
    twin: {
      status: '보안 경보',
      level: '높음',
      mode: 'normal',
      temp: 0,
      power: 0,
      cpuShift: 4, // Repeated logins cost a little CPU.
      keepsOperating: true,
    },
    mock: {
      field: '정보보안',
      target: 'WEB-01, 격리된 보안 실습 환경',
      implementation: '실제 소프트웨어 (OpenSSH, Fail2ban)',
      action: '인증 로그 확인 → 설정 수정 → 테스트 이벤트로 차단 검증',
      completion: '탐지 정책 동작, 테스트 대상 차단, 정상 관리 접속 유지',
      stage: '2단계',
    },
  },
  {
    id: 'mvp-interserver-communication',
    code: 'SC-03',
    name: '서버 간 통신 장애 및 방화벽 정책 복구',
    goal: '서버 간 통신을 구간별로 점검하고, 방화벽 규칙을 수정해 서비스를 복구하는 방법을 익힙니다.',
    faults: [
      'SRV-01 방화벽에 잘못된 차단 규칙 추가',
      'WEB-01에서 SRV-01의 8080 포트 접속 실패',
      '웹 페이지 데이터 조회 실패',
    ],
    steps: [
      '장애 경보 확인',
      'WEB-01 접속',
      '서버 간 통신 점검',
      'SRV-01 접속',
      '방화벽 규칙 점검',
      '잘못된 규칙 수정',
      '통신 정상화 확인',
    ],
    recovery: [
      'WEB-01에서 SRV-01 데이터 조회 성공',
      '허용하지 않은 포트 차단 유지',
      '두 서버의 관리 접속 유지',
    ],
    description: [
      'SRV-01의 방화벽에 잘못된 차단 규칙이 추가되어 WEB-01이 데이터를 가져오지 못합니다.',
      '두 서버는 모두 켜져 있지만, 웹 페이지에 데이터가 표시되지 않습니다.',
    ],
    equipmentLabels: labelsFor(['WEB-01', 'SRV-01']),
    incidentAssetIds: ['WEB-01'],
    relatedEquipment: [{ id: 'SRV-01', state: '주의', why: '서버 간 통신 점검 필요' }],
    alert: { level: 'danger', message: 'WEB-01 서비스 오류 발생', assetId: 'WEB-01' },
    popupTitle: '서비스 오류',
    traineeTitle: 'WEB-01 데이터 조회 이상',
    twin: {
      status: '장애',
      level: '높음',
      mode: 'normal',
      temp: 0,
      power: 0,
      cpuShift: -12, // Requests that need SRV-01 fail early, so there is less work.
      keepsOperating: true,
    },
    mock: {
      field: '서버·네트워크',
      target: 'WEB-01, SRV-01 (2F 통합 전산층)',
    },
  },
  {
    id: WEB_FIREWALL_SCENARIO_ID,
    code: 'SC-04',
    name: 'WEB-01 방화벽 설정 오류 대응',
    goal: '방화벽 규칙을 점검하고, 필요한 서버에서만 서비스에 접속할 수 있도록 허용 출발지를 설정하는 방법을 익힙니다.',
    faults: ['서버 연동 포트(8080)에 잘못된 출발지 IP 등록', 'SRV-01에서 WEB-01 접속 실패'],
    steps: [
      '장애 확인',
      'SRV-01 IP 확인',
      'WEB-01 방화벽 열기',
      '규칙 점검',
      '허용 출발지 수정',
      '규칙 저장',
      '접속 정상화 확인',
    ],
    recovery: [
      'SRV-01에서만 WEB-01의 8080 포트 접속 허용',
      '관리용 SSH 접속은 내부 네트워크로 제한',
      '사용자 웹 접속(443)과 서버 상태 수집 규칙 유지',
    ],
    description: [
      'WEB-01의 방화벽에서 서버 연동 포트(8080)의 허용 출발지가 잘못 등록되어 있습니다.',
      '두 서버는 정상적으로 동작하지만, SRV-01에서 WEB-01에 접속하지 못합니다.',
    ],
    equipmentLabels: labelsFor(['WEB-01', 'SRV-01']),
    equipmentDetails: {
      'SRV-01': { name: '공통 서비스 서버' },
    },
    incidentAssetIds: ['WEB-01'],
    relatedEquipment: [{ id: 'SRV-01', state: '주의', why: 'WEB-01 접속 실패' }],
    alert: { level: 'danger', message: 'WEB-01 서비스 접속 실패', assetId: 'WEB-01' },
    popupTitle: '서비스 접속 실패',
    traineeTitle: 'WEB-01 서비스 접속 이상',
    twin: {
      status: '장애',
      level: '높음',
      mode: 'normal',
      temp: 0,
      power: 0,
      cpuShift: -15, // Blocked requests never reach the service.
      keepsOperating: true,
    },
    mock: {
      field: '서버·네트워크 보안',
      target: 'WEB-01, SRV-01 (2F 통합 전산층)',
    },
  },
];

export function scenarioIncidentAssetIds(scenario) {
  return scenario.incidentAssetIds ?? Object.keys(scenario.equipmentLabels);
}

// Discards runs for retired scenarios and targets outside the affected devices.
export function sanitizeRuns(saved) {
  const runs = {};
  for (const scenario of builtInScenarios) {
    const run = saved?.[scenario.id];
    if (!Array.isArray(run?.targetIds)) continue;
    const targetIds = scenarioIncidentAssetIds(scenario).filter(id => run.targetIds.includes(id));
    if (targetIds.length) runs[scenario.id] = { ...run, targetIds };
  }
  return runs;
}

// Alerts for running scenarios, newest first. Each run start is its own alert.
export function getScenarioAlerts(runs) {
  return builtInScenarios
    .filter(scenario => runs[scenario.id]?.active && runs[scenario.id].startedAt)
    .map(scenario => {
      const issuedAt = runs[scenario.id].startedAt;
      return {
        id: `${scenario.id}@${issuedAt}:0`,
        scenario: { code: scenario.code },
        issuedAt,
        status: scenario.twin.status,
        ...scenario.alert,
      };
    })
    .sort((a, b) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt));
}

// The twin incident a run raises on one of its target devices.
export function trainingIncidentId(scenario, assetId) {
  return `training-${scenario.code}-${assetId}`.toLowerCase();
}

// Twin incidents for every running scenario, one per target device.
export function getTrainingIncidents(runs) {
  return builtInScenarios.flatMap(scenario => {
    const run = runs[scenario.id];
    if (!run?.active) return [];
    const started = Number.isFinite(Date.parse(run.startedAt)) ? run.startedAt : null;
    return scenarioIncidentAssetIds(scenario)
      .filter(assetId => run.targetIds.includes(assetId))
      .map(assetId => ({ id: trainingIncidentId(scenario, assetId), started }));
  });
}

export function matchesSearch(query, ...fields) {
  const search = query.trim().toLowerCase();
  return fields.some(field => field?.toLowerCase().includes(search));
}
