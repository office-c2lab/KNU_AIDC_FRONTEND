import { ChevronLeft, ChevronRight, ClipboardList, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createMockPracticeLogs } from '../features/dashboard/mockPracticeLogs.js';
import {
  formatScenarioAuditAction,
  isScenarioAuditEvent,
} from '../features/dashboard/scenarioAudit.js';
import { panelSurface, panelTab } from '../features/digital-twin/components/uiStyles.js';
import { SCENARIOS, SCENARIO_BY_ID } from '../features/digital-twin/scene/config/scenarioConfig.js';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
import { assetDisplayId } from '../features/digital-twin/scene/config/assetCatalog.js';

const pageSize = 10;
const scenarioById = SCENARIO_BY_ID;
const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', dateStyle: 'short' });
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Seoul',
  timeStyle: 'medium',
});
const eventTypes = {
  all: { label: '전체' },
  start: { label: '실행', className: 'border-[#315879] bg-[#12314a] text-[#a4d7fd]' },
  step: { label: '단계 진행', className: 'border-[#665636] bg-[#362d22] text-[#f1ce8a]' },
  end: { label: '종료', className: 'border-[#2c5b56] bg-[#113937] text-[#93dfcc]' },
};
const thClass = 'px-3 py-3 text-left text-xs font-semibold text-[#a2bcd6] sm:px-5';
const tdClass = 'px-3 py-3.5 align-top sm:px-5';
const pageButtonClass = `${panelTab} grid size-9 shrink-0 place-items-center rounded-md border-[#345775] text-sm tabular-nums disabled:opacity-40`;

