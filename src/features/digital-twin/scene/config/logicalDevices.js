// Planning definitions only. Physical registration and terminal targets use the rack IDs.
export const LOGICAL_DEVICES_BY_RACK = {
  'SRV-01': [
    { id: 'SIEM-01', name: '보안 이벤트 분석' },
    { id: 'LOG-01', name: '로그 수집' },
  ],
  'WEB-01': [
    { id: 'WEB-SVC-01', name: '웹 서비스' },
    { id: 'DB-01', name: '데이터베이스' },
  ],
  'GPU-01': [{ id: 'AI-INF-01', name: 'AI 추론' }],
  'GPU-03': [{ id: 'AI-TRAIN-01', name: 'AI 학습' }],
  'LIQ-GPU-01': [{ id: 'AI-LIQ-01', name: '액체냉각 AI 워크로드' }],
};
