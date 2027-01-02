import ScenarioResponseSections from './ScenarioResponseSections.jsx';

export default function ScenarioResponse({ scenario }) {
  const faultItems = scenario.faults.map((item, index) => <li key={index}>{item}</li>);
  const recoveryItems = scenario.recovery.map((item, index) => <li key={index}>{item}</li>);
  const stepItems = scenario.steps.map((item, index) => <li key={index}>{item}</li>);
  return (
    <ScenarioResponseSections
      faults={faultItems.length ? <ul>{faultItems}</ul> : null}
      recovery={recoveryItems.length ? <ul>{recoveryItems}</ul> : null}
      steps={stepItems.length ? <ol>{stepItems}</ol> : null}
    />
  );
}
