import { Check, ChevronDown } from 'lucide-react';
import { useMenuButton } from '../../hooks/useMenuButton.js';
import { panelTab } from '../../features/digital-twin/components/uiStyles.js';

export default function AdminListDropdown({ label, value, options, onChange, className = '' }) {
  const { open, close, rootRef, triggerProps, menuProps } = useMenuButton();
  const selected = options.find(([key]) => key === value)?.[1];

  return (
    <div className={`admin-scenario-status-filter admin-list-dropdown ${className}`} ref={rootRef}>
      <button
        type="button"
        className="admin-scenario-status-trigger"
        {...triggerProps}
        aria-label={`${label}: ${selected}`}
      >
        <span>{selected}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      {open && (
        <div className="admin-scenario-menu" {...menuProps} aria-label={label}>
          {options.map(([key, optionLabel]) => (
            <button
              key={key}
              type="button"
              role="menuitemradio"
              aria-checked={key === value}
              tabIndex={-1}
              className={`${panelTab} admin-scenario-menu-item`}
              onClick={() => {
                onChange(key);
                close(true);
              }}
            >
              <span>{optionLabel}</span>
              {key === value && <Check size={15} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
