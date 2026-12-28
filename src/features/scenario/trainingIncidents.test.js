import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_ASSET_CATALOG,
  SRV_01_PRACTICE_IP,
} from '../digital-twin/scene/config/assetCatalog.js';
import {
  getTrainingRuns,
  SCENARIO_BY_ID,
  TRAINING_SCENARIOS,
} from '../digital-twin/scene/config/scenarioConfig.js';
import { createIncidentSelectors } from '../digital-twin/scene/systems/createIncidentSelectors.js';
import { digitalTwinStore } from '../../stores/digitalTwinStore.js';
import {
  saveFirewallPracticeRules,
  startFirewallPractice,
  stopFirewallPractice,
  useFirewallSettingsStore,
} from '../firewall-policy/firewallStore.js';
import {
  FIREWALL_PRACTICE_RULES,
  FIREWALL_RULES_BY_RACK,
  isFirewallPracticeRecovered,
  isFirewallRules,
  normalizeFirewallSource,
  readFirewallRules,
} from '../firewall-policy/firewallRules.js';
import {
  builtInScenarios,
  getScenarioAlerts,
  getTrainingIncidents,
  scenarioIncidentAssetIds,
  WEB_FIREWALL_SCENARIO_ID,
} from './scenarioCatalog.js';
import { rackHasTerminal } from '../digital-twin/openRackTerminalById.js';

const [cpu, login, communication, firewall] = builtInScenarios;
const startedAt = '2026-12-22T01:00:00.000Z';

test('each target device of each scenario has a complete twin scenario', () => {
  const assetIds = new Set(DEFAULT_ASSET_CATALOG.map(asset => asset.id));
  for (const training of builtInScenarios) {
    const targets = scenarioIncidentAssetIds(training);
    assert.ok(targets.length, training.code);
    for (const assetId of targets) {
      const scenario = TRAINING_SCENARIOS.find(
        item => item.training === training.id && item.asset === assetId
      );
      assert.ok(scenario, `${training.code} ${assetId}`);
      for (const key of ['title', 'condition', 'cause', 'impact', 'status', 'level', 'zone'])
        assert.ok(scenario[key]?.length, `${scenario.id}: missing ${key}`);
      assert.ok(scenario.related.every(item => assetIds.has(item.id)));
    }
  }
});

test('CPU overload and login alerts show distinct states while WEB-01 stays online', () => {
  const web = DEFAULT_ASSET_CATALOG.find(asset => asset.id === 'WEB-01');
  const srv = DEFAULT_ASSET_CATALOG.find(asset => asset.id === 'SRV-01');
  const selectorsFor = incidents =>
    createIncidentSelectors({
      clock: { elapsedTime: 0 },
      activeIncidents: new Map(incidents.map(incident => [incident.id, incident])),
      scenarioById: SCENARIO_BY_ID,
    });
  const baselineCpu = selectorsFor([]).getOperatingData(web).values.cpuPercent;
  for (const [scenario, status, operatingState] of [
    [cpu, '장애', '성능 저하'],
    [login, '보안 경보', '보안 확인'],
  ]) {
    const runs = { [scenario.id]: { active: true, startedAt, targetIds: [web.id] } };
    const selectors = selectorsFor(getTrainingIncidents(runs));
    assert.equal(selectors.getAssetStatus(web), status);
    assert.equal(getScenarioAlerts(runs)[0].status, status);
    assert.equal(selectors.getAssetStatus(srv), '정상');
    const telemetry = selectors.getOperatingData(web).values;
    assert.equal(telemetry.operatingState, operatingState);
    if (scenario === cpu) assert.ok(telemetry.cpuPercent > baselineCpu);
    else assert.equal(Math.round(telemetry.cpuPercent - baselineCpu), 4);
  }
});

