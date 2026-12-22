import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Play, Search, Square } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import EquipmentCatalog from '../features/dashboard/EquipmentCatalog.jsx';
import { facilityGroups } from '../features/dashboard/facilityEquipment.js';
import ScenarioStatusFilter from '../features/scenario/ScenarioStatusFilter.jsx';
import {
  builtInScenarios,
  matchesSearch,
  readMockRuns,
  saveMockRuns,
} from '../features/scenario/scenarioCatalog.js';
import { adminPaths } from '../router/appPaths.js';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
import '../features/scenario/scenario.css';

const statusLabels = {
  waiting: '대기',
  running: '진행 중',
};

function getScenarioStatus(active) {
  return active ? 'running' : 'waiting';
}

function ScenarioState({ status }) {
  return (
    <span className="admin-scenario-badge" data-tone={status}>
      {statusLabels[status]}
    </span>
  );
}

function ScenarioBackLink({ to }) {
  return (
    <Link className="admin-scenario-back" to={to} aria-label="시나리오 목록으로 돌아가기">
      <ArrowLeft size={18} aria-hidden="true" />
    </Link>
  );
}

function ScenarioSteps({ id, title, items, tone = 'fault' }) {
  return (
    <section className="admin-scenario-steps" data-tone={tone} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <ol>
        {items.map(item => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    </section>
  );
}

function ScenarioDetail({ selected, mockRun, onToggleRun, incidents, listTo }) {
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const eligibleAssets = useMemo(
    () =>
      assets
        .filter(asset => selected.equipmentTypes.includes(asset.type))
        .map(asset => ({ ...asset, displayId: selected.equipmentLabels[asset.id] })),
    [assets, selected]
  );
  const active = Boolean(mockRun?.active);
  const activeTargetIds = active ? mockRun.targetIds : undefined;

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
            <h2 id="scenario-description-title" className="admin-scenario-goals-label">
              시나리오 설명
            </h2>
            <div className="admin-scenario-description">
              {selected.description.map(paragraph => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
          <section className="admin-scenario-detail-section" aria-labelledby="scenario-goals-title">
            <h2 id="scenario-goals-title" className="admin-scenario-goals-label">
              교육 목표
            </h2>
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
            />
          ) : (
            <p className="admin-scenario-empty admin-scenario-empty-box">
              등록된 실습 대상 장비가 없습니다.
            </p>
          )}
        </section>

        <ScenarioSteps id="scenario-faults-title" title="장애 내용" items={selected.faults} />
        <section className="admin-scenario-flow" aria-labelledby="scenario-flow-title">
          <h2 id="scenario-flow-title">교육생 진행 단계</h2>
          <ol>
            {selected.steps.map(step => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
        <ScenarioSteps
          id="scenario-recovery-title"
          title="복구 완료 조건"
          items={selected.recovery}
          tone="recovery"
        />

        <div className="admin-scenario-run">
          <button
            type="button"
            className="admin-scenario-run-button"
            data-active={active}
            disabled={!active && eligibleAssets.length === 0}
            onClick={() => onToggleRun(eligibleAssets.map(asset => asset.id))}
          >
            {active ? (
              <Square size={16} aria-hidden="true" />
            ) : (
              <Play size={17} aria-hidden="true" />
            )}
            {active ? '시나리오 종료' : '시나리오 실행'}
          </button>
        </div>
      </div>
    </section>
  );
}

export default function ScenarioPage() {
  const { scenarioId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const incidents = useDigitalTwinStore(state => state.incidents);
  const [mockRuns, setMockRuns] = useState(readMockRuns);

  const selected = builtInScenarios.find(item => item.id === scenarioId);

  const query = searchParams.get('q') ?? '';
  const requestedStatus = searchParams.get('status');
  const statusFilter = Object.hasOwn(statusLabels, requestedStatus) ? requestedStatus : '';
  const search = searchParams.toString();
  const listLocation = { pathname: adminPaths.scenario, search };
  const filtered = builtInScenarios.filter(item => {
    const status = getScenarioStatus(mockRuns[item.id]?.active);
    return (
      (!statusFilter || status === statusFilter) &&
      matchesSearch(
        query,
        item.code,
        item.name,
        item.goal,
        ...item.faults,
        ...item.steps,
        ...item.recovery,
        ...item.description,
        item.mock?.field,
        item.mock?.target
      )
    );
  });

  function toggleMockRun(id, targetIds) {
    const run = mockRuns[id];
    if (!run?.active && !targetIds.length) return;
    const next = {
      ...mockRuns,
      [id]: run?.active
        ? { ...run, active: false }
        : { active: true, startedAt: new Date().toISOString(), targetIds },
    };
    saveMockRuns(next);
    setMockRuns(next);
  }

  function updateFilter(key, value) {
    setSearchParams(
      params => {
        const next = new URLSearchParams(params);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );
  }

  if (scenarioId) {
    return (
      <main key={scenarioId} className="admin-scenario-page" aria-label="시나리오 상세">
        <div className="admin-scenario-workspace-layout admin-scenario-detail-layout">
          {selected ? (
            <ScenarioDetail
              selected={selected}
              mockRun={mockRuns[scenarioId]}
              onToggleRun={targetIds => toggleMockRun(scenarioId, targetIds)}
              incidents={incidents}
              listTo={listLocation}
            />
          ) : (
            <header className="admin-scenario-detail-heading">
              <ScenarioBackLink to={listLocation} />
              <h1>시나리오를 찾을 수 없습니다.</h1>
            </header>
          )}
        </div>
      </main>
    );
  }

  return (
    <main key="list" className="admin-scenario-page" aria-label="시나리오 관리">
      <div className="admin-scenario-workspace-layout">
        <section aria-label="시나리오 목록">
          <div className="admin-scenario-list-tools">
            <div className="admin-scenario-list-filters" role="group" aria-label="시나리오 필터">
              <ScenarioStatusFilter
                value={statusFilter}
                statusLabels={statusLabels}
                onChange={value => updateFilter('status', value)}
              />
              <label className="admin-scenario-search">
                <Search size={17} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="시나리오 검색"
                  placeholder="시나리오 검색"
                  value={query}
                  onChange={event => updateFilter('q', event.target.value)}
                />
              </label>
            </div>
          </div>

          <ul className="admin-scenario-list">
            {filtered.map(item => (
              <li key={item.id}>
                <Link
                  className="admin-scenario-list-row"
                  to={{ pathname: `${adminPaths.scenario}/${item.id}`, search }}
                >
                  <div className="admin-scenario-row-text">
                    <strong className="admin-scenario-row-title admin-scenario-title">
                      <span className="admin-scenario-row-name">{item.name}</span>
                      <span className="admin-scenario-code">{item.code}</span>
                    </strong>
                    <p className="admin-scenario-row-goals">{item.goal}</p>
                  </div>
                  <ScenarioState status={getScenarioStatus(mockRuns[item.id]?.active)} />
                  <ChevronRight className="admin-scenario-row-arrow" size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
            {!filtered.length && <li className="admin-scenario-empty">검색 결과가 없습니다.</li>}
          </ul>
        </section>
      </div>
    </main>
  );
}
