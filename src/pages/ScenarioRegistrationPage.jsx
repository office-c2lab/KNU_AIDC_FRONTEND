import { useLocation, useNavigate } from 'react-router-dom';
import { ScenarioBackLink } from '../features/scenario/ScenarioDetail.jsx';
import ScenarioForm from '../features/scenario/ScenarioForm.jsx';
import { saveScenario } from '../features/scenario/registeredScenarioStore.js';
import { adminPaths } from '../router/appPaths.js';
import '../features/scenario/scenario.css';

export default function ScenarioRegistrationPage() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const listLocation = { pathname: adminPaths.scenario, search };

  return (
    <main className="admin-scenario-page" aria-labelledby="scenario-registration-title">
      <div className="admin-scenario-workspace-layout admin-scenario-detail-layout admin-scenario-editor-layout">
        <ScenarioForm
          heading={
            <>
              <ScenarioBackLink to={listLocation} />
              <h1 id="scenario-registration-title" className="sr-only">
                시나리오 등록
              </h1>
            </>
          }
          onCancel={() => navigate(listLocation, { replace: true })}
          onSave={saveScenario}
          onSaved={scenario => navigate(`${adminPaths.scenario}/${scenario.id}`, { replace: true })}
        />
      </div>
    </main>
  );
}