test('SC-03 marks WEB-01 as failed and SRV-01 as warning while both remain powered', () => {
  const targetIds = Object.keys(communication.equipmentLabels);
  assert.deepEqual(targetIds, ['WEB-01', 'SRV-01']);

  const incidents = getTrainingIncidents({
    [communication.id]: { active: true, startedAt, targetIds },
  });
  assert.equal(incidents.length, 1);
  assert.equal(SCENARIO_BY_ID.get(incidents[0].id).title, 'SC-03 WEB-01 데이터 조회 이상');
  assert.doesNotMatch(JSON.stringify(SCENARIO_BY_ID.get(incidents[0].id)), /방화벽|8080/);
  assert.doesNotMatch(communication.traineeTitle, /방화벽|8080/);
  assert.match(communication.faults.join(' '), /방화벽.*8080/);

  const selectors = createIncidentSelectors({
    clock: { elapsedTime: 0 },
    activeIncidents: new Map(incidents.map(incident => [incident.id, incident])),
    scenarioById: SCENARIO_BY_ID,
  });
  const asset = id => DEFAULT_ASSET_CATALOG.find(item => item.id === id);
  for (const id of ['UPS-A01', 'UPS-B01', 'PDU-A', 'PDU-B']) {
    assert.equal(selectors.getAssetStatus(asset(id)), '정상', id);
    assert.equal(selectors.getSensor(asset(id)).power, asset(id).power, id);
  }
  assert.equal(selectors.getAssetStatus(asset('WEB-01')), '장애');
  assert.equal(selectors.getAssetStatus(asset('SRV-01')), '주의');
  for (const id of targetIds) {
    assert.equal(selectors.getAssetIssues(id)[0].scenario.training, communication.id);
    assert.equal(selectors.getSensor(asset(id)).power, asset(id).power);
    assert.notEqual(selectors.getOperatingData(asset(id)).values.operatingState, '정지');
    assert.equal(rackHasTerminal(asset(id)), true, id);
  }
});

test('scenario management and device incidents share the same Zustand state', () => {
  const store = digitalTwinStore;
  store.getState().resetTwinState();
  const { toggleTrainingScenario, runIncident, endIncident } = store.getState();
  const getRuns = () => getTrainingRuns(store.getState().incidents);

  runIncident('gpu');
  toggleTrainingScenario(communication.id, ['WEB-01', 'SRV-01']);
  assert.equal(getRuns()[communication.id], undefined);
  endIncident('gpu');

  toggleTrainingScenario(communication.id, []);
  assert.equal(getRuns()[communication.id], undefined);
  toggleTrainingScenario(communication.id, ['WEB-01', 'SRV-01']);
  const [incident] = store.getState().incidents;
  assert.equal(SCENARIO_BY_ID.get(incident.id).asset, 'WEB-01');
  assert.deepEqual(getRuns()[communication.id].targetIds, ['WEB-01']);
  toggleTrainingScenario(login.id, ['WEB-01']);
  assert.equal(getRuns()[login.id], undefined);

  endIncident(incident.id);
  assert.equal(getRuns()[communication.id], undefined);
  toggleTrainingScenario(login.id, ['WEB-01']);
  assert.equal(getRuns()[login.id].active, true);
  toggleTrainingScenario(login.id);
  assert.deepEqual(store.getState().incidents, []);
});

