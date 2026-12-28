import { CircleAlert, CircleCheck, EllipsisVertical, Shield, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useMenuButton } from '../../hooks/useMenuButton.js';
import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';
import { panelSurface } from '../digital-twin/components/uiStyles.js';
import {
  FIREWALL_PRACTICE_RACK_ID,
  FIREWALL_PRACTICE_RULES,
  FIREWALL_RULES_BY_RACK,
  isFirewallPort,
  isFirewallPracticeRecovered,
  isIPv4Cidr,
  normalizeFirewallSource,
} from './firewallRules.js';
import {
  findFirewallPractice,
  saveFirewallPracticeRules,
  useFirewallSettingsStore,
} from './firewallStore.js';
import './firewallPractice.css';

// First problem in the edited rule, as the field to fix.
function findRuleError(port, rule, otherRules) {
  if (!/^\d+$/.test(port.trim()) || !isFirewallPort(rule.port)) {
    return { field: 'port', message: '포트를 1~65535 사이의 숫자로 입력해 주세요.' };
  }
  if (!isIPv4Cidr(rule.source)) {
    return { field: 'source', message: '출발지를 IPv4 주소 또는 CIDR 형식으로 입력해 주세요.' };
  }
  if (otherRules.some(item => item.port === rule.port && item.source === rule.source)) {
    return { field: 'source', message: '포트와 출발지가 같은 규칙이 이미 있습니다.' };
  }
  return null;
}

function RuleMenu({ label, disabled, onEdit, onDelete }) {
  const { open, close, rootRef, triggerProps, menuProps } = useMenuButton();
  const select = action => {
    close(true);
    action();
  };
  return (
    <div className="firewall-rule-menu" ref={rootRef}>
      <button
        type="button"
        className="firewall-rule-menu-trigger"
        aria-label={`${label} 메뉴`}
        disabled={disabled}
        {...triggerProps}
      >
        <EllipsisVertical size={18} aria-hidden="true" />
      </button>
      {open && (
        <div className="firewall-rule-menu-list" {...menuProps} aria-label={`${label} 메뉴`}>
          <button type="button" role="menuitem" tabIndex={-1} onClick={() => select(onEdit)}>
            수정
          </button>
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            data-tone="danger"
            onClick={() => select(onDelete)}
          >
            삭제
          </button>
        </div>
      )}
    </div>
  );
}

function DeleteRuleDialog({ rule, onClose, onDelete }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="firewall-delete-dialog"
      aria-labelledby="firewall-delete-title"
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id="firewall-delete-title">이 규칙을 삭제하시겠습니까?</h2>
      <p>
        <span className="firewall-port">{rule.port}</span>
        <span className="firewall-source">{rule.source}</span>
        {rule.description}
      </p>
      <div className="firewall-rule-actions">
        <button
          type="button"
          className="firewall-button firewall-button-secondary"
          onClick={onClose}
        >
          취소
        </button>
        <button type="button" className="firewall-button firewall-button-danger" onClick={onDelete}>
          삭제
        </button>
      </div>
    </dialog>
  );
}

