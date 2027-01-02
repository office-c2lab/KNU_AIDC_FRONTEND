import { Download, LoaderCircle, RotateCcw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import AdminListDropdown from '../components/admin-list/AdminListDropdown.jsx';
import AdminListPagination from '../components/admin-list/AdminListPagination.jsx';
import BackupRunDialog from '../features/backup/BackupRunDialog.jsx';
import { backupName, formatBackupTime } from '../features/backup/backupHistory.js';
import {
  downloadBackup,
  loadBackupHistory,
  runBackup,
} from '../features/backup/backupRepository.js';
import { backupTargets, createBackupSnapshot } from '../features/backup/backupSnapshot.js';
import { useFirewallSettingsStore } from '../features/firewall-policy/firewallStore.js';
import { useDemoAccountStore } from '../stores/demoAccountStore.js';
import { useDemoSessionAccount } from '../stores/demoSessionStore.js';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
import '../features/scenario/scenario.css';
import '../components/admin-list/adminList.css';
import './SystemBackupPage.css';

const pageSize = 10;
const backupTypes = { manual: '수동', automatic: '자동' };
const backupStatuses = { running: '진행 중', waiting: '대기', success: '완료', failure: '실패' };
const typeOptions = [['', '전체 유형'], ...Object.entries(backupTypes)];
const statusOptions = [['', '전체 상태'], ...Object.entries(backupStatuses)];
const periodOptions = [
  ['', '전체 기간'],
  ['1', '최근 24시간'],
  ['7', '최근 7일'],
  ['30', '최근 30일'],
];
const allPeriods = { value: '', start: 0 };
const sizeNumber = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 });

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${sizeNumber.format(bytes / 1024)} KB`;
  return `${sizeNumber.format(bytes / (1024 * 1024))} MB`;
}

function BackupStatus({ status }) {
  return (
    <span className="system-backup-status" data-status={status}>
      {status === 'running' && <LoaderCircle size={14} aria-hidden="true" />}
      {backupStatuses[status]}
    </span>
  );
}

export default function SystemBackupPage() {
  const account = useDemoSessionAccount();
  const [history, setHistory] = useState({ records: [], error: '' });
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [running, setRunning] = useState(null);
  const [downloading, setDownloading] = useState(null);
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [period, setPeriod] = useState(allPeriods);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'KNU AIDC · 시스템 백업 관리';
    let current = true;
    loadBackupHistory().then(result => {
      if (!current) return;
      setHistory(result);
      setLoading(false);
    });
    return () => {
      current = false;
      document.title = previousTitle;
    };
  }, []);

  const entries = running ? [running, ...history.records] : history.records;
  const hasFilters = Boolean(type || status || period.value || query);
  const filtered = entries
    .map(item => ({
      ...item,
      type: item.type ?? 'manual',
      name: item.name ?? backupName(item.createdAt),
    }))
    .filter(
      item =>
        (!type || item.type === type) &&
        (!status || item.status === status) &&
        (!period.start || Date.parse(item.createdAt) >= period.start) &&
        [item.name, item.fileName ?? ''].some(value => value.toLowerCase().includes(query))
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visiblePage = Math.min(page, pageCount);
  const visible = filtered.slice((visiblePage - 1) * pageSize, visiblePage * pageSize);

  const clearFilters = () => {
    setType('');
    setStatus('');
    setPeriod(allPeriods);
    setSearch('');
    setQuery('');
    setPage(1);
  };

  const manualBackup = async targets => {
    if (running || loading) return;
    clearFilters();
    setFeedback(null);
    try {
      const result = await runBackup({
        targets,
        actor: account.name,
        onStart: setRunning,
        createSnapshot: createdAt =>
          createBackupSnapshot({
            targets,
            createdAt,
            accounts: useDemoAccountStore.getState().accounts,
            twin: useDigitalTwinStore.getState(),
            firewallRules: useFirewallSettingsStore.getState().rulesByRack,
          }),
      });
      setHistory(await loadBackupHistory());
      setFeedback(
        result.status === 'success'
          ? { text: '백업이 완료되었습니다. 이력에서 파일을 다운로드할 수 있습니다.' }
          : {
              error: true,
              text: result.temporary
                ? `${result.failure} 실패 이력은 현재 탭에만 표시됩니다.`
                : result.failure,
            }
      );
    } catch {
      setFeedback({ error: true, text: '백업을 시작할 수 없습니다.' });
    } finally {
      setRunning(null);
    }
  };

  const download = async entry => {
    setDownloading(entry.id);
    setFeedback(null);
    try {
      await downloadBackup(entry);
    } catch (error) {
      setFeedback({ error: true, text: error.message });
    } finally {
      setDownloading(null);
    }
  };

  return (
    <main className="admin-scenario-page admin-list-page" aria-label="시스템 백업 관리">
      <div className="admin-scenario-workspace-layout admin-list-layout system-backup-layout">
       

        <form
          className="admin-list-toolbar system-backup-toolbar"
          onSubmit={event => {
            event.preventDefault();
            setQuery(search.trim().toLowerCase());
            setPage(1);
          }}
        >
          <AdminListDropdown
            label="백업 유형 필터"
            value={type}
            options={typeOptions}
            onChange={value => {
              setType(value);
              setPage(1);
            }}
          />
          <AdminListDropdown
            label="백업 상태 필터"
            value={status}
            options={statusOptions}
            onChange={value => {
              setStatus(value);
              setPage(1);
            }}
          />
          <AdminListDropdown
            label="백업 기간 필터"
            value={period.value}
            options={periodOptions}
            onChange={value => {
              setPeriod(
                value ? { value, start: Date.now() - Number(value) * 86_400_000 } : allPeriods
              );
              setPage(1);
            }}
          />
          <label className="admin-list-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              aria-label="백업 이름 검색"
              placeholder="백업 이름 검색"
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </label>
          <button type="submit" className="admin-list-button">
            검색
          </button>
          <button
            type="button"
            className="admin-list-button admin-list-icon"
            aria-label="검색 및 필터 초기화"
            title="검색 및 필터 초기화"
            onClick={clearFilters}
          >
            <RotateCcw size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="admin-list-button system-backup-run"
            aria-haspopup="dialog"
            disabled={Boolean(running) || loading}
            onClick={() => setDialogOpen(true)}
          >
            {running ? '백업 중…' : '백업 실행'}
          </button>
        </form>

        <section className="admin-list-panel" aria-labelledby="backup-history-title">
          <header className="admin-list-count system-backup-history-header">
            <span>
              전체 <strong>{entries.length}</strong>건
            </span>
            {hasFilters && (
              <span>
                검색 결과 <strong>{filtered.length}</strong>건
              </span>
            )}
            {feedback && (
              <p className="system-backup-feedback" role={feedback.error ? 'alert' : 'status'}>
                {feedback.text}
              </p>
            )}
          </header>
          {history.error && (
            <p className="system-backup-feedback system-backup-storage-error" role="alert">
              {history.error}
            </p>
          )}
          <div
            className="admin-list-table-scroll"
            role="region"
            aria-label="백업 이력 표"
            tabIndex={0}
          >
            <table className="system-backup-table" aria-busy={loading}>
              <thead>
                <tr>
                  <th scope="col">백업 이름</th>
                  <th scope="col">유형</th>
                  <th scope="col">용량</th>
                  <th scope="col">상태</th>
                  <th scope="col">백업 일시</th>
                  <th scope="col">실행자</th>
                  <th scope="col">
                    <span className="sr-only">파일</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map(item => (
                  <tr key={item.id}>
                    <th scope="row">
                      <span className="system-backup-name">
                        {item.name}
                        {item.sample && <span className="system-backup-sample">예시</span>}
                      </span>
                      <small className="system-backup-target-summary">
                        {item.targets.map(target => backupTargets[target].label).join(', ')}
                      </small>
                    </th>
                    <td>{backupTypes[item.type]}</td>
                    <td>{item.status === 'success' ? formatSize(item.bytes) : '—'}</td>
                    <td>
                      <BackupStatus status={item.status} />
                      {item.failure && (
                        <small className="system-backup-reason">
                          {item.failure}
                          {item.temporary && ' 현재 탭에만 표시됩니다.'}
                        </small>
                      )}
                    </td>
                    <td>
                      <time dateTime={item.createdAt}>{formatBackupTime(item.createdAt)}</time>
                    </td>
                    <td>{item.actor}</td>
                    <td>
                      {item.status === 'success' && (
                        <button
                          type="button"
                          className="admin-list-button admin-list-icon system-backup-download"
                          aria-label={`${item.name} 다운로드`}
                          title="다운로드"
                          disabled={downloading !== null}
                          onClick={() => download(item)}
                        >
                          {downloading === item.id ? (
                            <LoaderCircle size={16} aria-hidden="true" />
                          ) : (
                            <Download size={16} aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {!visible.length && (
                  <tr>
                    <td colSpan={7} className="admin-list-empty">
                      {loading
                        ? '백업 이력을 불러오는 중입니다.'
                        : hasFilters
                          ? '조건에 맞는 백업 이력이 없습니다.'
                          : '표시할 백업 이력이 없습니다.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <AdminListPagination
            label="백업 이력 페이지"
            currentPage={visiblePage}
            pageCount={pageCount}
            onChange={setPage}
          />
        </section>
      </div>
      {dialogOpen && <BackupRunDialog onClose={() => setDialogOpen(false)} onRun={manualBackup} />}
    </main>
  );
}
