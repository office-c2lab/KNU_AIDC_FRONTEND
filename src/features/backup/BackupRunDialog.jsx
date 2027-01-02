import { Archive, Check, Database, Settings2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { backupTargets } from './backupSnapshot.js';

const targetIcons = { settings: Settings2, operations: Database };
const targetNames = Object.keys(backupTargets);

export default function BackupRunDialog({ onClose, onRun }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [targets, setTargets] = useState(targetNames);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function close() {
    dialogRef.current.close();
    onClose();
  }

  function submit(event) {
    event.preventDefault();
    if (!targets.length) return;
    close();
    onRun(targetNames.filter(target => targets.includes(target)));
  }

  return (
    <dialog
      ref={dialogRef}
      className="system-backup-dialog"
      aria-labelledby={titleId}
      onCancel={event => {
        event.preventDefault();
        close();
      }}
    >
      <header>
        <h2 id={titleId}>백업 실행</h2>
        <button
          type="button"
          className="admin-list-button admin-list-icon"
          aria-label="닫기"
          onClick={close}
        >
          <X size={17} aria-hidden="true" />
        </button>
      </header>
      <form className="system-backup-form" onSubmit={submit}>
        <fieldset>
          <legend>백업 대상 선택</legend>
          <div className="system-backup-targets">
            {targetNames.map(target => {
              const { label, description } = backupTargets[target];
              const Icon = targetIcons[target];
              return (
                <label key={target} className="system-backup-target">
                  <input
                    type="checkbox"
                    checked={targets.includes(target)}
                    onChange={event => {
                      const { checked } = event.target;
                      setTargets(current =>
                        checked ? [...current, target] : current.filter(item => item !== target)
                      );
                    }}
                    aria-label={label}
                  />
                  
                  <span>
                    <strong>{label}</strong>
                    <small>{description}</small>
                  </span>
                  <Check size={16} className="system-backup-checked" aria-hidden="true" />
                </label>
              );
            })}
          </div>
        </fieldset>
        <p className="system-backup-scope">이 브라우저의 데모 데이터를 JSON 파일로 백업합니다.</p>
        <footer>
          <button type="button" className="admin-list-button" onClick={close}>
            취소
          </button>
          <button
            type="submit"
            className="admin-list-button system-backup-run"
            disabled={!targets.length}
          >
            백업 실행
          </button>
        </footer>
      </form>
    </dialog>
  );
}
