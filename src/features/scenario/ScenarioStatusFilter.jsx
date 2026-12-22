import { ChevronDown } from 'lucide-react';
import { useMenuButton } from '../../hooks/useMenuButton.js';
import { panelTab } from '../digital-twin/components/uiStyles.js';

export default function ScenarioStatusFilter({ value, statusLabels, onChange }) {
  const { open, close, rootRef, triggerProps, menuProps } = useMenuButton();
  const options = [['', '전체 상태'], ...Object.entries(statusLabels)];
  const label = value ? statusLabels[value] : '전체 상태';

  return (
    <div className="admin-scenario-status-filter" ref={rootRef}>
      <button
        type="button"
        className="admin-scenario-status-trigger"
        {...triggerProps}
        aria-label={`실행 상태 필터: ${label}`}
      >
        {label}
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="admin-scenario-menu" {...menuProps} aria-label="실행 상태 필터">
          {options.map(([status, option]) => (
            <button
              key={status}
              type="button"
              role="menuitemradio"
              aria-checked={value === status}
              tabIndex={-1}
              className={`${panelTab} admin-scenario-menu-item`}
              onClick={() => {
                onChange(status);
                close(true);
              }}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