test('SC-04 starts and stops only its own WEB-01 firewall practice in the shared store', () => {
  const store = digitalTwinStore;
  store.getState().resetTwinState();
  useFirewallSettingsStore.setState({ rulesByRack: {} });
  const normalRules = [
    ...FIREWALL_RULES_BY_RACK['WEB-01'].slice(1),
    { port: 3306, source: '192.0.2.0/24', description: '' },
  ];
  assert.equal(useFirewallSettingsStore.getState().saveRules('WEB-01', normalRules), true);
  store.getState().toggleTrainingScenario(cpu.id, ['WEB-01']);
  const unrelatedIncidents = store.getState().incidents;
  startFirewallPractice();
  stopFirewallPractice();
  assert.equal(store.getState().incidents, unrelatedIncidents);
  store.getState().toggleTrainingScenario(cpu.id);

  startFirewallPractice();
  const incidents = store.getState().incidents;
  assert.deepEqual(getTrainingRuns(incidents)[WEB_FIREWALL_SCENARIO_ID]?.targetIds, ['WEB-01']);
  const { getAssetIssues, getAssetStatus, getOperatingData } = createIncidentSelectors({
    clock: { elapsedTime: 0 },
    activeIncidents: new Map(incidents.map(incident => [incident.id, incident])),
    scenarioById: SCENARIO_BY_ID,
  });
  const web = DEFAULT_ASSET_CATALOG.find(asset => asset.id === 'WEB-01');
  const srv = DEFAULT_ASSET_CATALOG.find(asset => asset.id === 'SRV-01');
  assert.deepEqual(Object.keys(firewall.equipmentLabels), ['WEB-01', 'SRV-01']);
  assert.equal(web.ipAddress, '203.0.113.11');
  assert.equal(srv.ipAddress, '203.0.113.12');
  assert.equal(getAssetStatus(web), '장애');
  assert.equal(getAssetStatus(srv), '주의');
  assert.equal(getAssetIssues(srv.id)[0].reason, 'WEB-01 접속 실패');
  assert.notEqual(getOperatingData(srv).values.operatingState, '정지');
  assert.notEqual(getOperatingData(web).values.operatingState, '정지');
  startFirewallPractice();
  assert.equal(store.getState().incidents, incidents);
  const [{ started }] = incidents;
  assert.deepEqual(
    FIREWALL_RULES_BY_RACK['WEB-01'].map(rule => rule.port),
    [22, 443, 8080, 9090]
  );
  const sources = FIREWALL_RULES_BY_RACK['WEB-01'].map(rule => rule.source);
  const initialSources = FIREWALL_PRACTICE_RULES.map(rule => rule.source);
  assert.deepEqual(sources, ['203.0.113.0/24', '0.0.0.0/0', '203.0.113.12/32', '203.0.113.30/32']);
  assert.equal(normalizeFirewallSource(SRV_01_PRACTICE_IP), sources[2]);
  assert.deepEqual(initialSources, [
    '203.0.113.0/24',
    '0.0.0.0/0',
    '203.0.113.21/32',
    '203.0.113.30/32',
  ]);
  const rules = FIREWALL_RULES_BY_RACK['WEB-01'];
  const withRule = rule => [...rules, { description: '', ...rule }];
  assert.equal(isFirewallPracticeRecovered(FIREWALL_PRACTICE_RULES), false);
  assert.equal(isFirewallPracticeRecovered(rules), true);
  for (const index of rules.keys()) {
    const changed = rules.map((rule, i) =>
      i === index ? { ...rule, source: '192.0.2.1/32' } : rule
    );
    assert.equal(isFirewallPracticeRecovered(changed), false);
    assert.equal(isFirewallPracticeRecovered(rules.toSpliced(index, 1)), false);
  }
  assert.equal(isFirewallPracticeRecovered(withRule({ port: 8080, source: '0.0.0.0/0' })), false);
  assert.equal(isFirewallPracticeRecovered(withRule({ port: 22, source: '0.0.0.0/0' })), false);
  assert.equal(isFirewallPracticeRecovered(withRule({ port: 53, source: '203.0.113.0/24' })), true);

  assert.equal(isFirewallRules([]), true);
  for (const rule of [
    { port: 0, source: '203.0.113.0/24' },
    { port: 65536, source: '203.0.113.0/24' },
    { port: 80, source: '256.0.0.0/0' },
    rules[0],
  ]) {
    assert.equal(saveFirewallPracticeRules(started, withRule(rule)), false);
  }
  assert.deepEqual(readFirewallRules(sources, FIREWALL_PRACTICE_RULES), rules);
  assert.equal(saveFirewallPracticeRules(new Date(+started - 1000), rules), false);
  assert.equal(store.getState().incidents, incidents);
  assert.equal(saveFirewallPracticeRules(started, rules), true);
  assert.deepEqual(store.getState().incidents[0].firewallRules, rules);
  stopFirewallPractice();
  stopFirewallPractice();
  assert.deepEqual(store.getState().incidents, []);
  assert.equal(saveFirewallPracticeRules(started, rules), false);
  assert.deepEqual(useFirewallSettingsStore.getState().rulesByRack['WEB-01'], normalRules);
});

