export function equipmentStatusKey(status) {
  return status === '정상' ? 'normal' : 'fault';
}

export const equipmentStatusLabels = {
  all: '전체',
  normal: '정상',
  fault: '장애',
};
