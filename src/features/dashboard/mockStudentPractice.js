import { builtInScenarios } from '../scenario/scenarioCatalog.js';

// Example records for the admin history page until a backend provides real ones.
const STUDENT_COUNT = 20;

// Small seeded generator so every visit shows the same examples.
function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return value / 2147483648;
  };
}

export function createMockStudentPractice(baseTime) {
  const random = seeded(20261223);
  const day = 24 * 60 * 60_000;
  return Array.from({ length: STUDENT_COUNT }, (_, index) => {
    const name = `교육생${String(index + 1).padStart(2, '0')}`;
    const records = builtInScenarios.map((scenario, order) => {
      // Later scenarios ran more recently and are solved less often.
      const startedAt = new Date(
        baseTime - (builtInScenarios.length - order) * day * 0.6 - random() * 4 * 60 * 60_000
      );
      const resolved = random() > 0.15 + order * 0.08;
      const durationSec = resolved ? Math.round(300 + random() * 600) : null;
      return {
        id: `${name}-${scenario.id}`,
        scenarioId: scenario.id,
        resolved,
        startedAt,
        durationSec,
      };
    });
    return { id: name, name, records };
  });
}