test('a second tab restores and follows both kinds of incidents without writing them back', async t => {
  const storageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const listenerDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'addEventListener');
  const key = 'knu-aidc-scenario-runs';
  const storageEvents = new EventTarget();
  const storage = new Map([
    [
      key,
      JSON.stringify({
        state: {
          runs: {
            [cpu.id]: { active: true, startedAt, targetIds: ['WEB-01'] },
          },
        },
      }),
    ],
  ]);
  let writes = 0;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: name => storage.get(name) ?? null,
      setItem: (name, value) => {
        writes++;
        storage.set(name, value);
      },
    },
  });
  Object.defineProperty(globalThis, 'addEventListener', {
    configurable: true,
    value: storageEvents.addEventListener.bind(storageEvents),
  });
  t.after(() => {
    if (storageDescriptor) Object.defineProperty(globalThis, 'localStorage', storageDescriptor);
    else delete globalThis.localStorage;
    if (listenerDescriptor)
      Object.defineProperty(globalThis, 'addEventListener', listenerDescriptor);
    else delete globalThis.addEventListener;
  });

  const { digitalTwinStore: admin } = await import('../../stores/digitalTwinStore.js?admin');
  const { digitalTwinStore: student } = await import('../../stores/digitalTwinStore.js?student');
  const notify = () => storageEvents.dispatchEvent(Object.assign(new Event('storage'), { key }));
  assert.equal(getTrainingRuns(student.getState().incidents)[cpu.id].startedAt, startedAt);
  student.getState().setNavigation({ activeZone: 'f2' });

  admin.getState().toggleTrainingScenario(cpu.id);
  assert.equal(student.getState().incidents.length, 1);
  notify();
  assert.equal(student.getState().incidents.length, 0);
  assert.equal(writes, 1);

  admin.getState().runIncident('server');
  notify();
  assert.equal(student.getState().incidents[0].id, 'server');
  assert.equal(student.getState().activeZone, 'f2');
  admin.getState().setIncidents([{ ...admin.getState().incidents[0], stage: 2 }]);
  notify();
  const { digitalTwinStore: reloaded } = await import('../../stores/digitalTwinStore.js?reloaded');
  assert.equal(student.getState().incidents[0].stage, 2);
  assert.equal(reloaded.getState().incidents[0].stage, 2);

  admin.getState().resetIncidents();
  notify();
  assert.deepEqual(student.getState().incidents, []);
  admin.getState().toggleTrainingScenario(communication.id, ['WEB-01', 'SRV-01']);
  notify();
  const runs = getTrainingRuns(student.getState().incidents);
  assert.equal(getScenarioAlerts(runs)[0].message, 'WEB-01 서비스 오류 발생');
  const selectors = createIncidentSelectors({
    clock: { elapsedTime: 0 },
    activeIncidents: new Map(student.getState().incidents.map(item => [item.id, item])),
    scenarioById: SCENARIO_BY_ID,
  });
  for (const [id, status] of [
    ['WEB-01', '장애'],
    ['SRV-01', '주의'],
  ]) {
    assert.equal(
      selectors.getAssetStatus(DEFAULT_ASSET_CATALOG.find(asset => asset.id === id)),
      status
    );
  }
  assert.equal(writes, 5);

  admin.getState().resetIncidents();
  admin.getState().toggleTrainingScenario(WEB_FIREWALL_SCENARIO_ID, ['WEB-01']);
  const firewallRules = FIREWALL_RULES_BY_RACK['WEB-01'].slice(1);
  admin.getState().setIncidents([{ ...admin.getState().incidents[0], firewallRules }]);
  notify();
  assert.deepEqual(student.getState().incidents[0].firewallRules, firewallRules);
});
