import { useMemo } from 'react';
import { ArrowLeft, ChevronRight, Search } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import EquipmentCatalog from '../features/dashboard/EquipmentCatalog.jsx';
import EquipmentOverview from '../features/dashboard/EquipmentOverview.jsx';
import { facilityGroups } from '../features/dashboard/facilityEquipment.js';
import ScenarioStatusFilter from '../features/scenario/ScenarioStatusFilter.jsx';
import {
  builtInScenarios,
  matchesSearch,
  trainingIncidentId,
} from '../features/scenario/scenarioCatalog.js';
import { uiClass } from '../styles/interfaceStyles.js';
import { adminPaths, studentPaths } from '../router/appPaths.js';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
import { useScenarioRunStore } from '../stores/scenarioRunStore.js';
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
      <ul>
        {items.map(item => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

const responseSteps = ['감지', '확인', '원인 분석', '복구 조치', '정상 확인'];

// Trainee view: the device detail of the scenario's alert target, then what to do.
function LearnerScenarioDetail({ selected, incidents, listTo }) {
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const assetId = selected.alert?.assetId ?? Object.keys(selected.equipmentLabels)[0];
  const asset = assets.find(item => item.id === assetId);
  const incident = incidents.find(item => item.id === trainingIncidentId(selected, assetId));
  return (
    <section aria-labelledby="scenario-detail-title">
      <div className="admin-scenario-detail-body">
        <header className="admin-scenario-detail-heading">
          <ScenarioBackLink to={listTo} />
          <h1 id="scenario-detail-title" className="admin-scenario-title">
            {selected.name}
            <span className="admin-scenario-code">{selected.code}</span>
          </h1>
        </header>
        <div className={uiClass('scenario-workspace -mx-[18px] max-[800px]:-mx-[12px]')}>
          <EquipmentOverview
            asset={asset}
            stage={incident ? responseSteps[incident.stage] : null}
          />
        </div>
        <section className="admin-scenario-detail-section" aria-labelledby="scenario-goals-title">
          <h2 id="scenario-goals-title">교육 목표</h2>
          <p className="admin-scenario-detail-goals">{selected.goal}</p>
        </section>
        <div className="admin-scenario-step-pair">
          <ScenarioSteps id="scenario-faults-title" title="장애 내용" items={selected.faults} />
          <ScenarioSteps
            id="scenario-recovery-title"
            title="복구 완료 조건"
            items={selected.recovery}
            tone="recovery"
          />
        </div>
        <section className="admin-scenario-flow" aria-labelledby="scenario-flow-title">
          <h2 id="scenario-flow-title">교육생 진행 단계</h2>
          <ol>
            {selected.steps.map(step => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      </div>
    </section>
  );
}

function ScenarioDetail({ selected, run, onToggleRun, incidents, listTo }) {
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const eligibleAssets = useMemo(
    () =>
      assets
        .filter(asset => Object.hasOwn(selected.equipmentLabels, asset.id))
        .map(asset => ({ ...asset, displayId: selected.equipmentLabels[asset.id] })),
    [assets, selected]
  );
  const active = Boolean(run?.active);
  const activeTargetIds = active ? run.targetIds : undefined;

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
            />
          ) : (
            <p className="admin-scenario-empty admin-scenario-empty-box">
              등록된 실습 대상 장비가 없습니다.
            </p>
          )}
        </section>

        <div className="admin-scenario-step-pair">
          <ScenarioSteps id="scenario-faults-title" title="장애 내용" items={selected.faults} />
          <ScenarioSteps
            id="scenario-recovery-title"
            title="복구 완료 조건"
            items={selected.recovery}
            tone="recovery"
          />
        </div>
        <section className="admin-scenario-flow" aria-labelledby="scenario-flow-title">
          <h2 id="scenario-flow-title">교육생 진행 단계</h2>
          <ol>
            {selected.steps.map(step => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        {onToggleRun && (
          <div className="admin-scenario-run">
            <button
              type="button"
              className="admin-scenario-run-button"
              data-active={active}
              disabled={!active && eligibleAssets.length === 0}
              onClick={() => onToggleRun(eligibleAssets.map(asset => asset.id))}
            >
              {active ? '시나리오 종료' : '시나리오 실행'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default function ScenarioPage({ learner = false }) {
  const { scenarioId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const incidents = useDigitalTwinStore(state => state.incidents);
  const runs = useScenarioRunStore(state => state.runs);
  const toggleRun = useScenarioRunStore(state => state.toggleRun);

  const selected = builtInScenarios.find(item => item.id === scenarioId);

  const query = searchParams.get('q') ?? '';
  const requestedStatus = searchParams.get('status');
  const statusFilter = Object.hasOwn(statusLabels, requestedStatus) ? requestedStatus : '';
  const search = searchParams.toString();
  const scenarioPath = learner ? studentPaths.scenario : adminPaths.scenario;
  const listLocation = { pathname: scenarioPath, search };
  const filtered = builtInScenarios.filter(item => {
    const status = getScenarioStatus(runs[item.id]?.active);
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
          {selected && learner ? (
            <LearnerScenarioDetail
              selected={selected}
              incidents={incidents}
              listTo={listLocation}
            />
          ) : selected ? (
            <ScenarioDetail
              selected={selected}
              run={runs[scenarioId]}
              onToggleRun={targetIds => toggleRun(scenarioId, targetIds)}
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
    <main
      key="list"
      className="admin-scenario-page"
      aria-label={learner ? '시나리오' : '시나리오 관리'}
    >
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
                  to={{ pathname: `${scenarioPath}/${item.id}`, search }}
                >
                  <div className="admin-scenario-row-text">
                    <strong className="admin-scenario-row-title admin-scenario-title">
                      <span className="admin-scenario-row-name">{item.name}</span>
                      <span className="admin-scenario-code">{item.code}</span>
                    </strong>
                    <p className="admin-scenario-row-goals">{item.goal}</p>
                  </div>
                  <ScenarioState status={getScenarioStatus(runs[item.id]?.active)} />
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
