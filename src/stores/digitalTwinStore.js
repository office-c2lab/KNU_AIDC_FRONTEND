import { create } from 'zustand';
import { useScenarioCatalogStore } from '../features/scenario/registeredScenarioStore.js';
import { recordGpuSamples } from '../features/digital-twin/gpuMonitoring.js';
import { DEFAULT_ASSET_CATALOG } from '../features/digital-twin/scene/config/assetCatalog.js';
import { SCENARIO_BY_ID } from '../features/digital-twin/scene/config/scenarioConfig.js';
import { createIncidentSelectors } from '../features/digital-twin/scene/systems/createIncidentSelectors.js';
import {
  FIREWALL_PRACTICE_RULES,
  readFirewallRules,
} from '../features/firewall-policy/firewallRules.js';
import {
  builtInScenarios,
  getTrainingIncidents,
  sanitizeRuns,
  scenarioIncidentAssetIds,
  trainingIncidentId,
  WEB_FIREWALL_SCENARIO_ID,
} from '../features/scenario/scenarioCatalog.js';

const scenarioById = SCENARIO_BY_ID;
const auditStorageKey = 'knu-aidc-audit-events';
const incidentStorageKey = 'knu-aidc-scenario-runs';
export const auditEventLimit = 50;

function readAuditEvents() {
  try {
    const events = JSON.parse(globalThis.sessionStorage?.getItem(auditStorageKey) ?? '[]');
    return Array.isArray(events)
      ? events
          .filter(
            event =>
              typeof event?.id === 'string' &&
              typeof event.action === 'string' &&
              typeof event.timestamp === 'string' &&
              Number.isFinite(Date.parse(event.timestamp))
          )
          .slice(0, auditEventLimit)
      : [];
  } catch {
    return [];
  }
}

function readSharedIncidents() {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(incidentStorageKey) ?? 'null');
    if (Array.isArray(saved?.incidents)) {
      return saved.incidents
        .filter(item => scenarioById.has(item?.id) && Number.isFinite(Date.parse(item.started)))
        .map(({ id, stage, started, firewallRules, firewallSources }) => {
          // Earlier versions kept only the sources of the practice rules.
          const rules =
            scenarioById.get(id)?.training === WEB_FIREWALL_SCENARIO_ID
              ? readFirewallRules(firewallRules ?? firewallSources, FIREWALL_PRACTICE_RULES)
              : undefined;
          return {
            id,
            stage: Number.isInteger(stage) && stage >= 0 && stage <= 3 ? stage : 0,
            started: new Date(started),
            ...(rules ? { firewallRules: rules } : {}),
          };
        });
    }
    // Earlier versions kept only the training runs under this storage key.
    return getTrainingIncidents(sanitizeRuns(saved?.state?.runs)).map(({ id, started }) => ({
      id,
      stage: 0,
      started: started ? new Date(started) : new Date(),
    }));
  } catch {
    return null;
  }
}

function incidentState(state, incidents) {
  return {
    incidents,
    selectedIncidentId: incidents.some(item => item.id === state.selectedIncidentId)
      ? state.selectedIncidentId
      : (incidents[0]?.id ?? null),
  };
}

const initialIncidents = readSharedIncidents() ?? [];

const initialState = {
  activeZone: 'overview',
  activeFloor: null,
  selectedId: null,
  splitLevel: 0,
  viewMode: 'normal',
  utilities: { power: false, coolant: false },
  chosenScenarioId: 'gpu',
  selectedIncidentId: initialIncidents[0]?.id ?? null,
  incidents: initialIncidents,
  assetSummary: {
    total: DEFAULT_ASSET_CATALOG.length,
    normal: DEFAULT_ASSET_CATALOG.length,
    fault: 0,
  },
  assetCatalog: DEFAULT_ASSET_CATALOG.map(asset => ({ ...asset })),
  auditEvents: readAuditEvents(),
  notificationsOpen: false,
  focusRequestId: null,
  terminalTabs: [],
  // Highest tab number per rack that has left for another window, so it is not given out again.
  movedTerminalNumbers: {},
  activeTerminalKey: null,
  simulationTime: 0,
  energyKwhByAsset: {},
  gpuHistory: {},
};

