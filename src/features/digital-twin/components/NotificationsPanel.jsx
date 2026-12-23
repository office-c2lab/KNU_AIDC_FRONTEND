import { uiClass } from '../../../styles/interfaceStyles.js';
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { studentPaths } from '../../../router/appPaths.js';
import { useDigitalTwinStore } from '../../../stores/digitalTwinStore.js';
import { SCENARIOS, SCENARIO_BY_ID, isTrainingIncident } from '../scene/config/scenarioConfig.js';
import { assetDisplayId } from '../scene/config/assetCatalog.js';
import { panelSurface } from './uiStyles.js';
import './NotificationsPanel.css';
const scenarioById = SCENARIO_BY_ID;
const eventTimeFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const eventLevels = { danger: 'critical', success: 'resolved', warning: 'warning' };
const alertLabels = { danger: '장애', warning: '경고' };
const alertTimeFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function ScenarioAlertList({ alerts, onSelect }) {
  return (
    <ul className={uiClass('alarm-list')} aria-label="실습 경보" aria-live="assertive">
      {alerts.map(alert => (
        <li key={alert.id} className="scenario-alert-row">
          <button
            type="button"
            className={uiClass('alarm-item')}
            data-level={eventLevels[alert.level]}
            onClick={() => onSelect(alert)}
          >
            <span className={uiClass('alarm-level')} aria-hidden="true" />
            <span className={uiClass('alarm-copy')}>
              <b>
                [{alert.status ?? alertLabels[alert.level]}] {alert.message}
              </b>
              <small>{alert.scenario.code} · 눌러서 장비 보기</small>
            </span>
            <time className={uiClass('alarm-time')} dateTime={alert.issuedAt}>
              {alertTimeFormat.format(new Date(alert.issuedAt))}
            </time>
          </button>
        </li>
      ))}
    </ul>
  );
}

function NotificationEventHistory({ events }) {
  return (
    <section aria-labelledby="notification-event-heading" className="border-t border-[#45658b55]">
      <h3
        id="notification-event-heading"
        className="px-4 pt-3 text-sm font-semibold text-[#dce9f8]"
      >
        최근 이벤트
      </h3>
      <ul className={uiClass('alarm-list')} aria-live="polite">
        {events.map(event => {
          const scenario = scenarioById.get(event.scenarioId);
          return (
            <li
              key={event.id}
              className={uiClass('alarm-item')}
              data-level={eventLevels[event.kind] ?? 'info'}
            >
              <span className={uiClass('alarm-level')} aria-hidden="true" />
              <div className={uiClass('alarm-copy')}>
                <b>{event.action}</b>
                {scenario && <small>{scenario.title}</small>}
              </div>
              <time className={uiClass('alarm-time')} dateTime={event.timestamp}>
                {eventTimeFormat.format(new Date(event.timestamp))}
              </time>
            </li>
          );
        })}
        {!events.length && (
          <li className={uiClass('dashboard-empty')}>기록된 이벤트가 없습니다.</li>
        )}
      </ul>
    </section>
  );
}

