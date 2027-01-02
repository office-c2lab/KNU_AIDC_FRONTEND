import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

export default function ScenarioChangeConfirmation({ action, name, onClose, onConfirm }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const deleting = action === 'delete';

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    cancelRef.current.focus();
    return () => dialog.close();
  }, []);

  const close = () => {
    if (saving) return;
    dialogRef.current.close();
    onClose();
  };

  const confirm = async event => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await onConfirm();
    } catch (failure) {
      setError(failure.message || '변경사항을 저장할 수 없습니다.');
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="admin-scenario-stop-dialog admin-scenario-change-dialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={event => {
        event.preventDefault();
        close();
      }}
    >
      <header className="admin-scenario-stop-header">
        <h2 id={titleId}>
          {deleting ? '시나리오를 삭제하시겠습니까?' : '수정 내용을 저장하시겠습니까?'}
        </h2>
        <button
          type="button"
          className="admin-scenario-stop-close"
          aria-label="확인 창 닫기"
          onClick={close}
          disabled={saving}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="admin-scenario-stop-content">
        <p id={descriptionId}>
          {deleting
            ? `‘${name}’ 시나리오가 목록에서 삭제됩니다.`
            : `‘${name}’ 시나리오의 수정 내용을 저장합니다.`}
        </p>
        {error && (
          <p className="admin-scenario-register-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <footer className="admin-scenario-stop-footer">
        <form onSubmit={confirm}>
          <button type="button" ref={cancelRef} onClick={close} disabled={saving}>
            취소
          </button>
          <button
            type="submit"
            className={deleting ? 'admin-scenario-stop-confirm' : 'admin-scenario-register-button'}
            disabled={saving}
          >
            {saving ? '처리 중…' : deleting ? '삭제' : '저장'}
          </button>
        </form>
      </footer>
    </dialog>
  );
}
