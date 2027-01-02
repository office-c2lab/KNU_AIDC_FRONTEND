import { ChevronRight, X } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { adminPaths } from '../../../router/appPaths.js';
import { openRackTerminalById, rackHasTerminal } from '../openRackTerminalById.js';
import { useDigitalTwinStore } from '../../../stores/digitalTwinStore.js';
import { builtInScenarios, trainingAssetLabel } from '../../scenario/scenarioCatalog.js';
import { getAssetDisplayCopy, rackHasFirewall } from '../scene/config/assetCatalog.js';
import { getAssetSummaryMetrics } from '../assetSummaryMetrics.js';
import useAssetTelemetry from '../useAssetTelemetry.js';
import { panelTab } from './uiStyles.js';
import { EquipmentIcon } from './equipmentIcons.js';
import './SelectedAssetPopup.css';

const GpuDetailDialog = lazy(() => import('./GpuDetailDialog.jsx'));

const incidentClock = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// In the 3D view it follows the scene's selection, and the scene places and closes it.
// Another view passes its own device, id, placement and onClose.
export default function SelectedAssetPopup({
  admin = false,
  id = 'selected-asset-popup',
  ref,
  assetId,
  onClose,
}) {
  const [request, setRequest] = useState(null);
  const { key: pageKey } = useLocation();
  const sceneAssetId = useDigitalTwinStore(state => state.selectedId);
  const selectedId = onClose ? assetId : sceneAssetId;
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const asset = assets.find(item => item.id === selectedId);
  const data = useAssetTelemetry(asset);
  const copy = getAssetDisplayCopy(asset);
  const status = data?.status ?? '정상';
  const tone = status === '정상' ? '#69cfb8' : status === '주의' ? '#edc879' : '#ff92a4';
  const issues = data?.issues.filter(issue => issue.state !== '정상') ?? [];

  const isGpu = data?.operatingData.category === 'gpu';
  const canOpenTerminal = rackHasTerminal(asset);
  const detailOpen = isGpu && request?.assetId === asset.id && request.pageKey === pageKey;
  if (request && !detailOpen) setRequest(null);

  return (
    <>
      <section
        id={id}
        ref={ref}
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
            id={onClose ? undefined : 'selected-asset-close'}
            type="button"
            className={`${panelTab} selected-asset-close`}
            onClick={onClose}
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
        {asset?.ipAddress && <p className="selected-asset-ip">IP {asset.ipAddress}</p>}
        {issues.map(({ scenario, incident, reason, primary, state }) => {
          const training = builtInScenarios.find(item => item.id === scenario.training);
          const title = primary ? (training?.popupTitle ?? scenario.title) : reason;
          const started = incident.started == null ? null : new Date(incident.started);
          const hasTime = started && Number.isFinite(started.getTime());
          return (
            <div className="selected-asset-incident" key={incident.id} data-state={state}>
              <div className="selected-asset-incident-note">
                <strong>{title}</strong>
                {admin && training && <small>시나리오 진행 중</small>}
                {hasTime && (
                  <time dateTime={started.toISOString()}>{incidentClock.format(started)} 발생</time>
                )}
              </div>
              {admin && training && (
                <Link
                  className={`${panelTab} selected-asset-scenario`}
                  to={`${adminPaths.scenario}/${training.id}`}
                  aria-label={`시나리오 자세히 보기 · ${training.name}`}
                >
                  시나리오 자세히 보기
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              )}
            </div>
          );
        })}
        {data && (
          <dl className="selected-asset-metrics" aria-label="장비 요약 지표">
            {getAssetSummaryMetrics(data).map(({ label, value, unit, percent, level }) => (
              <div key={label} data-level={level}>
                <dt>{label}</dt>
                <dd>
                  <strong>{value}</strong>
                  {unit && <span>{unit}</span>}
                </dd>
                {percent !== undefined && (
                  <i aria-hidden="true">
                    <b style={{ width: `${percent}%` }} />
                  </i>
                )}
              </div>
            ))}
          </dl>
        )}
        {/* Every rack with a KVM console opens its terminal, fault or not. */}
        {(isGpu || canOpenTerminal) && (
          <div className="selected-asset-actions" data-gpu={isGpu}>
            {isGpu && (
              <button
                type="button"
                className={`${panelTab} selected-asset-scenario`}
                aria-haspopup="dialog"
                aria-expanded={detailOpen}
                onClick={() => setRequest({ assetId: asset.id, pageKey })}
              >
                상세보기
              </button>
            )}
            {canOpenTerminal && (
              <button
                type="button"
                className={`${panelTab} selected-asset-scenario`}
                onClick={() => openRackTerminalById(asset.id)}
                aria-label={`${trainingAssetLabel(asset.id)} 터미널 열기`}
              >
                터미널 열기
              </button>
            )}
            {rackHasFirewall(asset.id) && (
              <button
                type="button"
                className={`${panelTab} selected-asset-scenario`}
                onClick={() => openRackTerminalById(asset.id, { purpose: 'firewall' })}
                aria-label={`${trainingAssetLabel(asset.id)} 방화벽 설정`}
              >
                방화벽 설정
              </button>
            )}
          </div>
        )}
      </section>
      {detailOpen && (
        <Suspense fallback={null}>
          <GpuDetailDialog asset={asset} data={data} tone={tone} onClose={() => setRequest(null)} />
        </Suspense>
      )}
    </>
  );
}
