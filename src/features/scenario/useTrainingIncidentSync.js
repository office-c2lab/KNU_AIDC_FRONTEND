import { useEffect } from 'react';
import { digitalTwinStore } from '../../stores/digitalTwinStore.js';
import { scenarioRunStore } from '../../stores/scenarioRunStore.js';
import { SCENARIO_BY_ID } from '../digital-twin/scene/config/scenarioConfig.js';
import { getTrainingIncidents } from './scenarioCatalog.js';

// Shows every running training scenario as an incident on its device, so the 3D view and the
// equipment list both reflect it. On the admin side, ending that incident in the twin also
// ends the run, so the scenario page and the trainees follow.
export function useTrainingIncidentSync(admin) {
  useEffect(() => {
    const syncFromRuns = runs =>
      digitalTwinStore.getState().syncTrainingIncidents(getTrainingIncidents(runs));
    syncFromRuns(scenarioRunStore.getState().runs);
    const stopRuns = scenarioRunStore.subscribe((state, previous) => {
      if (state.runs !== previous.runs) syncFromRuns(state.runs);
    });
    const stopTwin = admin
      ? digitalTwinStore.subscribe((state, previous) => {
          if (state.incidents === previous.incidents) return;
          const remaining = new Set(state.incidents.map(incident => incident.id));
          const ended = previous.incidents
            .filter(incident => !remaining.has(incident.id))
            .map(incident => SCENARIO_BY_ID.get(incident.id))
            .filter(scenario => scenario?.training)
            .map(scenario => ({ scenarioId: scenario.training, assetId: scenario.asset }));
          // One update, so the run sync never sees a half-ended run and adds devices back.
          if (ended.length) scenarioRunStore.getState().endRunTargets(ended);
        })
      : null;
    return () => {
      stopRuns();
      stopTwin?.();
    };
  }, [admin]);
}
