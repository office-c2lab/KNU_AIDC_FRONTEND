import { useMemo } from 'react';
import { useScenarioRunStore } from '../../stores/scenarioRunStore.js';
import { getScenarioAlerts } from './scenarioCatalog.js';

const noAlerts = [];

export function useScenarioAlerts(enabled = true) {
  const runs = useScenarioRunStore(state => state.runs);
  return useMemo(() => (enabled ? getScenarioAlerts(runs) : noAlerts), [enabled, runs]);
}
