import { useMemo, useRef } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import EquipmentCatalog from '../dashboard/EquipmentCatalog.jsx';
import { facilityGroups } from '../dashboard/facilityEquipment.js';
import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';
import ScenarioResponse from './ScenarioResponse.jsx';
import './scenario.css';

export function ScenarioBackLink({ to, label = '시나리오 목록으로 돌아가기' }) {
  return (
    <Link className="admin-scenario-back" to={to} aria-label={label}>
      <ArrowLeft size={18} aria-hidden="true" />
    </Link>
  );
}

function ConfirmDialog({
  dialogRef,
  cancelRef,
  id,
  title,
  scenario,
  confirmLabel,
  tone = 'danger',
  onConfirm,
}) {
  return (
    <dialog
      ref={dialogRef}
      className="admin-scenario-stop-dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
    >
      <header className="admin-scenario-stop-header">
        <h2 id={`${id}-title`}>{title}</h2>
        <button
          type="button"
          className="admin-scenario-stop-close"
          aria-label="확인 창 닫기"
          onClick={() => dialogRef.current.close()}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="admin-scenario-stop-content">
        <p id={`${id}-description`} className="admin-scenario-stop-name">
          {scenario.name} <span>{scenario.code}</span>
        </p>
      </div>
      <footer className="admin-scenario-stop-footer">
        <form method="dialog">
          <button ref={cancelRef} type="submit">
            취소
          </button>
          <button
            type="button"
            className="admin-scenario-stop-confirm"
            data-tone={tone}
            onClick={() => {
              dialogRef.current.close();
              onConfirm();
            }}
          >
            {confirmLabel}
          </button>
        </form>
      </footer>
    </dialog>
  );
}

export default function ScenarioDetail({
  selected,
  run,
  onStartRun,
  onStopRun,
  onResetEnvironment,
  runBlockedMessage = '',
  incidents,
  listTo,
}) {
  const stopDialogRef = useRef(null);
  const cancelStopButtonRef = useRef(null);
  const runDialogRef = useRef(null);
  const cancelRunButtonRef = useRef(null);
  const resetDialogRef = useRef(null);
  const cancelResetButtonRef = useRef(null);
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const eligibleAssets = useMemo(
    () =>
      Object.entries(selected.equipmentLabels).flatMap(([id, displayId]) => {
        const asset = assets.find(item => item.id === id);
        return asset ? [{ ...asset, displayId, ...selected.equipmentDetails?.[id] }] : [];
      }),
    [assets, selected]
  );
  const active = Boolean(run?.active);
  const activeTargetIds = active
    ? [
        ...run.targetIds,
        ...(selected.relatedEquipment ?? [])
          .filter(item => eligibleAssets.some(asset => asset.id === item.id))
          .map(item => item.id),
      ]
    : undefined;

  return (
    <section aria-labelledby="scenario-detail-title">
      <div className="admin-scenario-detail-body">
        <div className="admin-scenario-intro">
          <header className="admin-scenario-detail-heading">
            <ScenarioBackLink to={listTo} />
            <h1 id="scenario-detail-title" className="admin-scenario-title">
              {selected.name}
              <span className="admin-scenario-code">{selected.code}</span>
            </h1>
          </header>

          <section
            className="admin-scenario-detail-section"
            aria-labelledby="scenario-description-title"
          >
            <h2 id="scenario-description-title">시나리오 설명</h2>
            <div className="admin-scenario-description">
              {selected.description.map(paragraph => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
          <section className="admin-scenario-detail-section" aria-labelledby="scenario-goals-title">
            <h2 id="scenario-goals-title">교육 목표</h2>
            <p className="admin-scenario-detail-goals">{selected.goal}</p>
          </section>
        </div>
        <section className="admin-scenario-equipment" aria-labelledby="scenario-equipment-title">
          <h2 id="scenario-equipment-title">실습 대상 장비</h2>
          {active && (
            <p className="admin-scenario-target-status" role="status">
              장비 {activeTargetIds.length}대에서 시나리오 진행 중
            </p>
          )}
          {eligibleAssets.length > 0 ? (
            <EquipmentCatalog
              facilityGroups={facilityGroups}
              assets={eligibleAssets}
              incidents={incidents}
              activeTargetIds={activeTargetIds}
              showScenarioProgress
            />
          ) : (
            <p className="admin-scenario-empty admin-scenario-empty-box">
              등록된 실습 대상 장비가 없습니다.
            </p>
          )}
        </section>

        <ScenarioResponse scenario={selected} />

        {onStartRun && (
          <div className="admin-scenario-run">
            {runBlockedMessage && (
              <p className="admin-scenario-run-notice" id="scenario-run-blocked" role="status">
                {runBlockedMessage}
              </p>
            )}
            <div className="admin-scenario-run-actions">
              {onResetEnvironment && (
                <button
                  type="button"
                  className="admin-scenario-reset-button"
                  onClick={() => {
                    resetDialogRef.current?.showModal();
                    cancelResetButtonRef.current?.focus();
                  }}
                >
                  실습 환경 초기화
                </button>
              )}
              <button
                type="button"
                className="admin-scenario-run-button"
                data-active={active}
                disabled={!active && (Boolean(runBlockedMessage) || eligibleAssets.length === 0)}
                aria-describedby={runBlockedMessage ? 'scenario-run-blocked' : undefined}
                onClick={() => {
                  if (active) {
                    stopDialogRef.current?.showModal();
                    cancelStopButtonRef.current?.focus();
                  } else {
                    runDialogRef.current?.showModal();
                    cancelRunButtonRef.current?.focus();
                  }
                }}
              >
                {active ? '시나리오 종료' : '시나리오 실행'}
              </button>
            </div>
          </div>
        )}
      </div>
      {active && onStopRun && (
        <ConfirmDialog
          key={run.startedAt}
          dialogRef={stopDialogRef}
          cancelRef={cancelStopButtonRef}
          id="scenario-stop"
          title="시나리오를 종료하시겠습니까?"
          scenario={selected}
          confirmLabel="종료"
          onConfirm={() => onStopRun(run.startedAt)}
        />
      )}
      {!active && onStartRun && (
        <ConfirmDialog
          dialogRef={runDialogRef}
          cancelRef={cancelRunButtonRef}
          id="scenario-run"
          title="시나리오를 실행하시겠습니까?"
          scenario={selected}
          confirmLabel="실행"
          tone="run"
          onConfirm={() => onStartRun(eligibleAssets.map(asset => asset.id))}
        />
      )}
      {onResetEnvironment && (
        <ConfirmDialog
          dialogRef={resetDialogRef}
          cancelRef={cancelResetButtonRef}
          id="scenario-reset"
          title="실습 환경을 초기화하시겠습니까?"
          scenario={selected}
          confirmLabel="초기화"
          onConfirm={onResetEnvironment}
        />
      )}
    </section>
  );
}
