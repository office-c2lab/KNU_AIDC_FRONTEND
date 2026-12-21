import { useMemo } from 'react';
import { SCENARIOS } from '../digital-twin/scene/config/scenarioConfig.js';
import { createIncidentSelectors } from '../digital-twin/scene/systems/createIncidentSelectors.js';
import { equipmentStatusKey } from './equipmentStatus.js';

const scenarioById = new Map(SCENARIOS.map(scenario => [scenario.id, scenario]));

export const facilityGroups = [
  {
    id: '4F',
    zone: 'f4',
    name: '통합 관제층',
    matches: asset => asset.floor === '4F',
  },
  {
    id: '3F',
    zone: 'f3',
    name: 'AI / GPU 전산층',
    matches: asset => asset.floor === '3F',
  },
  {
    id: '2F',
    zone: 'f2',
    name: '일반 서버 전산층',
    matches: asset => asset.floor === '2F',
  },
  {
    id: '1F',
    zone: 'f1',
    name: '보안·통신·장비 반입',
    matches: asset => asset.floor === '1F',
  },
  {
    id: 'P',
    zone: 'power',
    name: '전력 설비동',
    matches: asset => !asset.floor && asset.zone === 'power',
  },
  {
    id: 'C',
    zone: 'cooling',
    name: '냉각 설비동',
    matches: asset => !asset.floor && asset.zone === 'cooling',
  },
];

export function useFacilityEquipment(assets, incidents, statusFilter) {
  const runningIds = useMemo(() => new Set(incidents.map(incident => incident.id)), [incidents]);
  const assetStatuses = useMemo(() => {
    const selectors = createIncidentSelectors({
      clock: {
        elapsedTime: 0,
      },
      activeIncidents: new Map(incidents.map(incident => [incident.id, incident])),
      scenarioById,
    });
    return new Map(
      assets.map(asset => [asset.id, equipmentStatusKey(selectors.getAssetStatus(asset))])
    );
  }, [assets, incidents]);
  const liveSummary = useMemo(() => {
    const summary = {
      total: assets.length,
      normal: 0,
      warning: 0,
      fault: 0,
    };
    assetStatuses.forEach(status => summary[status]++);
    return summary;
  }, [assets.length, assetStatuses]);
  const statusFilteredAssets = useMemo(
    () =>
      assets.filter(
        asset => statusFilter === 'all' || assetStatuses.get(asset.id) === statusFilter
      ),
    [assets, assetStatuses, statusFilter]
  );
  return { runningIds, liveSummary, statusFilteredAssets };
}
