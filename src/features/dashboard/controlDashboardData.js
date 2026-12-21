import { coolingTypes } from '../digital-twin/scene/config/operatingProfiles.js';
import { SCENARIOS } from '../digital-twin/scene/config/scenarioConfig.js';
import { createIncidentSelectors } from '../digital-twin/scene/systems/createIncidentSelectors.js';
import { calculateFacilityPower } from '../digital-twin/calculateFacilityPower.js';

export const scenarioById = new Map(SCENARIOS.map(scenario => [scenario.id, scenario]));
export const controlPanelClass =
  'min-w-0 rounded-md border border-[#345271] bg-[linear-gradient(145deg,#13273d,#0b1729_65%)]';
export const dashboardFloors = ['4F', '3F', '2F', '1F'];
export const panelNames = {
  server: '서버',
  service: '서비스',
  security: '정보보안',
  power: '전력',
  cooling: '냉각',
  network: '네트워크',
};

const serverTypes = new Set(['SERVER RACK', 'GPU SERVER RACK', 'STORAGE RACK']);
const securityTypes = new Set([
  'SECURITY ACCESS',
  'SECURITY WORKSTATION',
  'CCTV CAMERA',
  'SOC VIDEO WALL',
  'SOC OPERATOR CONSOLE',
]);

export function dashboardPanelFor(asset) {
  if (!asset) return 'server';
  if (asset.zone === 'power') return 'power';
  if (coolingTypes.has(asset.type) || asset.zone === 'cooling') return 'cooling';
  if (securityTypes.has(asset.type) || asset.id === 'FW-01' || asset.id === 'SEC-SW-01')
    return 'security';
  if (asset.type === 'NETWORK EQUIPMENT') return 'network';
  if (asset.type === 'GPU SERVER RACK') return 'service';
  return 'server';
}

const statusRank = { 정상: 0, 주의: 1, 장애: 2, '보안 경보': 2 };
export const statusTone = status =>
  statusRank[status] === 2 ? 'fault' : status === '주의' ? 'warning' : 'normal';
export const formatReading = (value, digits = 0) =>
  Number.isFinite(value) ? value.toFixed(digits) : '—';
export const sumReadings = values => values.reduce((total, value) => total + (value ?? 0), 0);
export const percentOf = (used, total) => (total > 0 ? (used / total) * 100 : null);

export function worstStatus(readings) {
  return readings.reduce(
    (status, asset) => (statusRank[asset.status] > statusRank[status] ? asset.status : status),
    '정상'
  );
}

const timeFormatter = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
export const formatDashboardTime = value => timeFormatter.format(value);

export function createDashboardSnapshot(assets, incidents, simulationTime, now) {
  const catalogById = new Map(assets.map(asset => [asset.id, asset]));
  const incidentAtTime = timestamp =>
    new Map(
      incidents
        .filter(incident => new Date(incident.started).getTime() <= timestamp)
        .map(incident => [incident.id, incident])
    );
  const currentIncidents = new Map(incidents.map(incident => [incident.id, incident]));
  const selectors = createIncidentSelectors({
    clock: { elapsedTime: simulationTime },
    activeIncidents: currentIncidents,
    scenarioById,
  });
  const readings = assets.map(asset => ({
    ...asset,
    ...selectors.getSensor(asset),
    status: selectors.getAssetStatus(asset),
    values: selectors.getOperatingData(asset).values,
  }));
  const byId = new Map(readings.map(asset => [asset.id, asset]));
  const groups = {
    server: readings.filter(asset => serverTypes.has(asset.type)),
    service: readings.filter(asset => serverTypes.has(asset.type)),
    security: readings.filter(asset => dashboardPanelFor(asset) === 'security'),
    power: readings.filter(asset => asset.zone === 'power'),
    cooling: readings.filter(asset => coolingTypes.has(asset.type)),
    network: readings.filter(asset => asset.type === 'NETWORK EQUIPMENT'),
  };
  const ages = Array.from({ length: 30 }, (_, i) => (29 - i) * 60);
  const historySelectors = ages.map(age =>
    createIncidentSelectors({
      clock: { elapsedTime: simulationTime - age },
      activeIncidents: age === 0 ? currentIncidents : incidentAtTime(now - age * 1000),
      scenarioById,
    })
  );
  const serverUsage = asset => asset.values.cpuPercent ?? asset.values.gpuPercent ?? 0;
  const compareServers = (a, b) =>
    statusRank[b.status] - statusRank[a.status] || serverUsage(b) - serverUsage(a);
  const rankedServers = groups.server
    .filter(asset => asset.type !== 'STORAGE RACK')
    .sort(compareServers);
  const highestCpu = rankedServers.find(asset => asset.type === 'SERVER RACK');
  const highestGpu = rankedServers.find(asset => asset.type === 'GPU SERVER RACK');
  const serverRows = [...new Set([highestCpu, highestGpu, ...rankedServers].filter(Boolean))]
    .slice(0, 5)
    .sort(compareServers)
    .map(asset => ({
      ...asset,
      usage: serverUsage(asset),
      usageLabel: asset.type === 'GPU SERVER RACK' ? 'GPU' : 'CPU',
      memory: percentOf(
        asset.values.memoryUsedGiB ?? asset.values.vramUsedGiB,
        asset.values.memoryTotalGiB ?? asset.values.vramTotalGiB
      ),
      disk: percentOf(asset.values.diskUsedTiB, asset.values.diskTotalTiB),
      history: historySelectors.map(history =>
        serverUsage({ values: history.getOperatingData(catalogById.get(asset.id)).values })
      ),
    }));
  const services = [
    {
      name: '범용 서버',
      type: 'SERVER RACK',
      metric: asset => `${formatReading(asset.values.cpuPercent)}% CPU`,
    },
    {
      name: '스토리지',
      type: 'STORAGE RACK',
      metric: asset => `${formatReading(asset.values.readMiBps)} MiB/s`,
    },
    {
      name: 'AI 추론',
      type: 'GPU SERVER RACK',
      metric: asset => `${formatReading(asset.values.requestsPerMinute)}건/분`,
    },
  ].flatMap(service => {
    const candidates = groups.service.filter(asset => asset.type === service.type);
    const asset =
      candidates.find(asset => statusRank[asset.status] === 2) ??
      candidates.find(asset => asset.status === '주의') ??
      candidates[0];
    if (!asset) return [];
    return [
      {
        name: service.name,
        asset,
        metric: service.metric(asset),
        history: historySelectors.map(history => statusTone(history.getAssetStatus(asset))),
      },
    ];
  });
  const alarms = readings
    .flatMap(asset => {
      if (asset.status === '정상') return [];
      const issues = selectors.getAssetIssues(asset.id);
      const issue = issues.find(item => statusRank[item.state] === statusRank[asset.status]);
      if (!issue) return [];
      return [
        {
          asset,
          message: issue.primary ? issue.scenario.title : issue.reason,
          panel: dashboardPanelFor(asset),
          tone: statusTone(asset.status),
          started: new Date(issue.incident.started).getTime(),
        },
      ];
    })
    .sort(
      (a, b) => statusRank[b.asset.status] - statusRank[a.asset.status] || b.started - a.started
    );

  return {
    readings,
    byId,
    groups,
    alarms,
    serverRows,
    services,
    power: calculateFacilityPower(assets, incidents, simulationTime),
    now,
  };
}
