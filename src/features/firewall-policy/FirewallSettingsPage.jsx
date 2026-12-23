import { CircleAlert, CircleCheck, Shield, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';
import { panelSurface } from '../digital-twin/components/uiStyles.js';
import {
  FIREWALL_PRACTICE_RACK_ID,
  FIREWALL_PRACTICE_RULES,
  FIREWALL_RULES_BY_RACK,
  isFirewallPracticeRecovered,
  isIPv4Cidr,
  normalizeFirewallSource,
} from './firewallRules.js';
import {
  findFirewallPractice,
  saveFirewallPracticeSources,
  useFirewallSettingsStore,
} from './firewallStore.js';
import './firewallPractice.css';

function FirewallRules({ rules, savedSources, onSave, practiceMode }) {
  const sources = savedSources ?? rules.map(rule => rule.source);
  const [draft, setDraft] = useState(null);
  const [invalidIndex, setInvalidIndex] = useState(-1);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (!notice || notice.tone === 'error') return;
    const timeout = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timeout);
  }, [notice]);

  function editRules() {
    setNotice(null);
    setInvalidIndex(-1);
    setDraft([...sources]);
  }

  function saveRules(event) {
    event.preventDefault();
    if (!draft) return;
    const next = draft.map(normalizeFirewallSource);
    const invalid = next.findIndex(source => !isIPv4Cidr(source));
    setInvalidIndex(invalid);
    if (invalid !== -1) {
      setNotice({
        tone: 'error',
        message: '출발지를 IPv4 주소 또는 CIDR 형식으로 입력해 주세요.',
      });
      return;
    }
    if (!onSave(next)) return;
    setDraft(null);
    const recovered = !practiceMode || isFirewallPracticeRecovered(next);
    const result = recovered
      ? '복구 완료 조건을 충족했습니다.'
      : '복구 완료 조건을 충족하지 않았습니다.';
    setNotice({
      tone: recovered ? 'success' : 'warning',
      message: practiceMode ? `규칙을 저장했습니다. ${result}` : '규칙을 저장했습니다.',
    });
  }

  const form = (
    <form
      className={`${panelSurface} firewall-rules-panel`}
      aria-labelledby="firewall-rules-title"
      data-editing={Boolean(draft)}
      onSubmit={saveRules}
    >
      <header className="firewall-rules-toolbar">
        <div>
          <h2 id="firewall-rules-title">
            허용 규칙 <span>({rules.length})</span>
          </h2>
        </div>
        <div className="firewall-rule-actions">
          {draft ? (
            <>
              <button
                type="button"
                className="firewall-button firewall-button-secondary"
                onClick={() => {
                  setDraft(null);
                  setInvalidIndex(-1);
                  setNotice(null);
                }}
              >
                취소
              </button>
              <button type="submit" className="firewall-button">
                규칙 저장
              </button>
            </>
          ) : (
            <button type="button" className="firewall-button" onClick={editRules}>
              규칙 편집
            </button>
          )}
        </div>
      </header>

      <div className="firewall-rules-table">
        <table aria-label="방화벽 허용 규칙">
          <thead>
            <tr>
              <th scope="col">포트</th>
              <th scope="col">출발지</th>
              <th scope="col">설명</th>
            </tr>
          </thead>
          <tbody>
            {rules.map(({ port, description }, index) => (
              <tr key={port}>
                <td>
                  <span className="firewall-port">{port}</span>
                </td>
                <td>
                  {draft ? (
                    <input
                      type="text"
                      aria-label={`${port} 포트 출발지`}
                      placeholder="0.0.0.0/0"
                      aria-invalid={invalidIndex === index || undefined}
                      aria-describedby={
                        invalidIndex === index && notice?.tone === 'error'
                          ? 'firewall-rules-message'
                          : undefined
                      }
                      value={draft[index]}
                      spellCheck={false}
                      autoComplete="off"
                      onChange={event => {
                        const source = event.target.value;
                        setDraft(current =>
                          current.map((value, i) => (i === index ? source : value))
                        );
                        if (invalidIndex === index) {
                          setInvalidIndex(-1);
                          setNotice(null);
                        }
                      }}
                    />
                  ) : (
                    <span className="firewall-source">{sources[index]}</span>
                  )}
                </td>
                <td>{description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </form>
  );

  return (
    <div className="firewall-rules-section">
      {form}
      {notice && (
        <div className="firewall-toast" data-tone={notice.tone}>
          <p id="firewall-rules-message" role={notice.tone === 'error' ? 'alert' : 'status'}>
            {notice.tone === 'success' ? (
              <CircleCheck size={17} aria-hidden="true" />
            ) : (
              <CircleAlert size={17} aria-hidden="true" />
            )}
            {notice.message}
          </p>
          <button type="button" onClick={() => setNotice(null)} aria-label="알림 닫기">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function FirewallSettingsPage({ rackId }) {
  const practice = useDigitalTwinStore(state =>
    rackId === FIREWALL_PRACTICE_RACK_ID ? findFirewallPractice(state.incidents) : undefined
  );
  const normalSources = useFirewallSettingsStore(state => state.sourcesByRack[rackId]);
  const saveSources = useFirewallSettingsStore(state => state.saveSources);
  const title = `${rackId} 방화벽 설정`;

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <main className="firewall-practice-page" aria-labelledby="firewall-practice-title">
      <div className="firewall-practice-content">
        <header className={`${panelSurface} firewall-settings-header`}>
          <div className="firewall-settings-identity">
            <span className="firewall-settings-icon">
              <Shield size={23} aria-hidden="true" />
            </span>
            <div>
              <h1 id="firewall-practice-title">{title}</h1>
              <p>이 서버로 들어오는 접속의 허용 범위를 관리합니다.</p>
            </div>
          </div>
        </header>
        <FirewallRules
          key={practice ? +practice.started : rackId}
          rules={practice ? FIREWALL_PRACTICE_RULES : FIREWALL_RULES_BY_RACK[rackId]}
          practiceMode={Boolean(practice)}
          savedSources={practice ? practice.firewallSources : normalSources}
          onSave={sources =>
            practice
              ? saveFirewallPracticeSources(practice.started, sources)
              : saveSources(rackId, sources)
          }
        />
      </div>
    </main>
  );
}
