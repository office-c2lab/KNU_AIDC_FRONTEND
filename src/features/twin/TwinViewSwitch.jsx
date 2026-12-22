import { NavLink } from 'react-router-dom';
import { Box, Network } from 'lucide-react';

// Top of the twin sidebar: the 3D scene or the equipment list, both under one layout.
export default function TwinViewSwitch({ paths }) {
  const views = [
    { to: paths.twin, label: '디지털 트윈', Icon: Box },
    { to: paths.equipment, label: '설비 아키텍처', Icon: Network },
  ];
  return (
    // A div with the navigation role: the sidebar pads every <nav> on narrow screens.
    <div role="navigation" className="twin-view-switch" aria-label="디지털 트윈 보기 방식">
      {views.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} end={to === paths.twin}>
          <Icon size={16} aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </div>
  );
}
