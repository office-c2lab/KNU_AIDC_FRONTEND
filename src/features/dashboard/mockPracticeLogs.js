// These examples belong to the history page only.
const sessions = [
  ['gpu', 33],
  ['network', 88],
  ['ups', 162],
  ['firewall', 310],
  ['cdu', 470],
  ['server', 1510],
  ['chiller', 2880],
];
const actions = [
  ['장애 발생', 'danger', 0],
  ['확인 단계 완료', 'info', 1],
  ['원인 분석 단계 완료', 'info', 3],
  ['복구 조치 단계 완료', 'info', 7],
  ['시나리오 종료', 'success', 10],
];

export function createMockPracticeLogs(baseTime) {
  return sessions.flatMap(([scenarioId, minutesAgo], session) =>
    actions.map(([action, kind, minute], index) => ({
      id: `mock-practice-${session}-${index}`,
      timestamp: new Date(baseTime - (minutesAgo - minute) * 60_000).toISOString(),
      scenarioId,
      action: scenarioId === 'firewall' && kind === 'danger' ? '보안 경보 발생' : action,
      kind,
      mock: true,
    }))
  );
}
