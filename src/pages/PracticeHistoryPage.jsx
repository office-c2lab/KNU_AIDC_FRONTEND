import { ChevronDown, RotateCcw, Search } from 'lucide-react';
import { Fragment, useEffect, useMemo, useState } from 'react';
import AdminListDropdown from '../components/admin-list/AdminListDropdown.jsx';
import AdminListPagination from '../components/admin-list/AdminListPagination.jsx';
import { createMockStudentPractice } from '../features/dashboard/mockStudentPractice.js';
import { builtInScenarios } from '../features/scenario/scenarioCatalog.js';
import { useDemoAccountStore } from '../stores/demoAccountStore.js';
import '../features/scenario/scenario.css';
import '../components/admin-list/adminList.css';
import './PracticeHistoryPage.css';

const pageSize = 10;
const studentPractice = createMockStudentPractice();
const scenarioById = new Map(builtInScenarios.map(scenario => [scenario.id, scenario]));
const scenarioOptions = [
  ['', '전체 시나리오'],
  ...builtInScenarios.map(({ id, code, name }) => [id, `${code} ${name}`]),
];
const statusLabels = [
  ['all', '전체 상태'],
  ['unresolved', '미해결'],
  ['resolved', '해결'],
];
const dateTimeFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

function ScenarioName({ scenario }) {
  return (
    <span className="practice-history-scenario">
      <span className="admin-scenario-code">{scenario.code}</span>
      <span className="practice-history-scenario-name">{scenario.name}</span>
    </span>
  );
}

function PracticeStatus({ resolved }) {
  return (
    <span className="admin-list-badge practice-history-status" data-resolved={resolved}>
      <i aria-hidden="true" />
      {resolved ? '해결' : '미해결'}
    </span>
  );
}

// A student's records as rows of the same table, lined up under its columns.
function formatDuration(seconds) {
  if (seconds == null) return '-';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest ? `${minutes}분 ${rest}초` : `${minutes}분`;
}

function RunTime({ date }) {
  return <time dateTime={date.toISOString()}>{dateTimeFormat.format(date)}</time>;
}

function StudentRecords({ records }) {
  const rows = records.map(record => (
    <tr key={record.id} className="practice-history-sub-row">
      <td className="practice-history-number">{formatDuration(record.durationSec)}</td>
      <td>
        <ScenarioName scenario={scenarioById.get(record.scenarioId)} />
      </td>
      <td>
        <PracticeStatus resolved={record.resolved} />
      </td>
      <td className="practice-history-optional practice-history-number">
        <RunTime date={record.startedAt} />
      </td>
      <td />
    </tr>
  ));
  return (
    <>
      <tr className="practice-history-sub-head">
        <th scope="col">소요 시간</th>
        <th scope="col">시나리오</th>
        <th scope="col">상태</th>
        <th scope="col" className="practice-history-optional">
          실행 일시
        </th>
        <td />
      </tr>
      {rows}
    </>
  );
}