// Tabs are numbered per rack, e.g. WEB-01 (1) and WEB-01 (2). A tab that arrives from
// another window brings { sessionId, number } and keeps its number unless it is taken here.
function openTerminalTab(state, rack, forceNew, moved = {}) {
  const { sessionId } = moved;
  const sameRack = state.terminalTabs.filter(tab => tab.rackId === rack.id);
  if (!forceNew && !sessionId && sameRack.length) return { activeTerminalKey: sameRack[0].key };
  const taken = sameRack.map(tab => tab.number);
  const number =
    moved.number > 0 && !taken.includes(moved.number)
      ? moved.number
      : Math.max(state.movedTerminalNumbers[rack.id] ?? 0, ...taken) + 1;
  const tab = { key: `${rack.id}:${number}`, rackId: rack.id, name: rack.name, number, sessionId };
  return {
    terminalTabs: [...state.terminalTabs, tab],
    activeTerminalKey: tab.key,
  };
}

export const useDigitalTwinStore = create(set => ({
  ...initialState,

  setNavigation: navigation => set(navigation),
  advanceSimulation: (seconds = 2) =>
    set(state => {
      if (!Number.isFinite(seconds) || seconds <= 0) return state;
      const simulationTime = state.simulationTime + seconds;
      const activeIncidents = new Map(state.incidents.map(item => [item.id, item]));
      const { getSensor } = createIncidentSelectors({
        clock: { elapsedTime: state.simulationTime + seconds / 2 },
        activeIncidents,
        scenarioById,
      });
      const energyKwhByAsset = { ...state.energyKwhByAsset };
      for (const asset of state.assetCatalog) {
        const powerKw = getSensor(asset).power;
        if (Number.isFinite(powerKw))
          energyKwhByAsset[asset.id] =
            (energyKwhByAsset[asset.id] ?? 0) + (powerKw * seconds) / 3600;
      }
      const { getOperatingData } = createIncidentSelectors({
        clock: { elapsedTime: simulationTime },
        activeIncidents,
        scenarioById,
      });
      return {
        simulationTime,
        energyKwhByAsset,
        gpuHistory: recordGpuSamples(
          state.gpuHistory,
          state.assetCatalog,
          getOperatingData,
          simulationTime
        ),
      };
    }),
  setNotificationsOpen: notificationsOpen => set({ notificationsOpen }),
  // Asks the 3D scene to select a device; the scene clears it once handled.
  requestAssetFocus: focusRequestId => set({ focusRequestId }),
  clearAssetFocusRequest: () => set({ focusRequestId: null }),
  // Shows the rack's terminal, opening a tab for it if none is open yet.
  openRackTerminal: (rack, moved) => set(state => openTerminalTab(state, rack, false, moved)),
  noteMovedTerminalTab: ({ rackId, number }) =>
    set(state => ({
      movedTerminalNumbers: {
        ...state.movedTerminalNumbers,
        [rackId]: Math.max(state.movedTerminalNumbers[rackId] ?? 0, number),
      },
    })),
  // Opens one more session to the rack.
  addTerminalTab: rack => set(state => openTerminalTab(state, rack, true)),
  selectTerminalTab: activeTerminalKey => set({ activeTerminalKey }),
  closeTerminalTab: key =>
    set(state => {
      const index = state.terminalTabs.findIndex(tab => tab.key === key);
      if (index < 0) return state;
      const terminalTabs = state.terminalTabs.filter(tab => tab.key !== key);
      const activeTerminalKey =
        state.activeTerminalKey === key
          ? (terminalTabs[Math.min(index, terminalTabs.length - 1)]?.key ?? null)
          : state.activeTerminalKey;
      return {
        terminalTabs,
        activeTerminalKey,
      };
    }),
  closeRackTerminal: () => set({ terminalTabs: [], activeTerminalKey: null }),
  setSplitLevel: splitLevel =>
    set({ splitLevel: Math.max(0, Math.min(2, Math.trunc(splitLevel))) }),
  selectVisualization: (mode, forceOn = false) =>
    set(state => {
      const utilities = { ...state.utilities };
      let viewMode;

      if (mode === 'normal') {
        viewMode = 'normal';
      } else if (mode === 'thermal') {
        viewMode = forceOn ? 'thermal' : state.viewMode === 'thermal' ? 'normal' : 'thermal';
      } else if (mode === 'power' || mode === 'coolant') {
        viewMode = state.viewMode;
        utilities[mode] = forceOn ? true : !utilities[mode];
      } else {
        return state;
      }

      return { viewMode, utilities };
    }),
  setScenarioState: scenario => set(scenario),
  setIncidents: incidents =>
    set(state =>
      incidentState(
        state,
        incidents
          .filter(incident => scenarioById.has(incident.id))
          .map(incident => ({ ...incident }))
      )
    ),
  toggleTrainingScenario: (id, targetIds = []) =>
    set(state => {
      const remaining = state.incidents.filter(item => scenarioById.get(item.id)?.training !== id);
      if (remaining.length !== state.incidents.length) return incidentState(state, remaining);
      if (remaining.length || useScenarioCatalogStore.getState().catalog.deletedIds.includes(id)) {
        return state;
      }

      const scenario = builtInScenarios.find(item => item.id === id);
      if (!scenario) return state;
      const started = new Date();
      const incidents = scenarioIncidentAssetIds(scenario)
        .filter(assetId => targetIds.includes(assetId))
        .map(assetId => ({ id: trainingIncidentId(scenario, assetId), stage: 0, started }));
      return incidents.length ? incidentState(state, incidents) : state;
    }),
  setAssetSummary: assetSummary => set({ assetSummary: { ...assetSummary } }),
  setAssetCatalog: assetCatalog => set({ assetCatalog: assetCatalog.map(asset => ({ ...asset })) }),
  addAuditEvent: event =>
    set(state => ({
      auditEvents: [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          timestamp: new Date().toISOString(),
          actor: 'SYSTEM',
          kind: 'info',
          ...event,
        },
        ...state.auditEvents,
      ].slice(0, auditEventLimit),
    })),
  runIncident: (id, actor = 'USER') =>
    set(state => {
      const scenario = scenarioById.get(id);
      if (!scenario || state.incidents.length) return state;
      const timestamp = new Date().toISOString();
      return {
        chosenScenarioId: id,
        selectedIncidentId: id,
        incidents: [...state.incidents, { id, stage: 0, started: new Date() }],
        auditEvents: [
          {
            id: `${Date.now()}-${id}-run`,
            timestamp,
            actor,
            kind: 'danger',
            action: scenario.status === '보안 경보' ? '보안 경보 발생' : '장애 발생',
            scenarioId: id,
          },
          ...state.auditEvents,
        ].slice(0, auditEventLimit),
      };
    }),
  endIncident: (id, actor = 'USER') =>
    set(state => {
      if (!state.incidents.some(incident => incident.id === id)) return state;
      const remaining = state.incidents.filter(incident => incident.id !== id);
      return {
        incidents: remaining,
        selectedIncidentId: remaining[0]?.id ?? null,
        auditEvents: [
          {
            id: `${Date.now()}-${id}-end`,
            timestamp: new Date().toISOString(),
            actor,
            kind: 'success',
            action: '시나리오 종료',
            scenarioId: id,
          },
          ...state.auditEvents,
        ].slice(0, auditEventLimit),
      };
    }),
  resetIncidents: (actor = 'USER') =>
    set(state => ({
      incidents: [],
      selectedIncidentId: null,
      auditEvents: state.incidents.length
        ? [
            {
              id: `${Date.now()}-reset`,
              timestamp: new Date().toISOString(),
              actor,
              kind: 'success',
              action: `모든 시나리오 종료 (${state.incidents.length}건)`,
            },
            ...state.auditEvents,
          ].slice(0, auditEventLimit)
        : state.auditEvents,
    })),
  resetTwinState: () =>
    set({
      ...initialState,
      utilities: { ...initialState.utilities },
      incidents: [],
      selectedIncidentId: null,
      auditEvents: [],
      assetSummary: { ...initialState.assetSummary },
      assetCatalog: initialState.assetCatalog.map(asset => ({ ...asset })),
    }),
}));

