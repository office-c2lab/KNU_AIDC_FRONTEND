const mockRunsKey = 'knu-aidc-admin-scenarios-mock-runs';

const serverLabels = { 'SRV-04': 'WEB-01' };

export const builtInScenarios = [
  {
    id: 'mvp-cpu-overload',
    code: 'SC-01',
    name: '서버 CPU 과부하 대응',
    goal: 'Linux 서버를 관제하며 이상을 발견하고, SSH로 접속해 프로세스를 분석하고 서비스를 복구하는 방법을 익힙니다.',
    faults: [
      'WEB-01에 제한된 CPU 부하 발생',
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
      '교육생은 SSH로 서버에 접속해 원인 프로세스를 찾아 조치합니다.\n그다음 CPU 사용률과 웹 서비스 응답이 정상으로 돌아왔는지 확인합니다.',
    ],
    equipmentTypes: ['SERVER RACK', 'GPU SERVER RACK'],
    equipmentLabels: serverLabels,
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
    goal: '인증 로그를 분석해 로그인 이상을 파악하고, 실제 보안 설정을 점검해 접근 통제를 올바르게 설정하는 방법을 익힙니다.',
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
    recovery: ['탐지 정책 정상 동작', '테스트 대상에 대한 차단 조건 충족', '정상 관리 접속 유지'],
    description: [
      '선택한 서버에서 로그인 실패가 반복됩니다.\n자동 차단을 담당하는 Fail2ban의 설정에 문제가 있습니다.',
      '교육생은 인증 로그를 확인하고 차단 설정을 바로잡습니다.\n반복된 실패가 차단되는지, 정상 사용자는 계속 접속할 수 있는지 확인합니다.',
    ],
    equipmentTypes: ['SERVER RACK'],
    equipmentLabels: serverLabels,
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
    id: 'mvp-ups-output',
    code: 'SC-03',
    name: 'UPS 출력 장애 및 전력 이중화 복구',
    goal: 'UPS 상태를 점검하고 전력 계통을 이해하며, UPS 장애에 대응해 전력 이중화를 복구하는 방법을 익힙니다.',
    faults: [
      'UPS-A01 출력 장애 발생',
      '전력 이중화 상실 경고',
      'UPS-B01을 통해 서비스는 정상 운영',
    ],
    steps: [
      '전력 경보 확인',
      'UPS-A01 선택',
      '상태·출력 확인',
      'A/B 계통 확인',
      '가상 복구 수행',
      '이중화 확인',
      '서비스 상태 확인',
    ],
    recovery: ['UPS-A 출력 정상화', '전력 이중화 상태 복구', '연결된 서비스 운영 상태 정상'],
    description: [
      'UPS 한 대의 출력이 끊겨 남은 UPS가 서비스에 필요한 전력을 모두 공급합니다.\n이때 서비스는 한 전력 계통에만 의존합니다.',
      '교육생은 A·B 전력 계통의 상태를 점검하고 가상 복구를 진행합니다.\n복구 후 두 계통이 모두 정상인지 확인합니다.',
    ],
    equipmentTypes: ['UPS'],
    equipmentLabels: { 'UPS-01': 'UPS-A01', 'UPS-02': 'UPS-B01' },
    mock: {
      field: '전력',
      target: 'UPS-A01, UPS-B01, PDU A/B',
      implementation: '소프트웨어 시뮬레이터',
      action: 'UPS 패널 확인 → A/B 계통 확인 → 가상 복구 절차 수행',
      completion: 'UPS-A 출력 정상화, 이중화 복구, 서비스 정상',
      stage: '3단계',
    },
  },
];

export function readMockRuns() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(mockRunsKey) ?? '{}');
    const runs = {};
    for (const { id } of builtInScenarios) {
      const run = saved?.[id];
      if (!Array.isArray(run?.targetIds) || !run.targetIds.length) continue;
      if (run.targetIds.every(targetId => typeof targetId === 'string')) runs[id] = run;
    }
    return runs;
  } catch {
    return {};
  }
}

export function saveMockRuns(runs) {
  try {
    sessionStorage.setItem(mockRunsKey, JSON.stringify(runs));
  } catch {
    // Keep the current preview usable when session storage is unavailable.
  }
}

export function matchesSearch(query, ...fields) {
  const search = query.trim().toLowerCase();
  return fields.some(field => field?.toLowerCase().includes(search));
}
