import { DEFAULT_ASSET_CATALOG, assetDisplayId } from './assetCatalog.js';
import { SCENARIO_TEMPLATES } from './scenarioTemplates.js';
import {
  builtInScenarios,
  scenarioIncidentAssetIds,
  trainingIncidentId,
} from '../../../scenario/scenarioCatalog.js';

const REPRESENTATIVE_SCENARIOS = [
  {
    id: 'gpu',
    title: 'GPU 서버 과열',
    category: 'AI 서버',
    asset: 'GPU-03',
    status: '장애',
    level: '높음',
    zone: 'gpu',
    mode: 'thermal',
    condition: 'GPU 랙 온도가 설정 임계치를 초과했습니다.',
    cause: '공랭 경로와 GPU 부하를 동시에 확인해야 합니다.',
    impact: '2F GPU 존의 추론·학습 워크로드 성능 저하 가능',
    checks: [
      'GPU-03 온도·팬·부하 확인',
      'CRAC-03 공급 공기 온도 확인',
      '부하 조정 후 온도 안정화 검증',
    ],
    related: [],
    temp: 13.7,
    power: 0.85,
  },
  {
    id: 'server',
    title: '일반 서버 전원 이상',
    category: '범용 서버',
    asset: 'WEB-01',
    status: '장애',
    level: '높음',
    zone: 'general',
    mode: 'normal',
    condition: '서버 노드 전원 공급이 불안정해 응답이 중단되었습니다.',
    cause: '해당 서버의 이중 전원·PDU 접속·전원 모듈을 점검합니다.',
    impact: '2F 서버 존의 웹·데이터베이스 실습 서비스 영향 가능',
    checks: [
      'WEB-01 전원 모듈과 LED 확인',
      '호스트 이중화 및 서비스 상태 확인',
      '전원 복구 후 서비스 응답 검증',
    ],
    related: [],
    temp: -2,
    power: -3.6,
  },
  {
    id: 'network',
    title: '코어 네트워크 장애',
    category: '네트워크',
    asset: 'CORE-01',
    status: '장애',
    level: '긴급',
    zone: 'network',
    mode: 'normal',
    condition: '코어 스위치의 주요 업링크가 끊겨 통신 경로에 장애가 발생했습니다.',
    cause: '광모듈·업링크·링크 이중화 경로를 점검합니다.',
    impact: '2F 네트워크·보안 존을 경유하는 일부 서비스 연결 장애 가능',
    checks: [
      'CORE-01 링크 및 광수신 상태 확인',
      'FW-01·WAN-01 우회 경로 확인',
      '통신 정상화 및 지연 시간 검증',
    ],
    related: [],
    temp: 1.8,
    power: -0.6,
  },
  {
    id: 'ups',
    title: 'UPS 전원 계통 이상',
    category: '전력',
    asset: 'UPS-A01',
    status: '장애',
    level: '긴급',
    zone: 'power',
    mode: 'power',
    condition: 'UPS A계통에서 이상이 감지되었습니다.',
    cause: '배터리 방전·바이패스·계통 이중화 상태를 확인합니다.',
    impact: 'A계통 영향 가능 · UPS-B01 정상 운영은 유지',
    checks: [
      'UPS-A01 출력 및 바이패스 상태 확인',
      'BAT-01 배터리 잔량 확인',
      'UPS-B01 이중화와 부하 분담 검증',
    ],
    related: [],
    temp: 8.8,
    power: 0.65,
  },
  {
    id: 'cdu',
    title: 'CDU 냉각수 유량 저하',
    category: '액체냉각',
    asset: 'CDU-01',
    status: '장애',
    level: '긴급',
    zone: 'gpu',
    mode: 'coolant',
    condition: 'CDU 1차·2차 루프의 유량 차이가 커졌습니다.',
    cause: '펌프·밸브·필터·누수 센서를 점검합니다.',
    impact: '2F 액체냉각 GPU 존의 열 배출 저하 가능',
    checks: [
      'CDU-01 유량·압력·누수 센서 확인',
      'LIQ-GPU-01 냉각 상태 확인',
      '냉각 계통 정상 유량 및 GPU 온도 검증',
    ],
    related: [],
    temp: 6.5,
    power: 0.4,
  },
  {
    id: 'chiller',
    title: '냉동기 성능 저하',
    category: '냉각 플랜트',
    asset: 'CH-01',
    status: '장애',
    level: '높음',
    zone: 'cooling',
    mode: 'coolant',
    condition: '냉동기 출수 온도가 목표치보다 높게 측정되었습니다.',
    cause: '냉동기·펌프·예비 냉동기 운전 상태를 확인합니다.',
    impact: '냉각 공급능력 저하 가능 · CH-02 예비 용량 확인',
    checks: [
      'CH-01 출수 온도 및 운전 부하 확인',
      'PUMP-01·CDU-01 연계 상태 확인',
      'CH-02 활용 후 출수 온도 안정화 검증',
    ],
    related: [],
    temp: 9.5,
    power: 1.2,
  },
  {
    id: 'firewall',
    title: '방화벽 정책 경보',
    category: '네트워크 보안',
    asset: 'FW-01',
    status: '보안 경보',
    level: '높음',
    zone: 'network',
    mode: 'normal',
    condition: '가상 방화벽에서 접근 정책 위반 경보가 표시되었습니다.',
    cause: '등록된 정책, 가상 이벤트 기록 및 관련 장비 상태를 확인합니다.',
    impact: 'SOC 경보 확인 및 보안망 연결 상태 점검 필요',
    checks: [
      'FW-01 가상 정책 경보 확인',
      'SEC-SW-01 보안망 상태 및 SOC-OPS-01 이벤트 확인',
      '경보 처리 결과 및 정상 통신 상태 검증',
    ],
    related: [],
    temp: 0,
    power: 0,
  },
  {
    id: 'noc',
    title: 'NOC 관제 화면 장애',
    category: '관제 시스템',
    asset: 'NOC-WALL-01',
    status: '장애',
    level: '높음',
    zone: 'noc',
    mode: 'normal',
    condition: '3F NOC 모니터 월의 일부 영상 입력이 중단되었습니다.',
    cause: '디스플레이 신호·관제 PC·데이터 수집 경로를 점검합니다.',
    impact: '시설 자체 운전은 지속 · 관제 가시성 저하',
    checks: [
      'NOC-WALL-01 영상 입력 점검',
      'NOC-OPS-01 대체 관제 경로 전환',
      '모니터 월 표시 복구 및 이벤트 동기화 검증',
    ],
    related: [],
    temp: 0,
    power: -0.8,
  },
];

