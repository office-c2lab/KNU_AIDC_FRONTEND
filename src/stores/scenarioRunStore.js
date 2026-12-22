import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { sanitizeRuns, withoutRunTarget } from '../features/scenario/scenarioCatalog.js';

const storageName = 'knu-aidc-scenario-runs';

// Training scenario runs started by the admin, keyed by scenario ID.
// Kept in localStorage so trainee tabs in the same browser follow the admin.
export const useScenarioRunStore = create(
  persist(
    set => ({
      runs: {},
      toggleRun: (id, targetIds = []) =>
        set(state => {
          const run = state.runs[id];
          if (!run?.active && !targetIds.length) return state;
          return {
            runs: {
              ...state.runs,
              [id]: run?.active
                ? { ...run, active: false }
                : { active: true, startedAt: new Date().toISOString(), targetIds },
            },
          };
        }),
      // The trainee finished the recovery: the run stops and records when.
      completeRun: id =>
        set(state => {
          const run = state.runs[id];
          if (!run?.active) return state;
          return {
            runs: {
              ...state.runs,
              [id]: { ...run, active: false, recoveredAt: new Date().toISOString() },
            },
          };
        }),
      // Ends runs on the given devices in one update; a run stops with its last device.
      endRunTargets: targets =>
        set(state => {
          const runs = targets.reduce(
            (next, { scenarioId, assetId }) => withoutRunTarget(next, scenarioId, assetId),
            state.runs
          );
          return runs === state.runs ? state : { runs };
        }),
    }),
    {
      name: storageName,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ runs }) => ({ runs }),
      merge: (saved, current) => ({ ...current, runs: sanitizeRuns(saved?.runs) }),
    }
  )
);

// Another tab (the admin's) changed the runs.
globalThis.addEventListener?.('storage', event => {
  if (event.key === storageName || event.key === null) useScenarioRunStore.persist.rehydrate();
});

export const scenarioRunStore = useScenarioRunStore;
