import { ChevronRight, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminPaths } from '../../../router/appPaths.js';
import { openRackTerminalById, rackHasTerminal } from '../openRackTerminalById.js';
import { useDigitalTwinStore } from '../../../stores/digitalTwinStore.js';
import {
  builtInScenarios,
  trainingAssetLabel,
  trainingIncidentId,
} from '../../scenario/scenarioCatalog.js';
import { getAssetDisplayCopy } from '../scene/config/assetCatalog.js';
import useAssetTelemetry from '../useAssetTelemetry.js';
import { canRecoverUps } from '../../scenario/upsRecovery.js';
import { useUpsRecoveryStore } from '../../../stores/upsRecoveryStore.js';
import { panelTab } from './uiStyles.js';
import { EquipmentIcon } from './equipmentIcons.js';
import './SelectedAssetPopup.css';

const incidentTitles = {
  'mvp-cpu-overload': '웹 서비스 응답 지연',
  'mvp-login-anomaly': '로그인 실패 반복 발생',
  'mvp-ups-output': 'UPS 출력 중단',
};
const incidentClock = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export default function SelectedAssetPopup({ admin = false }) {
  const selectedId = useDigitalTwinStore(state => state.selectedId);
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const asset = assets.find(item => item.id === selectedId);
  const data = useAssetTelemetry(asset);
  const copy = getAssetDisplayCopy(asset);
  const status = data?.status ?? '정상';
  const tone = status === '정상' ? '#69cfb8' : status === '주의' ? '#edc879' : '#ff92a4';
  const issues = data?.issues.filter(issue => issue.state !== '정상') ?? [];
  const incidentIds = new Set(useDigitalTwinStore(state => state.incidents).map(item => item.id));
  const openUpsRecovery = useUpsRecoveryStore(state => state.open);

  return (
    <section
      id="selected-asset-popup"
      className="selected-asset-popup"
      hidden={!asset}
      aria-label="선택 장비 요약"
      data-status={status}
      style={{ '--popup-tone': tone }}
    >
      <header>
        <EquipmentIcon type={asset?.type} size={22} aria-hidden="true" />
        <h3 className="selected-asset-title">{copy?.name}</h3>
        <span className="selected-asset-status">
          <i aria-hidden="true" />
          {status}
        </span>
        <button
          id="selected-asset-close"
          type="button"
          className={panelTab}
          aria-label="장비 선택 해제"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </header>
      {asset && (
        <p className="selected-asset-id">
          {trainingAssetLabel(asset.id)} · {asset.location}
        </p>
      )}
      {copy?.summary && <p className="selected-asset-summary">{copy.summary}</p>}
      {issues.map(({ scenario, incident, reason, primary, state }) => {
        const training = builtInScenarios.find(
          item => trainingIncidentId(item, asset.id) === incident.id
        );
        const title = training
          ? asset.id === 'PDU-A'
            ? '전력 공급 중단'
            : incidentTitles[training.id]
          : primary
            ? scenario.title
            : reason;
        const started = incident.started == null ? null : new Date(incident.started);
        const hasTime = started && Number.isFinite(started.getTime());
        return (
          <div className="selected-asset-incident" key={incident.id} data-state={state}>
            <div className="selected-asset-incident-note">
              <strong>{title}</strong>
              {hasTime && (
                <time dateTime={started.toISOString()}>{incidentClock.format(started)} 발생</time>
              )}
            </div>
            {training && admin && (
              <Link
                className={`${panelTab} selected-asset-scenario`}
                to={`${adminPaths.scenario}/${training.id}`}
                aria-label={`시나리오 자세히 보기 · ${training.name}`}
              >
                시나리오 자세히 보기
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            )}
            {/* SC-03: the trainee recovers the A feed in the UPS panel. */}
            {training && !admin && canRecoverUps(asset, incidentIds) && (
              <button
                type="button"
                className={`${panelTab} selected-asset-scenario`}
                onClick={() => openUpsRecovery(asset.id)}
                aria-label={`${trainingAssetLabel(asset.id)} UPS 점검`}
              >
                UPS 점검
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            )}
            {/* Trainees go straight to the device's terminal. */}
            {training && !admin && rackHasTerminal(asset) && (
              <button
                type="button"
                className={`${panelTab} selected-asset-scenario`}
                onClick={() => openRackTerminalById(asset.id)}
                aria-label={`${trainingAssetLabel(asset.id)} 터미널 열기`}
              >
                터미널 열기
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}