export default function NotificationsPanel({
  dashboardMode = false,
  showEventHistory = false,
  scenarioAlerts = [],
  // The 3D twin page fills the incident list itself, so its incidents count here too.
  listsIncidents = dashboardMode,
  // Trainees see each training run as an alert row, so its incident is left out.
  hidesTrainingIncidents = false,
  // Where a clicked incident is shown in 3D.
  twinPath = studentPaths.twin,
}) {
  const navigate = useNavigate();
  const requestAssetFocus = useDigitalTwinStore(state => state.requestAssetFocus);
  const setScenarioState = useDigitalTwinStore(state => state.setScenarioState);
  const open = useDigitalTwinStore(state => state.notificationsOpen);
  const setOpen = useDigitalTwinStore(state => state.setNotificationsOpen);
  const allIncidents = useDigitalTwinStore(state => state.incidents);
  const incidents = hidesTrainingIncidents
    ? allIncidents.filter(incident => !isTrainingIncident(incident.id))
    : allIncidents;
  const events = useDigitalTwinStore(state => (showEventHistory ? state.auditEvents : null));
  const panelRef = useRef(null);
  const showIncident = scenario => {
    setOpen(false);
    setScenarioState({ chosenScenarioId: scenario.id, selectedIncidentId: scenario.id });
    requestAssetFocus(scenario.asset);
    navigate(twinPath);
  };
  const closeRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus({
      preventScroll: true,
    });
    const close = () => {
      setOpen(false);
      document.getElementById('header-alarm')?.focus({
        preventScroll: true,
      });
    };
    const onPointerDown = event => {
      if (!panelRef.current?.contains(event.target) && !event.target.closest('#header-alarm'))
        setOpen(false);
    };
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, setOpen]);
  return (
    <section
      aria-hidden={!open}
      inert={!open}
      ref={panelRef}
      id="notifications-panel"
      className={`notifications-panel ${panelSurface} fixed top-[78px] right-[26px] z-[100] w-[min(400px,calc(var(--app-viewport-width,100vw)-32px))] max-h-[calc(var(--app-viewport-height,100dvh)-100px)] overflow-y-auto rounded-[7px]`}
      role="region"
      aria-labelledby="alarm-heading"
      hidden={!open}
    >
      <div className={uiClass('notifications-heading')}>
        <h2 id="alarm-heading">알림 및 이벤트</h2>
        <span className={uiClass('module-readout')} id="alarm-count">
          {showEventHistory ? '진행 중' : '전체'}{' '}
          {(listsIncidents ? incidents.length : 0) + scenarioAlerts.length}건
        </span>
        <button
          ref={closeRef}
          type="button"
          aria-label="알림 닫기"
          onClick={() => {
            setOpen(false);
            document.getElementById('header-alarm')?.focus({
              preventScroll: true,
            });
          }}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      {scenarioAlerts.length > 0 && (
        <ScenarioAlertList
          alerts={scenarioAlerts}
          onSelect={alert => {
            setOpen(false);
            requestAssetFocus(alert.assetId);
            navigate(studentPaths.twin);
          }}
        />
      )}
      <ul className={uiClass('alarm-list')} id="alarm-list" aria-live="polite">
        {listsIncidents &&
          [...incidents].reverse().map(incident => {
            const scenario = scenarioById.get(incident.id);
            if (!scenario) return null;
            return (
              <li
                className={uiClass('alarm-item')}
                data-level="critical"
                key={incident.id}
                role="button"
                tabIndex={0}
                aria-label={`${scenario.title}, ${assetDisplayId(scenario.asset)}. 눌러서 3D에서 보기`}
                onClick={() => showIncident(scenario)}
                onKeyDown={event => {
                  if (event.key !== 'Enter' && event.key !== ' ') return;
                  event.preventDefault();
                  showIncident(scenario);
                }}
              >
                <span className={uiClass('alarm-level')}></span>
                <div className={uiClass('alarm-copy')}>
                  <b>{scenario.title}</b>
                  <small>{assetDisplayId(scenario.asset)} · 진행 중</small>
                </div>
                <div className={uiClass('alarm-meta')}>
                  <time className={uiClass('alarm-time')}>
                    {new Intl.DateTimeFormat('ko-KR', {
                      timeZone: 'Asia/Seoul',
                      hour: '2-digit',
                      minute: '2-digit',
                    }).format(new Date(incident.started))}
                  </time>
                  <span className={uiClass('alarm-severity')}>{scenario.status}</span>
                </div>
              </li>
            );
          })}
        {listsIncidents && !incidents.length && !scenarioAlerts.length && (
          <li className={uiClass('dashboard-empty')}>진행 중인 알림이 없습니다.</li>
        )}
      </ul>
      {showEventHistory && <NotificationEventHistory events={events} />}
    </section>
  );
}
