import { uiClass } from '../styles/interfaceStyles.js';
import { useInterfaceScale } from '../hooks/useInterfaceScale.js';
import { Outlet, useLocation } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
import AppHeader from '../features/digital-twin/components/AppHeader.jsx';
import CampusBackdrop from '../components/CampusBackdrop.jsx';
import NotificationsPanel from '../features/digital-twin/components/NotificationsPanel.jsx';
import { adminPaths, studentPaths } from '../router/appPaths.js';
import { useScenarioAlerts } from '../features/scenario/useScenarioAlerts.js';
import { useTrainingIncidentSync } from '../features/scenario/useTrainingIncidentSync.js';

const seenAlertsKey = 'knu-aidc-seen-scenario-alerts';

function readSeenAlerts() {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(seenAlertsKey) ?? '[]'));
  } catch {
    return new Set();
  }
}

// Opens the notification panel once for each alert this trainee session has not seen yet.
function useOpenOnNewAlert(alerts) {
  const setNotificationsOpen = useDigitalTwinStore(state => state.setNotificationsOpen);
  const seen = useRef(null);
  useEffect(() => {
    seen.current ??= readSeenAlerts();
    const fresh = alerts.filter(alert => !seen.current.has(alert.id));
    if (!fresh.length) return;
    for (const alert of fresh) seen.current.add(alert.id);
    try {
      sessionStorage.setItem(seenAlertsKey, JSON.stringify([...seen.current]));
    } catch {
      // Without storage the panel may reopen after a reload; alerts still show.
    }
    setNotificationsOpen(true);
  }, [alerts, setNotificationsOpen]);
}
export default function AppLayout({ admin = false }) {
  const scaleClass = useInterfaceScale();
  const location = useLocation();
  const paths = admin ? adminPaths : studentPaths;
  const pathname = location.pathname.replace(/\/+$/, '') || '/';
  const twinMode = pathname === paths.twin;
  // The twin's equipment list uses the scrolling dashboard styling.
  const systemMode = pathname === paths.equipment;
  const operationsMode = !admin && pathname === studentPaths.dashboard;
  const dashboardMode = systemMode || operationsMode;
  const advanceSimulation = useDigitalTwinStore(state => state.advanceSimulation);
  // Scenario alerts are raised by the admin and shown to trainees only.
  const scenarioAlerts = useScenarioAlerts(!admin);
  useOpenOnNewAlert(scenarioAlerts);
  useTrainingIncidentSync(admin);
  useEffect(() => {
    const interval = setInterval(() => advanceSimulation(2), 2000);
    return () => clearInterval(interval);
  }, [advanceSimulation]);
  return (
    <div
      className={uiClass(
        `digital-twin-root relative overflow-hidden bg-[#071024] [scrollbar-width:thin] [scrollbar-color:#55779a_transparent] [&_*]:[scrollbar-width:thin] [&_*]:[scrollbar-color:#55779a_transparent] [&_:where(button,a[href],summary,select,label[for],input[type=button],input[type=submit],input[type=reset],input[type=checkbox],input[type=radio],[role=button],[role=tab],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[data-asset-modal-close],[data-scenario-focus]):not(:disabled):not([aria-disabled=true])]:cursor-pointer [&_[aria-disabled=true]]:cursor-default [&.dashboard-root]:text-dashboard-text ${scaleClass}${dashboardMode ? ' dashboard-root' : ''}`
      )}
    >
      {operationsMode && <CampusBackdrop fixed />}
      <AppHeader
        paths={paths}
        alertCount={scenarioAlerts.length}
        hidesTrainingIncidents={!admin}
        key={twinMode ? `twin-${location.key}` : systemMode ? `system-${location.key}` : 'app'}
      />
      <NotificationsPanel
        dashboardMode={dashboardMode}
        showEventHistory={operationsMode}
        scenarioAlerts={scenarioAlerts}
        listsIncidents={dashboardMode || twinMode}
        twinPath={paths.twin}
        hidesTrainingIncidents={!admin}
      />
      <Outlet />
    </div>
  );
}
