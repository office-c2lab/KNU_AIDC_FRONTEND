import { SRV_01_PRACTICE_IP } from '../digital-twin/scene/config/assetCatalog.js';

export const FIREWALL_PRACTICE_RACK_ID = 'WEB-01';

const ssh = { port: 22, source: '203.0.113.0/24', description: '관리용 SSH' };
const monitoring = { port: 9090, source: '203.0.113.30/32', description: '서버 상태 수집' };

export const FIREWALL_RULES_BY_RACK = {
  'WEB-01': [
    ssh,
    { port: 443, source: '0.0.0.0/0', description: '사용자 웹 접속' },
    { port: 8080, source: `${SRV_01_PRACTICE_IP}/32`, description: '공통 서비스 서버 연동' },
    monitoring,
  ],
  'SRV-01': [
    ssh,
    { port: 8080, source: '203.0.113.0/24', description: '내부 데이터 서비스' },
    monitoring,
  ],
};

export const FIREWALL_PRACTICE_RULES = FIREWALL_RULES_BY_RACK[FIREWALL_PRACTICE_RACK_ID].map(
  rule => (rule.port === 8080 ? { ...rule, source: '203.0.113.21/32' } : rule)
);

// Each expected port must allow exactly its expected source. A port open to everyone cannot be
// widened further, and rules on other ports are outside this practice.
export function isFirewallPracticeRecovered(rules) {
  return FIREWALL_RULES_BY_RACK[FIREWALL_PRACTICE_RACK_ID].every(expected => {
    const sources = rules.filter(rule => rule.port === expected.port).map(rule => rule.source);
    return (
      sources.includes(expected.source) &&
      (expected.source === '0.0.0.0/0' || sources.every(source => source === expected.source))
    );
  });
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

export function isFirewallPort(port) {
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

export function isFirewallRules(rules) {
  return (
    Array.isArray(rules) &&
    rules.every(
      rule =>
        isFirewallPort(rule?.port) &&
        isIPv4Cidr(rule.source) &&
        typeof rule.description === 'string'
    ) &&
    new Set(rules.map(rule => `${rule.port} ${rule.source}`)).size === rules.length
  );
}

// Saved rules, or undefined when unusable. Older saves hold only the sources of the default rules.
export function readFirewallRules(saved, defaults) {
  const isOldFormat =
    Array.isArray(saved) &&
    saved.length === defaults.length &&
    saved.every(item => typeof item === 'string');
  const rules = isOldFormat
    ? defaults.map((rule, index) => ({ ...rule, source: saved[index] }))
    : saved;
  return isFirewallRules(rules) ? rules : undefined;
}
