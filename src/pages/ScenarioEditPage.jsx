import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ScenarioBackLink } from '../features/scenario/ScenarioDetail.jsx';
import ScenarioChangeConfirmation from '../features/scenario/ScenarioChangeConfirmation.jsx';
import ScenarioForm from '../features/scenario/ScenarioForm.jsx';
import {
  listManagedScenarios,
  saveScenario,
  useScenarioCatalogStore,
} from '../features/scenario/registeredScenarioStore.js';
import { adminPaths } from '../router/appPaths.js';
import '../features/scenario/scenario.css';

export default function ScenarioEditPage() {
  const { scenarioId } = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const catalog = useScenarioCatalogStore(state => state.catalog);
  const scenario = listManagedScenarios(catalog).find(item => item.id === scenarioId);
  const [draft, setDraft] = useState(null);
  const detailLocation = { pathname: `${adminPaths.scenario}/${scenarioId}`, search };
  const listLocation = { pathname: adminPaths.scenario, search };
  const returnToDetail = () => navigate(detailLocation, { replace: true });

  return (
    <main className="admin-scenario-page" aria-labelledby="scenario-edit-title">
      <div className="admin-scenario-workspace-layout admin-scenario-detail-layout admin-scenario-editor-layout">
        {scenario ? (
          <ScenarioForm
            key={scenarioId}
            scenario={scenario}
            heading={
              <>
                <ScenarioBackLink to={detailLocation} label="시나리오 상세로 돌아가기" />
                <h1 id="scenario-edit-title" className="sr-only">
                  시나리오 수정
                </h1>
              </>
            }
            onCancel={returnToDetail}
            onSave={fields => setDraft({ fields, scenarioId })}
          />
        ) : (
          <header className="admin-scenario-detail-heading">
            <ScenarioBackLink to={listLocation} />
            <h1 id="scenario-edit-title">시나리오를 찾을 수 없습니다.</h1>
          </header>
        )}
      </div>
      {scenario && draft?.scenarioId === scenarioId && (
        <ScenarioChangeConfirmation
          action="edit"
          name={draft.fields.name.trim()}
          onClose={() => setDraft(null)}
          onConfirm={async () => {
            await saveScenario(draft.fields, scenarioId);
            returnToDetail();
          }}
        />
      )}
    </main>
  );
}
