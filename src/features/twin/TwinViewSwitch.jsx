import { NavLink } from 'react-router-dom';
import { uiClass } from '../../styles/interfaceStyles.js';
import { panelTab } from '../digital-twin/components/uiStyles.js';

// Top of the twin sidebar: the 3D scene or the equipment list, both under one layout.
export default function TwinViewSwitch({ paths }) {
  const views = [
    { to: paths.twin, label: '디지털 트윈' },
    { to: paths.equipment, label: '설비 아키텍처' },
  ];
  return (
    // A div with the navigation role: the sidebar pads every <nav> on narrow screens.
    <div
      role="navigation"
      className={uiClass(
        'relative z-[3] grid shrink-0 grid-cols-2 gap-1 border-b border-[#45678d68] p-3'
      )}
      aria-label="디지털 트윈 보기 방식"
    >
      {views.map(view => (
        <NavLink
          key={view.to}
          to={view.to}
          end
          className={uiClass(
            `${panelTab} grid h-9 place-items-center rounded-[3px] border-[#2e496a] text-[13px] font-semibold`
          )}
        >
          {view.label}
        </NavLink>
      ))}
    </div>
  );
}
