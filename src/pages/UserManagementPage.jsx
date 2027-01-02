import { Plus, RotateCcw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import AccountDialog, { AccountSwitch } from '../features/user-management/AccountDialog.jsx';
import AdminListDropdown from '../components/admin-list/AdminListDropdown.jsx';
import AdminListPagination from '../components/admin-list/AdminListPagination.jsx';
import { demoRoles, manageDemoAccount, useDemoAccountStore } from '../stores/demoAccountStore.js';
import { useDemoSessionAccount } from '../stores/demoSessionStore.js';
import '../features/scenario/scenario.css';
import '../components/admin-list/adminList.css';
import './UserManagementPage.css';

const pageSize = 10;
const statusOptions = [
  ['', '전체 상태'],
  ['active', '활성'],
  ['inactive', '비활성'],
];
const roleOptions = [['', '전체 역할'], ...Object.entries(demoRoles)];
const successMessages = {
  register: '사용자를 등록했습니다.',
  edit: '계정 정보를 저장했습니다.',
  reset: '비밀번호를 초기화했습니다.',
  remove: '사용자를 삭제했습니다.',
};

export default function UserManagementPage() {
  const accounts = useDemoAccountStore(state => state.accounts);
  const sessionAccount = useDemoSessionAccount();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const [statusPending, setStatusPending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const previous = document.title;
    document.title = 'KNU AIDC · 사용자 관리';
    return () => {
      document.title = previous;
    };
  }, []);

  const filtered = accounts.filter(
    account =>
      (!role || account.role === role) &&
      (!status || account.active === (status === 'active')) &&
      [account.name, account.username, account.email].some(value =>
        value.toLowerCase().includes(query)
      )
  );
  const hasFilters = Boolean(role || status || query);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleAccounts = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const clearFilters = () => {
    setRole('');
    setStatus('');
    setSearch('');
    setQuery('');
    setPage(1);
  };

  const updateStatus = async (account, active) => {
    setStatusPending(true);
    setFeedback(null);
    try {
      await manageDemoAccount(sessionAccount.id, { id: account.id, fields: { active } });
      setFeedback({ message: `${account.name} 계정을 ${active ? '활성화' : '비활성화'}했습니다.` });
    } catch (error) {
      setFeedback({ message: error.message, error: true });
    } finally {
      setStatusPending(false);
    }
  };

  const save = async (changes, mode) => {
    await manageDemoAccount(sessionAccount.id, changes);
    if (mode === 'register') {
      clearFilters();
      setPage(Math.ceil(useDemoAccountStore.getState().accounts.length / pageSize));
    }
    setDialog(null);
    setFeedback({ message: successMessages[mode] });
  };

  return (
    <main className="admin-scenario-page admin-list-page" aria-label="사용자 관리">
      <div className="admin-scenario-workspace-layout admin-list-layout">
        <form
          className="admin-list-toolbar"
          onSubmit={event => {
            event.preventDefault();
            setQuery(search.trim().toLowerCase());
            setPage(1);
          }}
        >
          <AdminListDropdown
            label="계정 상태 필터"
            value={status}
            options={statusOptions}
            onChange={value => {
              setStatus(value);
              setPage(1);
            }}
          />
          <AdminListDropdown
            label="역할 필터"
            value={role}
            options={roleOptions}
            onChange={value => {
              setRole(value);
              setPage(1);
            }}
          />
          <label className="admin-list-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={event => setSearch(event.target.value)}
              aria-label="사용자 검색"
              placeholder="이름, 아이디, 이메일 검색"
            />
          </label>
          <button type="submit" className="admin-list-button">
            검색
          </button>
          <button
            type="button"
            className="admin-list-button admin-list-icon"
            onClick={clearFilters}
            aria-label="검색 및 필터 초기화"
            title="검색 및 필터 초기화"
          >
            <RotateCcw size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="admin-list-button user-management-primary"
            onClick={() => setDialog({})}
          >
            <Plus size={18} aria-hidden="true" /> 사용자 등록
          </button>
        </form>

        <section className="admin-list-panel user-management-panel" aria-label="전체 사용자 목록">
          <header className="admin-list-count">
            <span>
              전체 <strong>{accounts.length}</strong>명
            </span>
            {hasFilters && (
              <span>
                검색 결과 <strong>{filtered.length}</strong>명
              </span>
            )}
            {feedback && (
              <p
                role={feedback.error ? 'alert' : 'status'}
                className={feedback.error ? 'user-management-error' : 'user-management-success'}
              >
                {feedback.message}
              </p>
            )}
          </header>
          <div
            className="admin-list-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="사용자 계정 표"
          >
            <table>
              <thead>
                <tr>
                  <th scope="col">이름</th>
                  <th scope="col">아이디 / 학번</th>
                  <th scope="col">이메일</th>
                  <th scope="col">역할</th>
                  <th scope="col">상태</th>
                </tr>
              </thead>
              <tbody>
                {visibleAccounts.map(account => (
                  <tr
                    key={account.id}
                    onClick={event => {
                      if (!event.target.closest('[role="switch"]')) setDialog({ account });
                    }}
                  >
                    <th scope="row">
                      <button
                        type="button"
                        className="user-management-account-name"
                        aria-label={`${account.name} 계정 수정`}
                      >
                        {account.name}
                      </button>
                    </th>
                    <td>{account.username}</td>
                    <td className="admin-list-muted">{account.email || '—'}</td>
                    <td>
                      <span
                        className="admin-list-badge user-management-role"
                        data-role={account.role}
                      >
                        {demoRoles[account.role]}
                      </span>
                    </td>
                    <td>
                      <span className="user-management-status">
                        <AccountSwitch
                          active={account.active}
                          disabled={statusPending}
                          label={`${account.name} 계정 활성화`}
                          onChange={active => updateStatus(account, active)}
                        />
                      </span>
                    </td>
                  </tr>
                ))}
                {!visibleAccounts.length && (
                  <tr>
                    <td className="admin-list-empty" colSpan={5}>
                      {hasFilters
                        ? '검색 조건에 맞는 사용자가 없습니다.'
                        : '등록된 사용자가 없습니다.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <AdminListPagination
            label="사용자 목록 페이지"
            currentPage={currentPage}
            pageCount={pageCount}
            onChange={setPage}
          />
        </section>
      </div>
      {dialog && (
        <AccountDialog account={dialog.account} onClose={() => setDialog(null)} onSave={save} />
      )}
    </main>
  );
}