export function buildScenarios(assets) {
  const representatives = new Map(REPRESENTATIVE_SCENARIOS.map(item => [item.asset, item]));
  const assetIds = new Set(assets.map(asset => asset.id));
  const generated = assets
    .filter(asset => !representatives.has(asset.id))
    .map(asset => {
      const template = SCENARIO_TEMPLATES[asset.type];
      if (!template)
        throw new Error(`시나리오 유형이 등록되지 않았습니다: ${asset.type} (${asset.id})`);
      return {
        ...template,
        id: `asset-${asset.id.toLowerCase()}`,
        asset: asset.id,
        zone: asset.zone,
        category: asset.type,
        status: '장애',
        title: `${assetDisplayId(asset.id)} ${template.title}`,
        condition: `${asset.name}: ${template.condition}`,
        impact: `${asset.location || asset.floor || '해당 구역'} · ${template.impact}`,
        checks: template.checks.map(check => `${assetDisplayId(asset.id)} · ${check}`),
        // Do not infer wiring or physical dependencies from proximity alone.
        related: [],
      };
    });
  const included = REPRESENTATIVE_SCENARIOS.filter(item => assetIds.has(item.asset)).map(item => ({
    ...item,
    related: item.related.filter(asset => assetIds.has(asset.id)),
  }));
  return [...included, ...generated];
}

export const SCENARIOS = buildScenarios(DEFAULT_ASSET_CATALOG);

// Admin-run training scenarios use preset equipment and stay out of the per-device controls.
export function buildTrainingScenarios(trainings, assets) {
  return trainings.flatMap(training => {
    const targets = scenarioIncidentAssetIds(training);
    const symptom = training.traineeTitle && training.alert.message;
    return assets
      .filter(asset => targets.includes(asset.id))
      .map(({ id: assetId, zone }) => {
        return {
          ...training.twin,
          id: trainingIncidentId(training, assetId),
          training: training.id,
          code: training.code,
          title: `${training.code} ${training.traineeTitle ?? training.name}`,
          category: training.mock?.field ?? '교육 시나리오',
          asset: assetId,
          zone,
          condition: symptom || training.faults[0],
          cause: symptom || training.description[0],
          impact: symptom || training.faults.slice(1).join(' · ') || training.faults[0],
          checks: symptom ? [] : training.steps,
          related: (training.relatedEquipment ?? []).filter(item =>
            assets.some(asset => asset.id === item.id)
          ),
        };
      });
  });
}

export const TRAINING_SCENARIOS = buildTrainingScenarios(builtInScenarios, DEFAULT_ASSET_CATALOG);
export const SCENARIO_BY_ID = new Map(
  [...SCENARIOS, ...TRAINING_SCENARIOS].map(scenario => [scenario.id, scenario])
);
export const isTrainingIncident = id => Boolean(SCENARIO_BY_ID.get(id)?.training);

export function getTrainingRuns(incidents) {
  const runs = {};
  for (const incident of incidents) {
    const scenario = SCENARIO_BY_ID.get(incident.id);
    if (!scenario?.training) continue;
    const run = (runs[scenario.training] ??= {
      active: true,
      startedAt: new Date(incident.started).toISOString(),
      targetIds: [],
    });
    run.targetIds.push(scenario.asset);
  }
  return runs;
}
