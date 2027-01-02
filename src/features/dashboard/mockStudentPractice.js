import { mockStudentAccounts } from '../demo/mockAccounts.js';
import { builtInScenarios } from '../scenario/scenarioCatalog.js';

const dayMs = 24 * 60 * 60 * 1000;
const minuteMs = 60 * 1000;
const termStart = Date.parse('2026-12-07T09:00:00+09:00');

// The final three students haven't run a scenario. Earlier participants are at different points.
const attemptedModules = [
  4, 4, 3, 4, 2, 4, 3, 4, 2, 4, 3, 4, 1, 4, 3, 2, 3, 4, 4, 2, 3, 1, 4, 3, 2, 3, 2,
];

function seeded(seed) {
  let value = seed;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function createMockStudentPractice() {
  return mockStudentAccounts.slice(0, attemptedModules.length).map((student, index) => {
    const random = seeded(Number(student.username));
    const records = builtInScenarios
      .slice(0, attemptedModules[index])
      .flatMap((scenario, order) => {
        const weekday = order * 4 + (index % 4);
        const classDay = weekday + Math.floor(weekday / 5) * 2;
        const startedAt = termStart + classDay * dayMs + Math.round(random() * 360) * minuteMs;
        const resolved = random() > 0.12 + order * 0.09;
        const durationSec = Math.round(240 + random() * 480 + order * 110);
        const id = `${student.id}-${scenario.id}`;
        const attempt = {
          id: `${id}-1`,
          scenarioId: scenario.id,
          startedAt: new Date(startedAt),
          resolved,
          durationSec,
        };
        if (resolved || random() > 0.55) return [attempt];

        return [
          attempt,
          {
            id: `${id}-2`,
            scenarioId: scenario.id,
            startedAt: new Date(startedAt + (40 + Math.round(random() * 90)) * minuteMs),
            resolved: random() > 0.3,
            durationSec: Math.round(durationSec * (0.65 + random() * 0.25)),
          },
        ];
      });

    return { accountId: student.id, records: records.sort((a, b) => b.startedAt - a.startedAt) };
  });
}
