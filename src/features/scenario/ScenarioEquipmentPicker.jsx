import { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import EquipmentCatalog from '../dashboard/EquipmentCatalog.jsx';
import { facilityGroups } from '../dashboard/facilityEquipment.js';
import { useEquipmentThumbnails } from '../dashboard/useEquipmentThumbnails.js';
import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';
import { matchesSearch } from './scenarioCatalog.js';

const noIncidents = [];
// "본관 2F · 서버 존" → "서버 존"
const zoneOf = asset => asset.location.split(' · ')[1] ?? asset.location;

// Built-in scenarios run on fixed devices, so they are only shown.
function FixedEquipment({ scenario }) {
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const fixed = useMemo(
    () =>
      assets
        .filter(asset => asset.id in scenario.equipmentLabels)
        .map(asset => ({
          ...asset,
          displayId: scenario.equipmentLabels[asset.id],
          ...scenario.equipmentDetails?.[asset.id],
        })),
    [assets, scenario]
  );
  return (
    <EquipmentCatalog facilityGroups={facilityGroups} assets={fixed} incidents={noIncidents} />
  );
}

function EquipmentPicker({ initialIds }) {
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const { thumbnails } = useEquipmentThumbnails(assets);
  const [pickedIds, setPickedIds] = useState(initialIds);
  const [floor, setFloor] = useState(
    () => assets.find(asset => asset.id === initialIds[0])?.floor ?? '2F'
  );
  const [search, setSearch] = useState('');
  const searching = Boolean(search.trim());
  const picked = pickedIds.map(id => assets.find(asset => asset.id === id)).filter(Boolean);
  const shown = assets.filter(asset =>
    searching ? matchesSearch(search, asset.id, asset.name, asset.location) : asset.floor === floor
  );
  // While searching, every floor is covered, so the zones name their floor.
  const zones = Object.entries(
    Object.groupBy(shown, asset =>
      searching ? `${asset.floor} · ${zoneOf(asset)}` : zoneOf(asset)
    )
  );
  const toggle = id =>
    setPickedIds(ids => (ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]));

  return (
    <div className="admin-scenario-picker">
      <div className="admin-scenario-picked" role="group" aria-label="선택한 실습 대상 장비">
        {picked.length ? (
          <strong role="status">선택한 장비 {picked.length}대</strong>
        ) : (
          <span role="status">아래에서 실습에 사용할 장비를 눌러 선택하세요.</span>
        )}
        {picked.map(asset => (
          <button
            key={asset.id}
            type="button"
            aria-label={`${asset.id} ${asset.name} 선택 해제`}
            onClick={() => toggle(asset.id)}
          >
            {asset.id}
            <X size={14} aria-hidden="true" />
          </button>
        ))}
      </div>
      {pickedIds.map(id => (
        <input key={id} type="hidden" name="equipment" value={id} />
      ))}

      <div className="admin-scenario-picker-tools">
        <div className="admin-scenario-picker-floors" role="group" aria-label="층 선택">
          {facilityGroups.map(group => {
            const count = picked.filter(group.matches).length;
            return (
              <button
                key={group.id}
                type="button"
                aria-pressed={!searching && floor === group.id}
                onClick={() => {
                  setFloor(group.id);
                  setSearch('');
                }}
              >
                {group.id} {group.name}
                {count > 0 && <b aria-label={`${count}대 선택`}>{count}</b>}
              </button>
            );
          })}
        </div>
        <input
          type="search"
          className="admin-scenario-inline-field"
          aria-label="실습 대상 장비 검색"
          placeholder="전체 층에서 장비 검색"
          value={search}
          onChange={event => setSearch(event.target.value)}
          // Enter here would submit the whole form.
          onKeyDown={event => event.key === 'Enter' && event.preventDefault()}
        />
      </div>

      {zones.map(([zone, zoneAssets]) => (
        <div className="admin-scenario-picker-zone" role="group" aria-label={zone} key={zone}>
          <h3>{zone}</h3>
          <div>
            {zoneAssets.map(asset => (
              <label className="admin-scenario-pick" key={asset.id}>
                <input
                  type="checkbox"
                  checked={pickedIds.includes(asset.id)}
                  onChange={() => toggle(asset.id)}
                />
                {thumbnails[asset.id] ? <img src={thumbnails[asset.id]} alt="" /> : <span />}
                <span>
                  <strong>{asset.id}</strong>
                  <small>{asset.name}</small>
                </span>
                <span className="admin-scenario-pick-mark" aria-hidden="true">
                  <Check size={15} strokeWidth={3} />
                </span>
              </label>
            ))}
          </div>
        </div>
      ))}
      {!shown.length && <p className="admin-scenario-empty">검색 결과가 없습니다.</p>}
    </div>
  );
}

export default function ScenarioEquipmentPicker({ scenario }) {
  return scenario?.twin ? (
    <FixedEquipment scenario={scenario} />
  ) : (
    <EquipmentPicker initialIds={Object.keys(scenario?.equipmentLabels ?? {})} />
  );
}