function FirewallRules({ rules, onSave, practiceMode }) {
  // The rule being edited; its index equals rules.length while adding one.
  const [draft, setDraft] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const adding = draft?.index === rules.length;

  useEffect(() => {
    if (!notice || notice.tone === 'error') return;
    const timeout = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timeout);
  }, [notice]);

  function openDraft(index) {
    const { port, source, description } = rules[index] ?? { port: '', source: '', description: '' };
    setError(null);
    setNotice(null);
    setDraft({ index, port: String(port), source, description });
  }

  function closeDraft() {
    setDraft(null);
    if (error) setNotice(null);
    setError(null);
  }

  function save(next, message) {
    if (!onSave(next)) return false;
    const recovered = !practiceMode || isFirewallPracticeRecovered(next);
    const result = recovered
      ? '복구 완료 조건을 충족했습니다.'
      : '복구 완료 조건을 충족하지 않았습니다.';
    setNotice({
      tone: recovered ? 'success' : 'warning',
      message: practiceMode ? `${message} ${result}` : message,
    });
    return true;
  }

  function saveDraft(event) {
    event.preventDefault();
    if (!draft) return;
    const rule = {
      port: Number(draft.port),
      source: normalizeFirewallSource(draft.source),
      description: draft.description.trim(),
    };
    const problem = findRuleError(
      draft.port,
      rule,
      rules.filter((_, index) => index !== draft.index)
    );
    setError(problem);
    if (problem) {
      setNotice({ tone: 'error', message: problem.message });
      return;
    }
    const next = [...rules];
    next[draft.index] = rule;
    if (save(next, adding ? '규칙을 추가했습니다.' : '규칙을 수정했습니다.')) setDraft(null);
  }

  function renderInput(field, label, props) {
    const invalid = error?.field === field;
    return (
      <input
        type="text"
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? 'firewall-rules-message' : undefined}
        value={draft[field]}
        spellCheck={false}
        autoComplete="off"
        onChange={event => {
          const { value } = event.target;
          setDraft(current => ({ ...current, [field]: value }));
          if (error) {
            setError(null);
            setNotice(null);
          }
        }}
        onKeyDown={event => {
          if (event.key === 'Escape') closeDraft();
        }}
        {...props}
      />
    );
  }

  const editRow = draft && (
    <tr key="draft" className="firewall-rule-edit">
      <td>
        {renderInput('port', '포트', {
          placeholder: '포트',
          inputMode: 'numeric',
          maxLength: 5,
          autoFocus: adding,
        })}
      </td>
      <td>{renderInput('source', '출발지', { placeholder: '0.0.0.0/0', autoFocus: !adding })}</td>
      <td>
        {renderInput('description', '설명', {
          className: 'firewall-description-input',
          placeholder: '설명 (선택)',
          maxLength: 40,
        })}
      </td>
      <td className="firewall-rule-control">
        <div className="firewall-rule-actions">
          <button
            type="button"
            className="firewall-button firewall-button-secondary"
            onClick={closeDraft}
          >
            취소
          </button>
          <button type="submit" className="firewall-button">
            저장
          </button>
        </div>
      </td>
    </tr>
  );

  return (
    <div className="firewall-rules-section">
      <form
        className={`${panelSurface} firewall-rules-panel`}
        aria-labelledby="firewall-rules-title"
        data-editing={Boolean(draft)}
        onSubmit={saveDraft}
      >
        <header className="firewall-rules-toolbar">
          <h2 id="firewall-rules-title">
            허용 규칙 <span>({rules.length})</span>
          </h2>
          <button
            type="button"
            className="firewall-button"
            disabled={Boolean(draft)}
            onClick={() => openDraft(rules.length)}
          >
            규칙 추가
          </button>
        </header>

        <table aria-label="방화벽 허용 규칙">
          <thead>
            <tr>
              <th scope="col">포트</th>
              <th scope="col">출발지</th>
              <th scope="col">설명</th>
              <th scope="col" className="firewall-rule-control" aria-label="관리" />
            </tr>
          </thead>
          <tbody>
            {rules.map((rule, index) =>
              draft?.index === index ? (
                editRow
              ) : (
                <tr key={`${rule.port} ${rule.source}`}>
                  <td>
                    <span className="firewall-port">{rule.port}</span>
                  </td>
                  <td>
                    <span className="firewall-source">{rule.source}</span>
                  </td>
                  <td>{rule.description || '-'}</td>
                  <td className="firewall-rule-control">
                    <RuleMenu
                      label={`${rule.port} 포트 규칙`}
                      disabled={Boolean(draft)}
                      onEdit={() => openDraft(index)}
                      onDelete={() => setDeleting(index)}
                    />
                  </td>
                </tr>
              )
            )}
            {adding && editRow}
            {!rules.length && !draft && (
              <tr>
                <td className="firewall-rules-empty" colSpan={4}>
                  허용 규칙이 없습니다. 이 서버로 들어오는 모든 접속이 차단됩니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </form>
      {rules[deleting] && (
        <DeleteRuleDialog
          rule={rules[deleting]}
          onClose={() => setDeleting(null)}
          onDelete={() => {
            save(
              rules.filter((_, index) => index !== deleting),
              '규칙을 삭제했습니다.'
            );
            setDeleting(null);
          }}
        />
      )}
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
  const savedRules = useFirewallSettingsStore(state => state.rulesByRack[rackId]);
  const saveRules = useFirewallSettingsStore(state => state.saveRules);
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
          rules={
            practice
              ? (practice.firewallRules ?? FIREWALL_PRACTICE_RULES)
              : (savedRules ?? FIREWALL_RULES_BY_RACK[rackId])
          }
          practiceMode={Boolean(practice)}
          onSave={rules =>
            practice ? saveFirewallPracticeRules(practice.started, rules) : saveRules(rackId, rules)
          }
        />
      </div>
    </main>
  );
}
