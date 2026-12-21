export function isScenarioAuditEvent(event) {
  return Boolean(event.scenarioId) || /^(전체 초기화|모든 시나리오 종료)/.test(event.action ?? '');
}

export function formatScenarioAuditAction(action) {
  return (action ?? '').replace(/^전체 초기화/, '모든 시나리오 종료');
}
