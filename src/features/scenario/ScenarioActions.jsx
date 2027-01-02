import { Ellipsis, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMenuButton } from '../../hooks/useMenuButton.js';
import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';
import { getTrainingRuns } from '../digital-twin/scene/config/scenarioConfig.js';
import { panelTab } from '../digital-twin/components/uiStyles.js';
import ScenarioChangeConfirmation from './ScenarioChangeConfirmation.jsx';
import { deleteScenario } from './registeredScenarioStore.js';

export default function ScenarioActions({ scenario, editTo, onDeleted }) {
  const { open, close, rootRef, triggerProps, menuProps } = useMenuButton();
  const [showDelete, setShowDelete] = useState(false);

  return (
    <div className="admin-scenario-status-filter admin-scenario-actions" ref={rootRef}>
      <button
        type="button"
        {...triggerProps}
        className={`${panelTab} admin-scenario-action-trigger`}
        aria-label="시나리오 메뉴"
        title="시나리오 메뉴"
      >
        <Ellipsis size={19} aria-hidden="true" />
      </button>
      {open && (
        <div className="admin-scenario-menu" {...menuProps} aria-label="시나리오 작업">
          <Link
            to={editTo}
            role="menuitem"
            tabIndex={-1}
            className={`${panelTab} admin-scenario-menu-item`}
            onClick={() => close()}
          >
            <Pencil size={15} aria-hidden="true" />
            수정
          </Link>
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            className={`${panelTab} admin-scenario-menu-item admin-scenario-delete-item`}
            onClick={() => {
              close(true);
              setShowDelete(true);
            }}
          >
            <Trash2 size={15} aria-hidden="true" />
            삭제
          </button>
        </div>
      )}
      {showDelete && (
        <ScenarioChangeConfirmation
          action="delete"
          name={scenario.name}
          onClose={() => setShowDelete(false)}
          onConfirm={async () => {
            await deleteScenario(scenario.id, () =>
              Boolean(
                getTrainingRuns(useDigitalTwinStore.getState().incidents)[scenario.id]?.active
              )
            );
            onDeleted();
          }}
        />
      )}
    </div>
  );
}
