export function equipmentStatusKey(status) {
  if (status === '주의') return 'warning';
  return status === '정상' ? 'normal' : 'fault';
}

export const equipmentStatusLabels = {
  all: '전체',
  normal: '정상',
  warning: '주의',
  fault: '장애',
};
