export default function ScenarioResponseSections({ faults, recovery, steps }) {
  return (
    <>
      {(faults || recovery) && (
        <div className="admin-scenario-step-pair">
          {faults && (
            <section
              className="admin-scenario-steps"
              data-tone="fault"
              aria-labelledby="scenario-faults-title"
            >
              <h2 id="scenario-faults-title">장애 내용</h2>
              {faults}
            </section>
          )}
          {recovery && (
            <section
              className="admin-scenario-steps"
              data-tone="recovery"
              aria-labelledby="scenario-recovery-title"
            >
              <h2 id="scenario-recovery-title">복구 완료 조건</h2>
              {recovery}
            </section>
          )}
        </div>
      )}
      {steps && (
        <section className="admin-scenario-flow" aria-labelledby="scenario-flow-title">
          <h2 id="scenario-flow-title">교육생 진행 단계</h2>
          {steps}
        </section>
      )}
    </>
  );
}