export default function PracticeHistoryPage() {
  const accounts = useDemoAccountStore(state => state.accounts);
  const [scenarioFilter, setScenarioFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [requestedPage, setRequestedPage] = useState(1);
  const [openStudent, setOpenStudent] = useState(null);

  useEffect(() => {
    const previous = document.title;
    document.title = 'KNU AIDC · 실습 이력';
    return () => {
      document.title = previous;
    };
  }, []);

  const students = useMemo(() => {
    const accountsById = new Map(accounts.map(account => [account.id, account]));
    return studentPractice.flatMap(({ accountId, records }) => {
      const account = accountsById.get(accountId);
      return account
        ? [{ id: accountId, name: account.name, username: account.username, records }]
        : [];
    });
  }, [accounts]);

  const keyword = query.trim().toLowerCase();
  const searched = students.flatMap(student => {
    if (![student.name, student.username].some(value => value.toLowerCase().includes(keyword))) {
      return [];
    }
    const record = scenarioFilter
      ? student.records.find(item => item.scenarioId === scenarioFilter)
      : student.records[0];
    return record ? [{ ...student, record }] : [];
  });
  const counts = {
    all: searched.length,
    resolved: searched.filter(row => row.record.resolved).length,
    unresolved: searched.filter(row => !row.record.resolved).length,
  };
  const filtered = searched.filter(
    row => statusFilter === 'all' || row.record.resolved === (statusFilter === 'resolved')
  );
  const statusOptions = statusLabels.map(([key, label]) => [key, `${label} (${counts[key]})`]);
  const hasFilters = Boolean(keyword || scenarioFilter || statusFilter !== 'all');
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(requestedPage, pageCount);
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  function resetPaging() {
    setRequestedPage(1);
    setOpenStudent(null);
  }
  function selectPage(next) {
    setRequestedPage(next);
    setOpenStudent(null);
  }

  return (
    <main
      className="admin-scenario-page admin-list-page practice-history-page"
      aria-label="실습 이력"
    >
      <div className="admin-scenario-workspace-layout admin-list-layout">
        <div className="admin-list-toolbar">
          <AdminListDropdown
            className="practice-history-scenario-filter"
            label="시나리오 필터"
            value={scenarioFilter}
            options={scenarioOptions}
            onChange={value => {
              setScenarioFilter(value);
              resetPaging();
            }}
          />
          <AdminListDropdown
            label="해결 상태 필터"
            value={statusFilter}
            options={statusOptions}
            onChange={value => {
              setStatusFilter(value);
              resetPaging();
            }}
          />
          <label className="admin-list-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              aria-label="교육생 이름, 학번 검색"
              placeholder="교육생 이름, 학번 검색"
              value={query}
              onChange={event => {
                setQuery(event.target.value);
                resetPaging();
              }}
            />
          </label>
          <button
            type="button"
            className="admin-list-button admin-list-icon"
            aria-label="검색 및 필터 초기화"
            title="검색 및 필터 초기화"
            onClick={() => {
              setScenarioFilter('');
              setStatusFilter('all');
              setQuery('');
              resetPaging();
            }}
          >
            <RotateCcw size={16} aria-hidden="true" />
          </button>
        </div>

        <section className="admin-list-panel" aria-label="교육생 실습 결과">
          <header className="admin-list-count">
            <span>
              전체 <strong>{students.length}</strong>명
            </span>
            {hasFilters && (
              <span>
                검색 결과 <strong>{filtered.length}</strong>명
              </span>
            )}
          </header>
          <div
            className="admin-list-table-scroll"
            tabIndex={0}
            role="region"
            aria-label="실습 이력 표"
          >
            <table className="practice-history-table">
              <caption className="sr-only">교육생별 실습 결과</caption>
              <thead>
                <tr>
                  <th scope="col">교육생</th>
                  <th scope="col">{scenarioFilter ? '시나리오' : '최근 시나리오'}</th>
                  <th scope="col">상태</th>
                  <th scope="col" className="practice-history-optional">
                    실행 일시
                  </th>
                  <th scope="col">
                    <span className="sr-only">전체 기록</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map(row => {
                  const expanded = openStudent === row.id;
                  const scenario = scenarioById.get(row.record.scenarioId);
                  return (
                    <Fragment key={row.id}>
                      <tr
                        className="practice-history-row practice-history-clickable"
                        data-expanded={expanded}
                        onClick={() => setOpenStudent(expanded ? null : row.id)}
                      >
                        <th scope="row">
                          <span className="practice-history-student">
                            {row.name}
                            <span className="admin-list-muted">{row.username}</span>
                          </span>
                        </th>
                        <td>
                          <ScenarioName scenario={scenario} />
                        </td>
                        <td>
                          <PracticeStatus resolved={row.record.resolved} />
                        </td>
                        <td className="practice-history-optional practice-history-number">
                          <RunTime date={row.record.startedAt} />
                        </td>
                        <td className="practice-history-toggle-cell">
                          <button
                            type="button"
                            className="practice-history-toggle"
                            aria-expanded={expanded}
                            aria-label={`${row.name} 전체 기록 ${expanded ? '접기' : '펼치기'}`}
                            onClick={event => {
                              event.stopPropagation();
                              setOpenStudent(expanded ? null : row.id);
                            }}
                          >
                            <ChevronDown size={18} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                      {expanded && <StudentRecords records={row.records} />}
                    </Fragment>
                  );
                })}
                {!visible.length && (
                  <tr>
                    <td className="admin-list-empty" colSpan={5}>
                      조건에 맞는 교육생이 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <AdminListPagination
            label="실습 이력 페이지"
            currentPage={page}
            pageCount={pageCount}
            onChange={selectPage}
          />
        </section>
      </div>
    </main>
  );
}
