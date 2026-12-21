import { create } from 'zustand';
import { DEFAULT_ASSET_CATALOG } from '../features/digital-twin/scene/config/assetCatalog.js';
import { SCENARIOS } from '../features/digital-twin/scene/config/scenarioConfig.js';
import { createIncidentSelectors } from '../features/digital-twin/scene/systems/createIncidentSelectors.js';

const scenarioById = new Map(SCENARIOS.map(scenario => [scenario.id, scenario]));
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
  agentsVisible: false,
  autoRotate: false,
  chosenScenarioId: 'gpu',
  selectedIncidentId: null,
  incidents: [],
  assetSummary: {
    total: DEFAULT_ASSET_CATALOG.length,
    normal: DEFAULT_ASSET_CATALOG.length,
    warning: 0,
    fault: 0,
  },
  assetCatalog: DEFAULT_ASSET_CATALOG.map(asset => ({ ...asset })),
  auditEvents: readAuditEvents(),
  notificationsOpen: false,
  assetDetail: null,
  terminalRack: null,
  simulationTime: 0,
  energyKwhByAsset: {},
};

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
        if (asset.type === 'AI AGENT') continue;
        const powerKw = getSensor(asset).power;
        if (Number.isFinite(powerKw))
          energyKwhByAsset[asset.id] =
            (energyKwhByAsset[asset.id] ?? 0) + (powerKw * seconds) / 3600;
      }
      return { simulationTime: state.simulationTime + seconds, energyKwhByAsset };
    }),
  setNotificationsOpen: notificationsOpen => set({ notificationsOpen }),
  setAssetDetail: assetDetail => set({ assetDetail }),
  openRackTerminal: rack =>
    set({ terminalRack: { id: rack.id, name: rack.name, type: rack.type } }),
  closeRackTerminal: () => set({ terminalRack: null }),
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
  setAgentsVisible: agentsVisible => set({ agentsVisible }),
  toggleAgentsVisible: () => set(state => ({ agentsVisible: !state.agentsVisible })),
  setAutoRotate: autoRotate => set({ autoRotate }),
  toggleAutoRotate: () => set(state => ({ autoRotate: !state.autoRotate })),
  setScenarioState: scenario => set(scenario),
  setIncidents: incidents => set({ incidents: incidents.map(incident => ({ ...incident })) }),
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
      if (state.incidents.some(incident => incident.id === id)) return state;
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
            action: '장애 발생',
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
