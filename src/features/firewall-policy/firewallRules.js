import { SRV_01_PRACTICE_IP } from '../digital-twin/scene/config/assetCatalog.js';

export const FIREWALL_PRACTICE_RACK_ID = 'WEB-01';

const ssh = { port: 22, source: '10.10.0.0/24', description: '관리용 SSH' };
const monitoring = { port: 9090, source: '10.10.0.30/32', description: '서버 상태 수집' };

export const FIREWALL_RULES_BY_RACK = {
  'WEB-01': [
    ssh,
    { port: 443, source: '0.0.0.0/0', description: '사용자 웹 접속' },
    { port: 8080, source: `${SRV_01_PRACTICE_IP}/32`, description: '공통 서비스 서버 연동' },
    monitoring,
  ],
  'SRV-01': [
    ssh,
    { port: 8080, source: '10.10.0.0/24', description: '내부 데이터 서비스' },
    monitoring,
  ],
};

export const FIREWALL_PRACTICE_RULES = FIREWALL_RULES_BY_RACK[FIREWALL_PRACTICE_RACK_ID].map(
  rule => (rule.port === 8080 ? { ...rule, source: '10.10.0.21/32' } : rule)
);

export function isFirewallPracticeRecovered(sources) {
  return FIREWALL_RULES_BY_RACK[FIREWALL_PRACTICE_RACK_ID].every(
    (rule, index) => sources[index] === rule.source
  );
}

export function isIPv4Cidr(source) {
  if (typeof source !== 'string') return false;
  const parts = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(source);
  return (
    !!parts && parts.slice(1, 5).every(octet => Number(octet) <= 255) && Number(parts[5]) <= 32
  );
}

export function normalizeFirewallSource(source) {
  const value = source.trim();
  return value.includes('/') ? value : `${value}/32`;
}

export function isFirewallSources(sources, rules = FIREWALL_PRACTICE_RULES) {
  return (
    Array.isArray(sources) &&
    sources.length === rules.length &&
    rules.every((_, index) => isIPv4Cidr(sources[index]))
  );
}
