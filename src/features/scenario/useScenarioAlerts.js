import { useMemo } from 'react';
import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';
import { getTrainingRuns } from '../digital-twin/scene/config/scenarioConfig.js';
import { getScenarioAlerts } from './scenarioCatalog.js';

const noAlerts = [];

export function useScenarioAlerts(enabled = true) {
  const incidents = useDigitalTwinStore(state => state.incidents);
  return useMemo(
    () => (enabled ? getScenarioAlerts(getTrainingRuns(incidents)) : noAlerts),
    [enabled, incidents]
  );
}