function PracticeEventBadge({ type }) {
  const { className, label } = eventTypes[type];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium whitespace-nowrap ${className}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

export default function PracticeHistoryPage() {
  const auditEvents = useDigitalTwinStore(state => state.auditEvents);
  const [mockEvents] = useState(() => createMockPracticeLogs(Date.now()));
  const [eventFilter, setEventFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [requestedPage, setRequestedPage] = useState(1);
  const mainRef = useRef(null);
  const logScrollRef = useRef(null);

  useEffect(() => {
    const previous = document.title;
    document.title = 'KNU AIDC · 실습 이력';
    mainRef.current?.focus({ preventScroll: true });
    return () => {
      document.title = previous;
    };
  }, []);

  const events = useMemo(
    () =>
      auditEvents
        .filter(isScenarioAuditEvent)
        .concat(mockEvents)
        .map(event => {
          const scenario = scenarioById.get(event.scenarioId);
          const timestamp = new Date(event.timestamp);
          const type =
            event.kind === 'danger' ? 'start' : event.kind === 'success' ? 'end' : 'step';
          return {
            id: event.id,
            timestamp,
            type,
            action: formatScenarioAuditAction(event.action),
            title: scenario?.title ?? (event.scenarioId || '전체 시나리오'),
            asset: scenario ? assetDisplayId(scenario.asset) : '—',
            category: scenario?.category,
          };
        })
        .sort((a, b) => b.timestamp - a.timestamp),
    [auditEvents, mockEvents]
  );
  const keyword = query.trim().toLowerCase();
  const filtered = events.filter(
    event =>
      (eventFilter === 'all' || event.type === eventFilter) &&
      `${event.title} ${event.asset} ${event.action} ${event.category ?? ''} ${eventTypes[event.type].label}`
        .toLowerCase()
        .includes(keyword)
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(requestedPage, pageCount);
  const start = (page - 1) * pageSize;
  const visibleEvents = filtered.slice(start, start + pageSize);

  const selectPage = nextPage => {
    setRequestedPage(nextPage);
    logScrollRef.current?.scrollTo({ top: 0 });
  };

  return (
    <main
      aria-label="실습 이력"
      ref={mainRef}
      tabIndex={-1}
      className="absolute inset-x-0 top-[var(--header-h)] bottom-0 overflow-y-auto bg-[radial-gradient(ellipse_at_top,#132f49,transparent_70%)] px-4 py-8 text-[#edf6ff] outline-none sm:px-8 sm:py-12"
    >
      <div className="mx-auto h-full min-h-[320px] max-w-[1250px]">
        <section
          aria-label="실습 로그"
          className={`${panelSurface} flex h-full flex-col rounded-lg`}
        >
          <div className="flex shrink-0 flex-col gap-3 border-b border-[#294760] px-3 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div role="group" aria-label="실습 로그 구분" className="flex flex-wrap gap-1.5">
              {Object.entries(eventTypes).map(([type, { label }]) => {
                const selected = eventFilter === type;
                const count =
                  type === 'all'
                    ? events.length
                    : events.filter(event => event.type === type).length;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setEventFilter(type);
                      selectPage(1);
                    }}
                    className={`${panelTab} inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium sm:px-3${selected ? ' active' : ''}`}
                  >
                    {label}{' '}
                    <span className="text-xs text-[#94b2cc] tabular-nums" aria-hidden="true">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
            <label className="relative block w-full lg:w-[290px]">
              <span className="sr-only">실습 로그 검색</span>
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#82a9c8]"
              />
              <input
                type="search"
                value={query}
                onChange={event => {
                  setQuery(event.target.value);
                  selectPage(1);
                }}
                placeholder="시나리오, 장비, 활동 검색"
                className="h-10 w-full rounded-md border border-[#345775] bg-[#09192b] pr-3 pl-9 text-sm text-[#edf6ff] outline-none placeholder:text-[#91abc2] focus:border-[#76ddff]"
              />
            </label>
          </div>

          <div
            ref={logScrollRef}
            role="region"
            aria-label="실습 로그 목록"
            tabIndex={visibleEvents.length ? 0 : undefined}
            className="min-h-0 flex-1 overflow-auto overscroll-contain [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#76ddff]"
          >
            {visibleEvents.length ? (
              <table className="w-full table-fixed border-collapse text-[13px] md:table-auto sm:text-sm">
                <caption className="sr-only">최근 실습 로그</caption>
                <thead className="sticky top-0 z-10 bg-[#132940] shadow-[0_1px_0_#294760]">
                  <tr>
                    <th scope="col" className={`${thClass} w-[29%] md:w-[17%]`}>
                      기록 시각 <span className="font-normal text-[#829eb7]">KST</span>
                    </th>
                    <th scope="col" className={thClass}>
                      시나리오
                    </th>
                    <th scope="col" className={`${thClass} hidden md:table-cell`}>
                      대상 장비
                    </th>
                    <th scope="col" className={thClass}>
                      실습 활동
                    </th>
                    <th scope="col" className={`${thClass} hidden md:table-cell`}>
                      구분
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#243f56]">
                  {visibleEvents.map(event => (
                    <tr key={event.id} className="odd:bg-[#132b431f] hover:bg-[#19385066]">
                      <td className={tdClass}>
                        <time
                          dateTime={event.timestamp.toISOString()}
                          className="grid gap-0.5 font-mono leading-tight tabular-nums whitespace-nowrap"
                        >
                          <span className="text-[#dceafb]">
                            {timeFormat.format(event.timestamp)}
                          </span>
                          <span className="text-xs text-[#96afc8]">
                            {dateFormat.format(event.timestamp)}
                          </span>
                        </time>
                      </td>
                      <th
                        scope="row"
                        className={`${tdClass} text-left font-semibold [overflow-wrap:anywhere]`}
                      >
                        {event.title}
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-normal text-[#a0bad3] empty:hidden">
                          {event.category && (
                            <span className="hidden md:inline">{event.category}</span>
                          )}
                          {event.asset !== '—' && (
                            <span className="font-mono md:hidden">{event.asset}</span>
                          )}
                        </span>
                      </th>
                      <td className={`${tdClass} hidden font-mono text-[#afd2ef] md:table-cell`}>
                        {event.asset}
                      </td>
                      <td className={`${tdClass} text-[#d2e1f0] [overflow-wrap:anywhere]`}>
                        {event.action}
                        <div className="mt-1.5 md:hidden">
                          <PracticeEventBadge type={event.type} />
                        </div>
                      </td>
                      <td className={`${tdClass} hidden md:table-cell`}>
                        <PracticeEventBadge type={event.type} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="flex min-h-full flex-col items-center justify-center gap-2 px-5 py-4 text-center">
                <span className="mb-1 grid size-12 place-items-center rounded-lg border border-[#2d5675] bg-[#122d44] text-[#a7d5fa]">
                  <ClipboardList size={22} aria-hidden="true" />
                </span>
                <p className="text-base font-semibold">조건에 맞는 기록이 없습니다.</p>
                <p className="text-sm leading-relaxed text-[#a9bfd7]">
                  검색어나 구분을 바꿔 다시 확인하세요.
                </p>
              </div>
            )}
          </div>

          <div className="flex h-[62px] shrink-0 items-center justify-end border-t border-[#294760] px-3 text-xs text-[#a2bcd6] sm:px-5">
            {pageCount > 1 && (
              <nav
                aria-label="실습 로그 페이지"
                className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-end"
              >
                <button
                  type="button"
                  aria-label="이전 페이지"
                  className={pageButtonClass}
                  disabled={page === 1}
                  onClick={() => selectPage(page - 1)}
                >
                  <ChevronLeft size={17} aria-hidden="true" />
                </button>
                <span className="text-sm tabular-nums sm:hidden">
                  {page} / {pageCount} 페이지
                </span>
                <div className="hidden gap-1.5 sm:flex">
                  {Array.from({ length: pageCount }, (_, index) => index + 1).map(number => (
                    <button
                      key={number}
                      type="button"
                      aria-label={`${number}페이지`}
                      aria-current={number === page ? 'page' : undefined}
                      className={`${pageButtonClass}${number === page ? ' active' : ''}`}
                      onClick={() => selectPage(number)}
                    >
                      {number}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="다음 페이지"
                  className={pageButtonClass}
                  disabled={page === pageCount}
                  onClick={() => selectPage(page + 1)}
                >
                  <ChevronRight size={17} aria-hidden="true" />
                </button>
              </nav>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
