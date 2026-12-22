import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BatteryCharging, Check, X } from 'lucide-react';
import { useScenarioRunStore } from '../../../stores/scenarioRunStore.js';
import { useUpsRecoveryStore } from '../../../stores/upsRecoveryStore.js';
import { RECOVERY_STEPS, UPS_SCENARIO_ID, upsReadings } from '../../scenario/upsRecovery.js';
import './UpsRecoveryModal.css';

const clock = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function FeedLine({ name, ups, pdu, state }) {
  const nodes = ['수전', ups, pdu, '서버 랙'];
  return (
    <div className="ups-feed" data-state={state}>
      <b>{name}</b>
      <ol>
        {nodes.map(node => (
          <li key={node}>{node}</li>
        ))}
      </ol>
      <span>{state === 'ok' ? '공급 중' : '공급 중단'}</span>
    </div>
  );
}

function RecoveryWindow({ close }) {
  const active = useScenarioRunStore(state => state.runs[UPS_SCENARIO_ID]?.active);
  const completeRun = useScenarioRunStore(state => state.completeRun);
  const [done, setDone] = useState(0);
  const [warning, setWarning] = useState('');
  const [log, setLog] = useState([]);
  const [finished, setFinished] = useState(false);
  const closeRef = useRef(null);
  const { restored, rows } = upsReadings(done);

  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    return () => previous?.isConnected && previous.focus({ preventScroll: true });
  }, []);
  // The admin ended the scenario while the panel was open.
  useEffect(() => {
    if (!active && !finished) close();
  }, [active, finished, close]);

  const write = message => setLog(items => [{ time: clock.format(new Date()), message }, ...items]);
  const runStep = index => {
    if (index !== done) {
      setWarning(`순서가 맞지 않습니다. 먼저 ${RECOVERY_STEPS[done].object} 수행하세요.`);
      return;
    }
    setWarning('');
    setDone(done + 1);
    write(RECOVERY_STEPS[index].log);
  };
  const finish = () => {
    write('A·B 계통이 모두 공급 중입니다. 전력 이중화가 복구되었습니다.');
    setFinished(true);
    completeRun(UPS_SCENARIO_ID);
  };

  return createPortal(
    <div
      className="ups-recovery-overlay"
      onKeyDown={event => {
        event.stopPropagation();
        if (event.key === 'Escape') close();
      }}
    >
      <div className="ups-recovery-backdrop" onClick={close} />
      <section
        className="ups-recovery-window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ups-recovery-title"
      >
        <header>
          <BatteryCharging size={22} aria-hidden="true" />
          <div>
            <small>SC-03 · 가상 복구</small>
            <h2 id="ups-recovery-title">UPS-A01 점검</h2>
          </div>
          <button ref={closeRef} type="button" onClick={close} aria-label="UPS 점검 닫기">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="ups-recovery-body">
          <section aria-labelledby="ups-status-title">
            <h3 id="ups-status-title">UPS-A01 상태</h3>
            <dl className="ups-readings">
              {rows.map(row => (
                <div key={row.label} data-state={row.state}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="ups-feed-title">
            <h3 id="ups-feed-title">
              A/B 전력 계통
              <span className="ups-redundancy" data-state={restored ? 'ok' : 'fault'}>
                {restored ? '이중화 정상' : '이중화 상실'}
              </span>
            </h3>
            <FeedLine name="A계통" ups="UPS-A01" pdu="PDU-A" state={restored ? 'ok' : 'fault'} />
            <FeedLine name="B계통" ups="UPS-B01" pdu="PDU-B" state="ok" />
          </section>

          <section aria-labelledby="ups-steps-title">
            <h3 id="ups-steps-title">복구 절차</h3>
            <ol className="ups-steps">
              {RECOVERY_STEPS.map((step, index) => (
                <li key={step.id}>
                  <button
                    type="button"
                    data-done={index < done || undefined}
                    disabled={index < done || finished}
                    onClick={() => runStep(index)}
                  >
                    <span aria-hidden="true">{index < done ? <Check size={14} /> : index + 1}</span>
                    {step.label}
                  </button>
                </li>
              ))}
            </ol>
            <p className="ups-warning" role="alert">
              {warning}
            </p>
            {finished ? (
              <p className="ups-finished" role="status">
                복구 완료 · 시나리오가 종료되었습니다.
              </p>
            ) : (
              <button type="button" className="ups-finish" disabled={!restored} onClick={finish}>
                이중화 확인 및 복구 완료
              </button>
            )}
          </section>

          <section aria-labelledby="ups-log-title">
            <h3 id="ups-log-title">작업 기록</h3>
            {log.length ? (
              <ul className="ups-log">
                {log.map((item, index) => (
                  <li key={log.length - index}>
                    <time>{item.time}</time>
                    {item.message}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ups-log-empty">아직 수행한 작업이 없습니다.</p>
            )}
          </section>
        </div>
      </section>
    </div>,
    document.querySelector('.digital-twin-root') ?? document.body
  );
}

// The trainee's virtual recovery for SC-03, opened from the UPS-A01 popup or card.
export default function UpsRecoveryModal() {
  const upsId = useUpsRecoveryStore(state => state.upsId);
  const close = useUpsRecoveryStore(state => state.close);
  useEffect(() => () => close(), [close]);
  return upsId ? <RecoveryWindow key={upsId} close={close} /> : null;
}
