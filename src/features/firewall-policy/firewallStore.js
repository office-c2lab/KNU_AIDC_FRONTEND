import { create } from 'zustand';
import { digitalTwinStore } from '../../stores/digitalTwinStore.js';
import { SCENARIO_BY_ID } from '../digital-twin/scene/config/scenarioConfig.js';
import { WEB_FIREWALL_SCENARIO_ID } from '../scenario/scenarioCatalog.js';
import {
  FIREWALL_PRACTICE_RACK_ID,
  FIREWALL_RULES_BY_RACK,
  isFirewallSources,
} from './firewallRules.js';

const settingsPrefix = 'knu-aidc-firewall-settings:';

function readSourcesByRack() {
  return Object.fromEntries(
    Object.entries(FIREWALL_RULES_BY_RACK).map(([rackId, rules]) => {
      try {
        const sources = JSON.parse(
          globalThis.localStorage?.getItem(settingsPrefix + rackId) ?? 'null'
        );
        return [rackId, isFirewallSources(sources, rules) ? sources : undefined];
      } catch {
        return [rackId, undefined];
      }
    })
  );
}

export const useFirewallSettingsStore = create(set => ({
  sourcesByRack: readSourcesByRack(),
  saveSources: (rackId, sources) => {
    if (
      !Object.hasOwn(FIREWALL_RULES_BY_RACK, rackId) ||
      !isFirewallSources(sources, FIREWALL_RULES_BY_RACK[rackId])
    ) {
      return false;
    }
    try {
      // Each rack keeps its own entry so an edit in one window cannot overwrite the other rack.
      globalThis.localStorage?.setItem(settingsPrefix + rackId, JSON.stringify(sources));
    } catch {
      // Keep the edit available in the current window when storage is unavailable.
    }
    set(state => ({ sourcesByRack: { ...state.sourcesByRack, [rackId]: [...sources] } }));
    return true;
  },
}));

// Drops every saved rack setting so each rack falls back to its default rules.
export function resetFirewallSettings() {
  for (const rackId of Object.keys(FIREWALL_RULES_BY_RACK)) {
    try {
      globalThis.localStorage?.removeItem(settingsPrefix + rackId);
    } catch {
      // Storage may be unavailable; the in-memory reset below still applies.
    }
  }
  useFirewallSettingsStore.setState({ sourcesByRack: readSourcesByRack() });
}

globalThis.addEventListener?.('storage', event => {
  if (event.key === null || event.key.startsWith(settingsPrefix)) {
    useFirewallSettingsStore.setState({ sourcesByRack: readSourcesByRack() });
  }
});

export function findFirewallPractice(incidents) {
  return incidents.find(item => SCENARIO_BY_ID.get(item.id)?.training === WEB_FIREWALL_SCENARIO_ID);
}

// Use the shared simulation state so the scenario and the equipment views stay in sync.
export function startFirewallPractice() {
  const { incidents, toggleTrainingScenario } = digitalTwinStore.getState();
  if (!incidents.length) {
    toggleTrainingScenario(WEB_FIREWALL_SCENARIO_ID, [FIREWALL_PRACTICE_RACK_ID]);
  }
}

export function stopFirewallPractice() {
  const { incidents, toggleTrainingScenario } = digitalTwinStore.getState();
  if (findFirewallPractice(incidents)) {
    toggleTrainingScenario(WEB_FIREWALL_SCENARIO_ID);
  }
}

export function saveFirewallPracticeSources(started, sources) {
  const { incidents, setIncidents } = digitalTwinStore.getState();
  const practice = findFirewallPractice(incidents);
  if (!practice || +practice.started !== +started || !isFirewallSources(sources)) return false;
  setIncidents(
    incidents.map(item => (item === practice ? { ...item, firewallSources: [...sources] } : item))
  );
  return true;
}
