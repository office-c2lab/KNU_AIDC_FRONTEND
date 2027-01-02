export default function ScenarioDetailBody({ heading, description, goal, equipment, children }) {
  return (
    <div className="admin-scenario-detail-body">
      <div className="admin-scenario-intro">
        <header className="admin-scenario-detail-heading">{heading}</header>
        <section
          className="admin-scenario-detail-section"
          aria-labelledby="scenario-description-title"
        >
          <h2 id="scenario-description-title">시나리오 설명</h2>
          {description}
        </section>
        <section className="admin-scenario-detail-section" aria-labelledby="scenario-goals-title">
          <h2 id="scenario-goals-title">교육 목표</h2>
          {goal}
        </section>
      </div>
      <section className="admin-scenario-equipment" aria-labelledby="scenario-equipment-title">
        <h2 id="scenario-equipment-title">실습 대상 장비</h2>
        {equipment}
      </section>
      {children}
    </div>
  );
}
