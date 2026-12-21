import { LockKeyhole, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { panelSurface } from '../features/digital-twin/components/uiStyles.js';
import { changeDemoPassword, hasDemoPassword } from '../features/login/demoPassword.js';
import { selectDemoAccount, useDemoSessionStore } from '../stores/demoSessionStore.js';

const cardClass = `${panelSurface} flex flex-wrap items-start gap-x-5 gap-y-4 rounded-lg p-6 sm:p-8`;
const passwordCardClass = `${panelSurface} grid grid-cols-[48px_minmax(0,1fr)] items-start gap-x-5 gap-y-5 rounded-lg p-6 sm:grid-cols-[48px_minmax(0,1fr)_auto] sm:p-8`;
const iconClass =
  'grid size-12 shrink-0 place-items-center rounded-lg border border-[#385a78] bg-[#142b43] text-[#a7d5fa]';
const actionClass =
  'inline-flex min-h-11 min-w-[88px] items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors';
const primaryActionClass = `${actionClass} border-[#4284ab] bg-[#20547c] text-[#edf6ff] enabled:hover:bg-[#28688f]`;
const secondaryActionClass = `${actionClass} border-[#385a78] bg-[#142b43] text-[#c5d8ea] enabled:hover:bg-[#1e3c59]`;
const passwordInputClass =
  'mt-1.5 block h-11 w-full rounded-md border border-[#385a78] bg-[#09172a] px-3 text-[#edf6ff] outline-none focus:border-[#76ddff]';

function PasswordChange({ accountType }) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const hasPassword = hasDemoPassword(accountType);

  const submit = async event => {
    event.preventDefault();
    if (submitting) return;
    const fields = new FormData(event.currentTarget);
    const currentPassword = fields.get('current-password') ?? '';
    const newPassword = fields.get('new-password');
    if (newPassword !== fields.get('confirm-password')) {
      setError('새 비밀번호와 확인 값이 일치하지 않습니다.');
      return;
    }
    if (!newPassword.trim()) {
      setError('공백만으로 비밀번호를 설정할 수 없습니다.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const failure = await changeDemoPassword(accountType, currentPassword, newPassword);
      if (failure) {
        setError(failure);
        return;
      }
      setOpen(false);
      setSaved(true);
    } catch {
      setError('데모 비밀번호를 저장할 수 없습니다. 접속 환경과 브라우저 저장소를 확인해주세요.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="profile-password-heading" className={passwordCardClass}>
      <span className={iconClass} aria-hidden="true">
        <LockKeyhole size={22} />
      </span>
      <div className="min-w-0 self-center">
        <h2 id="profile-password-heading" className="text-lg font-semibold">
          비밀번호 변경
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#a9bfd7]">
          이 브라우저의 데모 로그인에 적용됩니다.
        </p>
        {saved && (
          <p role="status" className="mt-2 text-sm text-[#9de7cc]">
            비밀번호를 저장했습니다. 다음 로그인부터 새 비밀번호를 사용하세요.
          </p>
        )}
      </div>
      {!open && (
        <button
          type="button"
          className={`${secondaryActionClass} col-span-full justify-self-end sm:col-span-1 sm:self-center`}
          onClick={() => {
            setSaved(false);
            setOpen(true);
          }}
        >
          {hasPassword ? '비밀번호 변경' : '비밀번호 설정'}
        </button>
      )}
      {open && (
        <form
          onSubmit={submit}
          className="col-span-full min-w-0 border-t border-[#385a7866] pt-5 sm:pl-[68px]"
        >
          <fieldset disabled={submitting} className="grid min-w-0 gap-4 text-sm">
            {hasPassword && (
              <label>
                현재 비밀번호
                <input
                  required
                  type="password"
                  name="current-password"
                  autoComplete="current-password"
                  className={passwordInputClass}
                />
              </label>
            )}
            <label>
              새 비밀번호
              <input
                required
                minLength={8}
                type="password"
                name="new-password"
                autoComplete="new-password"
                aria-describedby="profile-password-length"
                className={passwordInputClass}
              />
              <span id="profile-password-length" className="mt-1 block text-xs text-[#a9bfd7]">
                8자 이상 입력해주세요.
              </span>
            </label>
            <label>
              새 비밀번호 확인
              <input
                required
                type="password"
                name="confirm-password"
                autoComplete="new-password"
                className={passwordInputClass}
              />
            </label>
            {error && (
              <p role="alert" className="text-[#ffc0c7]">
                {error}
              </p>
            )}
            <div className="mt-1 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
              <button
                type="button"
                className={secondaryActionClass}
                onClick={() => {
                  setError('');
                  setOpen(false);
                }}
              >
                취소
              </button>
              <button type="submit" className={primaryActionClass}>
                {submitting ? '저장 중…' : '저장'}
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </section>
  );
}

export default function ProfilePage() {
  const pageRef = useRef(null);
  const account = useDemoSessionStore(selectDemoAccount);
  const accountType = useDemoSessionStore(state => state.accountType);
  const accountFields = [
    ['이름', account.name],
    ['아이디', account.username],
    ['이메일', account.email],
    ['역할', account.role],
  ];

  useEffect(() => {
    const previous = document.title;
    document.title = 'KNU AIDC · 내 정보';
    pageRef.current?.focus({ preventScroll: true });
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <main
      aria-label="내 정보"
      ref={pageRef}
      tabIndex={-1}
      className="absolute inset-x-0 top-[var(--header-h)] bottom-0 overflow-y-auto bg-[radial-gradient(ellipse_at_top,#152d46,transparent_70%)] px-5 py-10 text-[#edf6ff] outline-none sm:px-8 sm:py-14"
    >
      <div className="mx-auto max-w-[800px]">
        <div className="grid gap-4">
          <section aria-labelledby="profile-account-heading" className={cardClass}>
            <span className={iconClass} aria-hidden="true">
              <UserRound size={22} />
            </span>
            <div className="min-w-[180px] flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 id="profile-account-heading" className="text-lg font-semibold">
                  계정 정보
                </h2>
              </div>
              <dl className="mt-4 divide-y divide-[#385a7866] text-sm">
                {accountFields.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 py-2.5">
                    <dt className="text-[#a9bfd7]">{label}</dt>
                    <dd className="font-medium [overflow-wrap:anywhere]">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <PasswordChange key={accountType} accountType={accountType} />
        </div>
      </div>
    </main>
  );
}
