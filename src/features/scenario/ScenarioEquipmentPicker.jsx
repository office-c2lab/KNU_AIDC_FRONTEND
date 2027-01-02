import { useMemo, useState } from 'react';
import EquipmentCatalog from '../dashboard/EquipmentCatalog.jsx';
import { facilityGroups } from '../dashboard/facilityEquipment.js';
import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';
import { matchesSearch } from './scenarioCatalog.js';

const noIncidents = [];

export default function ScenarioEquipmentPicker({ scenario }) {
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const readOnly = Boolean(scenario?.twin);
  const [pickedIds, setPickedIds] = useState(() => Object.keys(scenario?.equipmentLabels ?? {}));
  const [search, setSearch] = useState('');
  const picked = useMemo(
    () =>
      assets
        .filter(asset => pickedIds.includes(asset.id))
        .map(asset =>
          readOnly
            ? {
                ...asset,
                displayId: scenario.equipmentLabels[asset.id],
                ...scenario.equipmentDetails?.[asset.id],
              }
            : asset
        ),
    [assets, pickedIds, readOnly, scenario]
  );
  const options = assets.filter(asset =>
    matchesSearch(search, asset.id, asset.name, asset.location)
  );

  return (
    <>
      {!readOnly && (
        <details className="admin-scenario-register-equipment admin-scenario-equipment-picker">
          <summary>실습 대상 장비 선택</summary>
          <input
            type="search"
            className="admin-scenario-inline-field"
            aria-label="실습 대상 장비 검색"
            placeholder="장비 이름 또는 ID 검색"
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
          <div>
            {options.map(asset => (
              <label key={asset.id}>
                <input
                  type="checkbox"
                  checked={pickedIds.includes(asset.id)}
                  onChange={event => {
                    const { checked } = event.target;
                    setPickedIds(ids =>
                      checked ? [...ids, asset.id] : ids.filter(id => id !== asset.id)
                    );
                  }}
                />
                <span>
                  {asset.id} · {asset.name}
                </span>
              </label>
            ))}
            {!options.length && <p className="admin-scenario-empty">검색 결과가 없습니다.</p>}
          </div>
        </details>
      )}
      {!readOnly &&
        pickedIds.map(id => <input key={id} type="hidden" name="equipment" value={id} />)}
      {picked.length ? (
        <EquipmentCatalog facilityGroups={facilityGroups} assets={picked} incidents={noIncidents} />
      ) : (
        <p className="admin-scenario-empty admin-scenario-empty-box">
          선택한 실습 대상 장비가 없습니다.
        </p>
      )}
    </>
  );
}