// Only scenario incidents are shared. Camera, selection, and role stay local to the tab.
let applyingSharedIncidents = false;
useDigitalTwinStore.subscribe((state, previous) => {
  if (applyingSharedIncidents || state.incidents === previous.incidents) return;
  try {
    const value = JSON.stringify({ incidents: state.incidents });
    if (globalThis.localStorage?.getItem(incidentStorageKey) !== value) {
      globalThis.localStorage?.setItem(incidentStorageKey, value);
    }
  } catch {
    // Incidents remain available in this tab if browser storage is blocked.
  }
});

globalThis.addEventListener?.('storage', event => {
  if (event.key !== incidentStorageKey && event.key !== null) return;
  const incidents = readSharedIncidents();
  if (incidents === null) return;
  const state = useDigitalTwinStore.getState();
  if (JSON.stringify(incidents) === JSON.stringify(state.incidents)) return;
  applyingSharedIncidents = true;
  try {
    useDigitalTwinStore.setState(incidentState(state, incidents));
  } finally {
    applyingSharedIncidents = false;
  }
});

useDigitalTwinStore.subscribe((state, previous) => {
  if (state.auditEvents === previous.auditEvents) return;
  try {
    globalThis.sessionStorage?.setItem(auditStorageKey, JSON.stringify(state.auditEvents));
  } catch {
    // Audit events remain available in memory if browser storage is blocked.
  }
});

export const digitalTwinStore = useDigitalTwinStore;
