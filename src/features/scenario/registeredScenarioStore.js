import { create } from 'zustand';
import { assetDisplayId } from '../digital-twin/scene/config/assetCatalog.js';
import { builtInScenarios } from './scenarioCatalog.js';

const storageKey = 'knu-aidc-registered-scenarios';
const emptyCatalog = { scenarios: [], overrides: {}, deletedIds: [], lastSequence: 0 };

function readCatalog() {
  const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
  if (stored === null) return emptyCatalog;
  // The first version stored registered scenarios as a plain array.
  if (Array.isArray(stored)) return { ...emptyCatalog, scenarios: stored };
  if (!Array.isArray(stored.scenarios) || !Array.isArray(stored.deletedIds)) {
    throw new Error('Invalid scenario storage');
  }
  return stored;
}

function loadCatalog() {
  try {
    return readCatalog();
  } catch {
    return emptyCatalog;
  }
}

export const useScenarioCatalogStore = create(() => ({ catalog: loadCatalog() }));

globalThis.addEventListener?.('storage', event => {
  if (event.key === storageKey || event.key === null) {
    useScenarioCatalogStore.setState({ catalog: loadCatalog() });
  }
});

export function listManagedScenarios({ scenarios, overrides, deletedIds }) {
  return [
    ...builtInScenarios
      .filter(scenario => !deletedIds.includes(scenario.id))
      .map(scenario => ({ ...scenario, ...overrides[scenario.id] })),
    ...scenarios,
  ];
}

async function changeCatalog(change) {
  const save = () => {
    let current;
    try {
      current = readCatalog();
    } catch {
      throw new Error('시나리오 목록을 불러올 수 없습니다. 브라우저 저장소를 확인해주세요.');
    }
    const { catalog, result } = change(current);
    try {
      localStorage.setItem(storageKey, JSON.stringify(catalog));
    } catch {
      throw new Error('변경사항을 저장할 수 없습니다. 브라우저 저장소를 확인해주세요.');
    }
    useScenarioCatalogStore.setState({ catalog });
    return result;
  };
  return navigator.locks ? navigator.locks.request(storageKey, save) : save();
}

export async function saveScenario(
  { name, goal, description, assetIds, faults, recovery, steps },
  id
) {
  if (![name, goal, description].every(value => value.trim())) {
    throw new Error('시나리오 이름, 교육 목표, 설명을 모두 입력해주세요.');
  }
  const details = {
    name: name.trim(),
    goal: goal.trim(),
    description: description.trim().split(/\n\s*\n/),
    ...(faults && { faults }),
    ...(recovery && { recovery }),
    ...(steps && { steps }),
  };
  const equipmentLabels = Object.fromEntries(
    assetIds.map(assetId => [assetId, assetDisplayId(assetId)])
  );

  return changeCatalog(current => {
    const builtIn = builtInScenarios.find(scenario => scenario.id === id);
    if (builtIn && !current.deletedIds.includes(id)) {
      return {
        catalog: { ...current, overrides: { ...current.overrides, [id]: details } },
        result: { ...builtIn, ...details },
      };
    }

    if (id) {
      const existing = current.scenarios.find(scenario => scenario.id === id);
      if (!existing) throw new Error('이미 삭제된 시나리오입니다.');
      const result = { ...existing, ...details, equipmentLabels };
      return {
        catalog: {
          ...current,
          scenarios: current.scenarios.map(scenario => (scenario.id === id ? result : scenario)),
        },
        result,
      };
    }

    const sequence = nextSequence(current);
    const code = `SC-${String(sequence).padStart(2, '0')}`;
    const result = {
      id: `registered-${code.toLowerCase()}`,
      code,
      faults: [],
      recovery: [],
      steps: [],
      ...details,
      equipmentLabels,
    };
    return {
      catalog: { ...current, lastSequence: sequence, scenarios: [...current.scenarios, result] },
      result,
    };
  });
}

function nextSequence(catalog) {
  return (
    Math.max(
      catalog.lastSequence,
      ...[...builtInScenarios, ...catalog.scenarios].map(
        scenario => Number(scenario.code.slice(3)) || 0
      )
    ) + 1
  );
}

export async function deleteScenario(id, isActive) {
  return changeCatalog(current => {
    if (isActive()) throw new Error('진행 중인 시나리오는 종료한 뒤 삭제할 수 있습니다.');
    const builtIn = builtInScenarios.some(scenario => scenario.id === id);
    const available = builtIn
      ? !current.deletedIds.includes(id)
      : current.scenarios.some(scenario => scenario.id === id);
    if (!available) throw new Error('이미 삭제된 시나리오입니다.');
    const overrides = { ...current.overrides };
    delete overrides[id];
    return {
      catalog: {
        ...current,
        lastSequence: nextSequence(current) - 1,
        overrides,
        deletedIds: builtIn ? [...current.deletedIds, id] : current.deletedIds,
        scenarios: builtIn
          ? current.scenarios
          : current.scenarios.filter(scenario => scenario.id !== id),
      },
    };
  });
}
