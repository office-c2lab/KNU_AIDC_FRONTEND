import { ChevronRight, Plus, Search } from 'lucide-react';
import { useMemo } from 'react';
import { generatePath, Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  listManagedScenarios,
  useScenarioCatalogStore,
} from '../features/scenario/registeredScenarioStore.js';
import ScenarioStatusFilter from '../features/scenario/ScenarioStatusFilter.jsx';
import ScenarioDetail, { ScenarioBackLink } from '../features/scenario/ScenarioDetail.jsx';
import { matchesSearch, WEB_FIREWALL_SCENARIO_ID } from '../features/scenario/scenarioCatalog.js';
import {
  resetFirewallSettings,
  startFirewallPractice,
  stopFirewallPractice,
} from '../features/firewall-policy/firewallStore.js';
import { adminPaths } from '../router/appPaths.js';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
import { getTrainingRuns } from '../features/digital-twin/scene/config/scenarioConfig.js';
import '../features/scenario/scenario.css';

const statusLabels = {
  waiting: '대기',
  running: '진행 중',
  registered: '등록됨',
};

function getScenarioStatus(scenario, runs) {
  if (!scenario.twin) return 'registered';
  return runs[scenario.id]?.active ? 'running' : 'waiting';
}

function ScenarioState({ status }) {
  return (
    <span className="admin-scenario-badge" data-tone={status}>
      {statusLabels[status]}
    </span>
  );
}

export default function ScenarioPage() {
  const { scenarioId } = useParams();
  const navigate = useNavigate();
  const catalog = useScenarioCatalogStore(state => state.catalog);
  const [searchParams, setSearchParams] = useSearchParams();
  const incidents = useDigitalTwinStore(state => state.incidents);
  const runs = useMemo(() => getTrainingRuns(incidents), [incidents]);
  const toggleRun = useDigitalTwinStore(state => state.toggleTrainingScenario);

  const scenarios = useMemo(() => listManagedScenarios(catalog), [catalog]);
  const selected = scenarios.find(item => item.id === scenarioId);
  const canRun = Boolean(selected?.twin);
  const activeScenario = scenarios.find(item => runs[item.id]?.active);
  const runBlockedMessage =
    incidents.length > 0 && !runs[scenarioId]?.active
      ? `${activeScenario ? `${activeScenario.code} 시나리오` : '다른 시나리오'}가 진행 중입니다. 먼저 종료해 주세요.`
      : '';

  const query = searchParams.get('q') ?? '';
  const requestedStatus = searchParams.get('status');
  const statusFilter = Object.hasOwn(statusLabels, requestedStatus) ? requestedStatus : '';
  const search = searchParams.toString();
  const listLocation = { pathname: adminPaths.scenario, search };
  const filtered = scenarios.filter(item => {
    const status = getScenarioStatus(item, runs);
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
        item.mock?.target,
        ...Object.keys(item.equipmentLabels)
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

  function handleStartRun(targetIds) {
    if (useDigitalTwinStore.getState().incidents.length) return;
    if (scenarioId === WEB_FIREWALL_SCENARIO_ID) {
      startFirewallPractice();
    } else {
      toggleRun(scenarioId, targetIds);
    }
  }

  function handleStopRun(startedAt) {
    const { incidents: currentIncidents } = useDigitalTwinStore.getState();
    if (getTrainingRuns(currentIncidents)[scenarioId]?.startedAt !== startedAt) return;
    if (scenarioId === WEB_FIREWALL_SCENARIO_ID) {
      stopFirewallPractice();
    } else {
      toggleRun(scenarioId);
    }
  }

  // Ends this scenario's run and puts back the settings trainees can change during practice.
  function handleResetEnvironment() {
    const { incidents: currentIncidents } = useDigitalTwinStore.getState();
    if (getTrainingRuns(currentIncidents)[scenarioId]?.active) {
      if (scenarioId === WEB_FIREWALL_SCENARIO_ID) stopFirewallPractice();
      else toggleRun(scenarioId);
    }
    resetFirewallSettings();
  }

  if (scenarioId) {
    return (
      <main key={scenarioId} className="admin-scenario-page" aria-label="시나리오 상세">
        <div className="admin-scenario-workspace-layout admin-scenario-detail-layout">
          {selected ? (
            <ScenarioDetail
              selected={selected}
              run={runs[scenarioId]}
              onStartRun={canRun ? handleStartRun : undefined}
              onStopRun={canRun ? handleStopRun : undefined}
              onResetEnvironment={canRun ? handleResetEnvironment : undefined}
              runBlockedMessage={runBlockedMessage}
              incidents={incidents}
              listTo={listLocation}
              editTo={{ pathname: generatePath(adminPaths.scenarioEdit, { scenarioId }), search }}
              onDeleted={() => navigate(listLocation, { replace: true })}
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
            <Link
              to={{ pathname: adminPaths.scenarioRegistration, search }}
              className="admin-scenario-register-button"
            >
              <Plus size={17} aria-hidden="true" />
              시나리오 등록
            </Link>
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
                      <span className="admin-scenario-code">{item.code}</span>
                      <span className="admin-scenario-row-name">{item.name}</span>
                    </strong>
                    <p className="admin-scenario-row-goals">{item.goal}</p>
                  </div>
                  <ScenarioState status={getScenarioStatus(item, runs)} />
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
