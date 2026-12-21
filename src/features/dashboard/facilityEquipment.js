import { useMemo } from 'react';
import { SCENARIOS } from '../digital-twin/scene/config/scenarioConfig.js';
import { createIncidentSelectors } from '../digital-twin/scene/systems/createIncidentSelectors.js';
import { equipmentStatusKey } from './equipmentStatus.js';

const scenarioById = new Map(SCENARIOS.map(scenario => [scenario.id, scenario]));

export const facilityGroups = [
  {
    id: '3F',
    zone: 'f3',
    name: '통합 관제층',
    matches: asset => asset.floor === '3F',
  },
  {
    id: '2F',
    zone: 'f2',
    name: '통합 전산층',
    matches: asset => asset.floor === '2F',
  },
  {
    id: '1F',
    zone: 'f1',
    name: '기반 설비층',
    matches: asset => asset.floor === '1F',
  },
];

export function useFacilityEquipment(assets, incidents, statusFilter) {
  const assetStatuses = useMemo(() => {
    const selectors = createIncidentSelectors({
      clock: {
        elapsedTime: 0,
      },
      activeIncidents: new Map(incidents.map(incident => [incident.id, incident])),
      scenarioById,
    });
    return new Map(assets.map(asset => [asset.id, selectors.getAssetStatus(asset)]));
  }, [assets, incidents]);
  const liveSummary = useMemo(() => {
    const summary = {
      total: assets.length,
      normal: 0,
      warning: 0,
      fault: 0,
    };
    assetStatuses.forEach(status => summary[equipmentStatusKey(status)]++);
    return summary;
  }, [assets.length, assetStatuses]);
  const statusFilteredAssets = useMemo(
    () =>
      assets.filter(
        asset =>
          statusFilter === 'all' || equipmentStatusKey(assetStatuses.get(asset.id)) === statusFilter
      ),
    [assets, assetStatuses, statusFilter]
  );
  return { assetStatuses, liveSummary, statusFilteredAssets };
}
