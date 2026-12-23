import { ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { useMenuButton } from '../hooks/useMenuButton.js';
import { panelTab } from '../features/digital-twin/components/uiStyles.js';
import { createMockStudentPractice } from '../features/dashboard/mockStudentPractice.js';
import { builtInScenarios } from '../features/scenario/scenarioCatalog.js';
import '../features/scenario/scenario.css';
import './PracticeHistoryPage.css';

const pageSize = 10;
const scenarioById = new Map(builtInScenarios.map(scenario => [scenario.id, scenario]));
const statusTabs = [
  ['all', '전체'],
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
    <span className="practice-history-status" data-resolved={resolved}>
      <i aria-hidden="true" />
      {resolved ? '해결' : '미해결'}
    </span>
  );
}

function ScenarioFilter({ value, onChange }) {
  const { open, close, rootRef, triggerProps, menuProps } = useMenuButton();
  const options = [['', '전체 시나리오'], ...builtInScenarios.map(item => [item.id, item.name])];
  const selected = scenarioById.get(value);
  const label = selected ? `${selected.code} ${selected.name}` : '전체 시나리오';
  return (
    <div className="admin-scenario-status-filter practice-history-scenario-filter" ref={rootRef}>
      <button
        type="button"
        className="admin-scenario-status-trigger practice-history-filter-trigger"
        {...triggerProps}
        aria-label={`시나리오 필터: ${label}`}
      >
        <span>{label}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div
          className="admin-scenario-menu practice-history-menu"
          {...menuProps}
          aria-label="시나리오 필터"
        >
          {options.map(([id, name]) => (
            <button
              key={id}
              type="button"
              role="menuitemradio"
              aria-checked={value === id}
              tabIndex={-1}
              className={`${panelTab} admin-scenario-menu-item`}
              onClick={() => {
                onChange(id);
                close(true);
              }}
            >
              {id && <span className="admin-scenario-code">{scenarioById.get(id).code}</span>}
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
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
  const [students] = useState(() => createMockStudentPractice(Date.now()));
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

  // Each student's row shows the chosen scenario's record, or their most recent one.
  const rows = useMemo(
    () =>
      students.map(student => {
        const sorted = [...student.records].sort((a, b) => b.startedAt - a.startedAt);
        const record = scenarioFilter
          ? sorted.find(item => item.scenarioId === scenarioFilter)
          : sorted[0];
        return { ...student, sorted, record };
      }),
    [students, scenarioFilter]
  );
  const keyword = query.trim().toLowerCase();
  const searched = rows.filter(row => row.name.toLowerCase().includes(keyword));
  const counts = {
    all: searched.length,
    resolved: searched.filter(row => row.record.resolved).length,
    unresolved: searched.filter(row => !row.record.resolved).length,
  };
  const filtered = searched.filter(
    row => statusFilter === 'all' || row.record.resolved === (statusFilter === 'resolved')
  );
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
    <main className="admin-scenario-page" aria-labelledby="practice-history-title">
      <div className="admin-scenario-workspace-layout practice-history-layout">
        <section className="practice-history-panel" aria-label="교육생 실습 결과">
          <div className="practice-history-tools">
            <ScenarioFilter
              value={scenarioFilter}
              onChange={value => {
                setScenarioFilter(value);
                resetPaging();
              }}
            />
            <div className="practice-history-tabs" role="group" aria-label="해결 상태">
              {statusTabs.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={statusFilter === key}
                  onClick={() => {
                    setStatusFilter(key);
                    resetPaging();
                  }}
                >
                  {label}
                  <span>{counts[key]}</span>
                </button>
              ))}
            </div>
            <label className="admin-scenario-search practice-history-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                aria-label="교육생 이름 검색"
                placeholder="교육생 이름 검색"
                value={query}
                onChange={event => {
                  setQuery(event.target.value);
                  resetPaging();
                }}
              />
            </label>
          </div>

          {visible.length ? (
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
                        <th scope="row">{row.name}</th>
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
                      {expanded && <StudentRecords records={row.sorted} />}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="admin-scenario-empty practice-history-empty">
              조건에 맞는 교육생이 없습니다.
            </p>
          )}

          {pageCount > 1 && (
            <nav className="practice-history-pages" aria-label="실습 이력 페이지">
              <button
                type="button"
                aria-label="이전 페이지"
                disabled={page === 1}
                onClick={() => selectPage(page - 1)}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              {Array.from({ length: pageCount }, (_, index) => index + 1).map(number => (
                <button
                  key={number}
                  type="button"
                  aria-label={`${number}페이지`}
                  aria-current={number === page ? 'page' : undefined}
                  onClick={() => selectPage(number)}
                >
                  {number}
                </button>
              ))}
              <button
                type="button"
                aria-label="다음 페이지"
                disabled={page === pageCount}
                onClick={() => selectPage(page + 1)}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
