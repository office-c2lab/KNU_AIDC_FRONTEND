import { create } from 'zustand';
import { DEFAULT_ASSET_CATALOG } from '../features/digital-twin/scene/config/assetCatalog.js';
import { SCENARIOS, SCENARIO_BY_ID } from '../features/digital-twin/scene/config/scenarioConfig.js';
import { createIncidentSelectors } from '../features/digital-twin/scene/systems/createIncidentSelectors.js';

const scenarioById = SCENARIO_BY_ID;
const auditStorageKey = 'knu-aidc-audit-events';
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

const initialState = {
  activeZone: 'overview',
  activeFloor: null,
  selectedId: null,
  splitLevel: 0,
  viewMode: 'normal',
  utilities: { power: false, coolant: false },
  chosenScenarioId: 'gpu',
  selectedIncidentId: null,
  incidents: [],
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
  activeTerminalKey: null,
  terminalMinimized: false,
  simulationTime: 0,
  energyKwhByAsset: {},
};

export const MAX_TERMINAL_TABS = 3;

// Tabs are numbered per rack, e.g. WEB-01 (1) and WEB-01 (2).
function openTerminalTab(state, rack, forceNew) {
  const sameRack = state.terminalTabs.filter(tab => tab.rackId === rack.id);
  if ((!forceNew && sameRack.length) || state.terminalTabs.length >= MAX_TERMINAL_TABS)
    return {
      activeTerminalKey: (forceNew ? null : sameRack[0]?.key) ?? state.activeTerminalKey,
      terminalMinimized: false,
    };
  const number = Math.max(0, ...sameRack.map(tab => tab.number)) + 1;
  const tab = { key: `${rack.id}:${number}`, rackId: rack.id, name: rack.name, number };
  return {
    terminalTabs: [...state.terminalTabs, tab],
    activeTerminalKey: tab.key,
    terminalMinimized: false,
  };
}

export const useDigitalTwinStore = create(set => ({
  ...initialState,

  setNavigation: navigation => set(navigation),
  advanceSimulation: (seconds = 2) =>
    set(state => {
      if (!Number.isFinite(seconds) || seconds <= 0) return state;
      const { getSensor } = createIncidentSelectors({
        clock: { elapsedTime: state.simulationTime + seconds / 2 },
        activeIncidents: new Map(state.incidents.map(item => [item.id, item])),
        scenarioById,
      });
      const energyKwhByAsset = { ...state.energyKwhByAsset };
      for (const asset of state.assetCatalog) {
        const powerKw = getSensor(asset).power;
        if (Number.isFinite(powerKw))
          energyKwhByAsset[asset.id] =
            (energyKwhByAsset[asset.id] ?? 0) + (powerKw * seconds) / 3600;
      }
      return { simulationTime: state.simulationTime + seconds, energyKwhByAsset };
    }),
  setNotificationsOpen: notificationsOpen => set({ notificationsOpen }),
  // Asks the 3D scene to select a device; the scene clears it once handled.
  requestAssetFocus: focusRequestId => set({ focusRequestId }),
  clearAssetFocusRequest: () => set({ focusRequestId: null }),
  // Shows the rack's terminal, opening a tab for it if none is open yet.
  openRackTerminal: rack => set(state => openTerminalTab(state, rack, false)),
  // Opens one more session to the rack, up to MAX_TERMINAL_TABS.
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
        terminalMinimized: terminalTabs.length ? state.terminalMinimized : false,
      };
    }),
  closeRackTerminal: () =>
    set({ terminalTabs: [], activeTerminalKey: null, terminalMinimized: false }),
  setTerminalMinimized: terminalMinimized => set({ terminalMinimized }),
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
    set({
      incidents: incidents
        .filter(incident => scenarioById.has(incident.id))
        .map(incident => ({ ...incident })),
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
      if (!scenario || state.incidents.some(incident => incident.id === id)) return state;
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
  // Matches the training incidents to the admin's scenario runs. Other incidents are kept,
  // and a training incident already shown keeps its progress.
  syncTrainingIncidents: wanted =>
    set(state => {
      const wantedIds = new Set(wanted.map(incident => incident.id));
      const current = new Map(state.incidents.map(incident => [incident.id, incident]));
      const kept = state.incidents.filter(
        incident => !scenarioById.get(incident.id)?.training || wantedIds.has(incident.id)
      );
      const added = wanted
        .filter(incident => scenarioById.has(incident.id) && !current.has(incident.id))
        .map(incident => ({
          id: incident.id,
          stage: 0,
          started: incident.started ? new Date(incident.started) : new Date(),
        }));
      if (!added.length && kept.length === state.incidents.length) return state;
      const incidents = [...kept, ...added];
      const selectedIncidentId = incidents.some(item => item.id === state.selectedIncidentId)
        ? state.selectedIncidentId
        : (added.at(-1)?.id ?? incidents[0]?.id ?? null);
      return { incidents, selectedIncidentId };
    }),
  resetTwinState: () =>
    set({
      ...initialState,
      utilities: { ...initialState.utilities },
      incidents: [],
      auditEvents: [],
      assetSummary: { ...initialState.assetSummary },
      assetCatalog: initialState.assetCatalog.map(asset => ({ ...asset })),
    }),
}));

useDigitalTwinStore.subscribe((state, previous) => {
  if (state.auditEvents === previous.auditEvents) return;
  try {
    globalThis.sessionStorage?.setItem(auditStorageKey, JSON.stringify(state.auditEvents));
  } catch {
    // Audit events remain available in memory if browser storage is blocked.
  }
});

export const digitalTwinStore = useDigitalTwinStore;
