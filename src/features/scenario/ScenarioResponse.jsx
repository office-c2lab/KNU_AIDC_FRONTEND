function ScenarioSteps({ id, title, items, tone = 'fault' }) {
  return (
    <section className="admin-scenario-steps" data-tone={tone} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <ul>
        {items.map(item => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export default function ScenarioResponse({ scenario }) {
  return (
    <>
      <div className="admin-scenario-step-pair">
        <ScenarioSteps id="scenario-faults-title" title="장애 내용" items={scenario.faults} />
        <ScenarioSteps
          id="scenario-recovery-title"
          title="복구 완료 조건"
          items={scenario.recovery}
          tone="recovery"
        />
      </div>
      <section className="admin-scenario-flow" aria-labelledby="scenario-flow-title">
        <h2 id="scenario-flow-title">교육생 진행 단계</h2>
        <ol>
          {scenario.steps.map(step => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
    </>
  );
}
