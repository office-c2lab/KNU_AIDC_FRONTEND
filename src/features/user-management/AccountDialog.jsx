import { Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { demoRoles } from '../../stores/demoAccountStore.js';
import AdminListDropdown from '../../components/admin-list/AdminListDropdown.jsx';

const roleOptions = Object.entries(demoRoles);

const titles = {
  register: '사용자 등록',
  edit: '사용자 수정',
  reset: '비밀번호 초기화',
  remove: '사용자 삭제',
};

export function AccountSwitch({ active, disabled, label, onChange }) {
  return (
    <button
      type="button"
      className="user-management-switch"
      role="switch"
      aria-label={label}
      aria-checked={active}
      disabled={disabled}
      onClick={() => onChange(!active)}
    >
      <span aria-hidden="true" />
    </button>
  );
}

function PasswordField({ name, label }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="user-management-field">
      <label htmlFor={name}>
        {label} <span aria-hidden="true">*</span>
      </label>
      <div className="user-management-password">
        <input
          id={name}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          minLength={8}
          required
        />
        <button
          type="button"
          aria-label={`${label} ${visible ? '숨기기' : '보기'}`}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

export default function AccountDialog({ account, onClose, onSave }) {
  const initialMode = account ? 'edit' : 'register';
  const [mode, setMode] = useState(initialMode);
  const [draft, setDraft] = useState(() => ({
    name: account?.name ?? '',
    username: account?.username ?? '',
    email: account?.email ?? '',
    role: account?.role ?? 'student',
    active: account?.active ?? true,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useRef(null);
  const headingRef = useRef(null);
  const fieldsVisible = mode === 'register' || mode === 'edit';
  const passwordVisible = mode === 'register' || mode === 'reset';
  const deleting = mode === 'remove';
  const updateField = event => {
    const { name, value } = event.target;
    setDraft(previous => ({ ...previous, [name]: value }));
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const changeMode = next => {
    setError('');
    setMode(next);
    headingRef.current.focus();
  };

  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const newPassword = passwordVisible ? data.get('account-password') : undefined;
    if (passwordVisible && (!newPassword.trim() || newPassword !== data.get('account-confirm'))) {
      setError(
        newPassword.trim()
          ? '비밀번호와 확인 값이 일치하지 않습니다.'
          : '공백만으로 비밀번호를 설정할 수 없습니다.'
      );
      return;
    }
    const fields = fieldsVisible ? draft : undefined;

    setError('');
    setBusy(true);
    try {
      await onSave({ id: account?.id, fields, newPassword, remove: deleting }, mode);
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="user-management-dialog-title"
      className="user-management-dialog"
      onCancel={event => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <header>
        <h2 id="user-management-dialog-title" ref={headingRef} tabIndex={-1}>
          {titles[mode]}
        </h2>
        <button
          type="button"
          className="admin-list-button admin-list-icon"
          aria-label="닫기"
          disabled={busy}
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <form onSubmit={submit}>
        <fieldset className="user-management-dialog-fields" disabled={busy} key={mode}>
          {fieldsVisible && (
            <>
              <div className="user-management-field">
                <label htmlFor="account-name">
                  이름 <span aria-hidden="true">*</span>
                </label>
                <input
                  id="account-name"
                  name="name"
                  value={draft.name}
                  onChange={updateField}
                  maxLength={80}
                  required
                />
              </div>
              <div className="user-management-field">
                <label htmlFor="account-username">
                  아이디 / 학번 <span aria-hidden="true">*</span>
                </label>
                <input
                  id="account-username"
                  name="username"
                  value={draft.username}
                  onChange={updateField}
                  autoCapitalize="none"
                  spellCheck="false"
                  maxLength={80}
                  required
                />
              </div>
              <label className="user-management-field">
                이메일
                <input
                  type="email"
                  name="email"
                  value={draft.email}
                  onChange={updateField}
                  maxLength={254}
                />
              </label>
              <div className="user-management-field">
                <span>역할</span>
                <AdminListDropdown
                  label="역할"
                  value={draft.role}
                  options={roleOptions}
                  onChange={role => setDraft(previous => ({ ...previous, role }))}
                />
              </div>
            </>
          )}
          {mode === 'reset' && (
            <p>
              <strong>{account.name}</strong> ({account.username}) 계정의 새 비밀번호를 설정합니다.
            </p>
          )}
          {passwordVisible && (
            <>
              <PasswordField
                name="account-password"
                label={mode === 'register' ? '초기 비밀번호' : '새 비밀번호'}
              />
              <PasswordField name="account-confirm" label="비밀번호 확인" />
              <p className="admin-list-muted">비밀번호를 8자 이상 입력해주세요.</p>
            </>
          )}
          {fieldsVisible && (
            <div className="user-management-field-row">
              <span>계정 상태</span>
              <AccountSwitch
                label="계정 활성화"
                active={draft.active}
                onChange={active => setDraft(previous => ({ ...previous, active }))}
              />

              {mode === 'edit' && (
                <button
                  type="button"
                  className="admin-list-button ml-auto"
                  onClick={() => changeMode('reset')}
                >
                  <KeyRound size={15} aria-hidden="true" /> 비밀번호 초기화
                </button>
              )}
            </div>
          )}
          {deleting && (
            <p>
              <strong>{account.name}</strong> ({account.username}) 계정을 삭제하시겠습니까?
            </p>
          )}
          {error && (
            <p role="alert" className="user-management-error">
              {error}
            </p>
          )}
        </fieldset>
        <footer>
          {mode === 'edit' ? (
            <button
              type="button"
              className="admin-list-button user-management-danger"
              onClick={() => changeMode('remove')}
              disabled={busy}
            >
              삭제
            </button>
          ) : (
            <button
              type="button"
              className="admin-list-button"
              onClick={mode === 'register' ? onClose : () => changeMode('edit')}
              disabled={busy}
            >
              취소
            </button>
          )}
          <button
            type="submit"
            className={`admin-list-button ${deleting ? 'user-management-danger' : 'user-management-primary'}`}
            disabled={busy}
          >
            {busy
              ? '처리 중…'
              : { register: '등록', edit: '저장', reset: '초기화', remove: '삭제' }[mode]}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
