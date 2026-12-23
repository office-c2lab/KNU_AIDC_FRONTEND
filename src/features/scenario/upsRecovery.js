import { builtInScenarios, trainingIncidentId } from './scenarioCatalog.js';

export const UPS_SCENARIO_ID = 'mvp-ups-output';
const upsScenario = builtInScenarios.find(item => item.id === UPS_SCENARIO_ID);

// Devices of the A feed that open the recovery panel while SC-03 runs on them.
const RECOVERY_DEVICES = new Set(['UPS-A01', 'PDU-A']);

export const canRecoverUps = (asset, incidentIds) =>
  RECOVERY_DEVICES.has(asset?.id) && incidentIds.has(trainingIncidentId(upsScenario, asset.id));

// The recovery runs in this order; `object` carries the right Korean particle.
export const RECOVERY_STEPS = [
  {
    id: 'reset',
    label: '경보 초기화',
    object: '경보 초기화를',
    log: 'UPS-A01 인버터 고장 경보를 초기화했습니다.',
  },
  {
    id: 'inverter',
    label: '인버터 재기동',
    object: '인버터 재기동을',
    log: '인버터가 정상 기동했습니다. 출력 전압 220V를 확인했습니다.',
  },
  {
    id: 'transfer',
    label: '부하 인버터 복귀',
    object: '부하 인버터 복귀를',
    log: 'UPS-A01이 PDU-A에 다시 전력을 공급합니다.',
  },
];

// Panel readings after `done` steps.
export function upsReadings(done) {
  const restored = done >= RECOVERY_STEPS.length;
  return {
    restored,
    rows: [
      { label: '입력 전원', value: '정상 · 380V', state: 'ok' },
      { label: '배터리', value: '정상 · 충전 100%', state: 'ok' },
      {
        label: '인버터',
        value: done === 0 ? '고장 경보' : done === 1 ? '정지 · 재기동 대기' : '정상 운전',
        state: done === 0 ? 'fault' : done === 1 ? 'warn' : 'ok',
      },
      {
        label: '출력',
        value: restored ? '정상 · 부하 42%' : done === 2 ? '대기 · 부하 0%' : '중단 · 부하 0%',
        state: restored ? 'ok' : done === 2 ? 'warn' : 'fault',
      },
      { label: '바이패스', value: '대기', state: 'ok' },
      {
        label: 'UPS-B01',
        value: restored ? '정상 · 부하 42%' : '단독 공급 · 부하 84%',
        state: restored ? 'ok' : 'warn',
      },
    ],
  };
}
