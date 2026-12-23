import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import EquipmentCatalog from '../dashboard/EquipmentCatalog.jsx';
import { facilityGroups } from '../dashboard/facilityEquipment.js';
import { openRackTerminalById, rackHasTerminal } from '../digital-twin/openRackTerminalById.js';
import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';
import ScenarioResponse from './ScenarioResponse.jsx';
import './scenario.css';

export function ScenarioBackLink({ to, label = '시나리오 목록으로 돌아가기' }) {
  return (
    <Link className="admin-scenario-back" to={to} aria-label={label}>
      <ArrowLeft size={18} aria-hidden="true" />
    </Link>
  );
}

export default function ScenarioDetail({
  selected,
  run,
  onToggleRun,
  runBlocked = false,
  incidents,
  listTo,
}) {
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const eligibleAssets = useMemo(
    () =>
      assets
        .filter(asset => Object.hasOwn(selected.equipmentLabels, asset.id))
        .map(asset => ({ ...asset, displayId: selected.equipmentLabels[asset.id] })),
    [assets, selected]
  );
  const active = Boolean(run?.active);
  const activeTargetIds = active
    ? [
        ...run.targetIds,
        ...(selected.relatedEquipment ?? [])
          .filter(item => eligibleAssets.some(asset => asset.id === item.id))
          .map(item => item.id),
      ]
    : undefined;

  return (
    <section aria-labelledby="scenario-detail-title">
      <div className="admin-scenario-detail-body">
        <div className="admin-scenario-intro">
          <header className="admin-scenario-detail-heading">
            <ScenarioBackLink to={listTo} />
            <h1 id="scenario-detail-title" className="admin-scenario-title">
              {selected.name}
              <span className="admin-scenario-code">{selected.code}</span>
            </h1>
          </header>

          <section
            className="admin-scenario-detail-section"
            aria-labelledby="scenario-description-title"
          >
            <h2 id="scenario-description-title">시나리오 설명</h2>
            <div className="admin-scenario-description">
              {selected.description.map(paragraph => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
          <section className="admin-scenario-detail-section" aria-labelledby="scenario-goals-title">
            <h2 id="scenario-goals-title">교육 목표</h2>
            <p className="admin-scenario-detail-goals">{selected.goal}</p>
          </section>
        </div>
        <section className="admin-scenario-equipment" aria-labelledby="scenario-equipment-title">
          <h2 id="scenario-equipment-title">실습 대상 장비</h2>
          {active && (
            <p className="admin-scenario-target-status" role="status">
              장비 {activeTargetIds.length}대에서 시나리오 진행 중
            </p>
          )}
          {eligibleAssets.length > 0 ? (
            <EquipmentCatalog
              facilityGroups={facilityGroups}
              assets={eligibleAssets}
              incidents={incidents}
              activeTargetIds={activeTargetIds}
              showScenarioProgress
              getAssetPress={
                selected.incidentAssetIds
                  ? asset =>
                      rackHasTerminal(asset)
                        ? { onPress: () => openRackTerminalById(asset.id), label: '터미널 열기' }
                        : null
                  : undefined
              }
            />
          ) : (
            <p className="admin-scenario-empty admin-scenario-empty-box">
              등록된 실습 대상 장비가 없습니다.
            </p>
          )}
        </section>

        <ScenarioResponse scenario={selected} />

        {onToggleRun && (
          <div className="admin-scenario-run">
            <button
              type="button"
              className="admin-scenario-run-button"
              data-active={active}
              disabled={!active && (runBlocked || eligibleAssets.length === 0)}
              onClick={() => onToggleRun(eligibleAssets.map(asset => asset.id))}
            >
              {active ? '시나리오 종료' : runBlocked ? '다른 시나리오 진행 중' : '시나리오 실행'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
