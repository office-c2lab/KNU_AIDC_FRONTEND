import { Building2, ChevronDown, ListFilter, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { equipmentStatusKey, equipmentStatusLabels } from '../../dashboard/equipmentStatus.js';
import { useDigitalTwinStore } from '../../../stores/digitalTwinStore.js';
import { assetTypeLabel } from '../scene/config/assetTypeLabel.js';
import { FLOOR_INFO, zones } from '../scene/config/facilityConfig.js';
import { SCENARIOS } from '../scene/config/scenarioConfig.js';
import { createIncidentSelectors } from '../scene/systems/createIncidentSelectors.js';
import { panelSurface, panelTab } from './uiStyles.js';

const scenarioById = new Map(SCENARIOS.map(item => [item.id, item]));
const facilities = [
  ['overview', '전체 시설'],
  ...Object.entries(FLOOR_INFO).map(([floor, info]) => [`f${floor[0]}`, `${floor} · ${info.name}`]),
  ['power', zones.power.name],
  ['cooling', zones.cooling.name],
];
const statusTone = { normal: 'text-[#85dfb8]', warning: 'text-[#f0c576]', fault: 'text-[#ff98a2]' };
const selectClass =
  'h-10 w-full min-w-0 appearance-none rounded-md border border-[#2a4a65] bg-[#091b2e] pl-3 pr-8 text-sm text-[#deebf8] outline-none hover:border-[#427398] focus-visible:border-[#76ddff]';
const sidebarButton = `${panelTab} grid size-8 shrink-0 place-items-center rounded-md`;
const mobileQuery = '(max-width: 760px)';

function subscribeToMobile(callback) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function isMobile() {
  return window.matchMedia(mobileQuery).matches;
}

function ExplorerSelect({ label, value, onChange, options, facility = false }) {
  return (
    <label className="grid min-w-0 gap-1.5 text-xs font-medium text-[#a9c1d9]">
      {label}
      <span className="relative block min-w-0">
        <select
          className={selectClass}
          value={value}
          onChange={onChange}
          data-explorer-facility={facility || undefined}
        >
          {options.map(([key, text]) => (
            <option key={key} value={key}>
              {text}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8fb1cf]"
        />
      </span>
    </label>
  );
}

export default function EquipmentExplorer() {
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const incidents = useDigitalTwinStore(state => state.incidents);
  const selectedId = useDigitalTwinStore(state => state.selectedId);
  const mobile = useSyncExternalStore(subscribeToMobile, isMobile);
  const [expanded, setExpanded] = useState(null);
  const [query, setQuery] = useState('');
  const [facility, setFacility] = useState('overview');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const listRef = useRef(null);
  const toggleRef = useRef(null);
  const headingRef = useRef(null);
  const open = expanded ?? !mobile;
  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [query, facility, type, status]);
  const typeOptions = useMemo(
    () => [
      ['all', '전체 유형'],
      ...[...new Set(assets.map(asset => asset.type))]
        .map(value => [value, assetTypeLabel(value)])
        .sort((a, b) => a[1].localeCompare(b[1], 'ko')),
    ],
    [assets]
  );
  const selectors = useMemo(
    () =>
      createIncidentSelectors({
        clock: { elapsedTime: 0 },
        activeIncidents: new Map(incidents.map(item => [item.id, item])),
        scenarioById,
      }),
    [incidents]
  );

  const keyword = query.trim().toLocaleLowerCase();
  const filtered = assets.flatMap(asset => {
    const assetFacility = asset.floor ? `f${asset.floor[0]}` : asset.zone;
    const assetStatus = selectors.getAssetStatus(asset);
    const statusKey = equipmentStatusKey(assetStatus);
    const matches =
      (facility === 'overview' || facility === assetFacility) &&
      (type === 'all' || type === asset.type) &&
      (status === 'all' || status === statusKey) &&
      (!keyword ||
        [asset.id, asset.name].some(value => value.toLocaleLowerCase().includes(keyword)));
    return matches ? [{ asset, assetStatus, statusKey }] : [];
  });

  const reset = () => {
    setQuery('');
    setFacility('overview');
    setType('all');
    setStatus('all');
  };
  const show = () => {
    setExpanded(true);
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  };
  const close = () => {
    setExpanded(false);
    requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }));
  };

  return (
    <>
      <button
        type="button"
        ref={toggleRef}
        hidden={open}
        aria-controls="equipment-explorer"
        aria-expanded={open}
        onClick={show}
        className={`${panelSurface} ${panelTab} fixed top-[calc(var(--header-h)_+_12px)] left-0 z-[19] flex min-h-11 items-center gap-2 rounded-r-md px-3 text-sm font-semibold [&[hidden]]:hidden`}
      >
        <ListFilter size={17} aria-hidden="true" />
        장비 탐색
      </button>
      <aside
        id="equipment-explorer"
        hidden={!open}
        aria-labelledby="equipment-explorer-title"
        className={`${panelSurface} fixed top-[var(--header-h)] bottom-0 left-0 z-[19] flex w-[var(--equipment-explorer-width)] max-w-[calc(100%_-_32px)] flex-col border-y-0 border-l-0 text-[#edf6ff] [@media(max-height:540px)]:overflow-y-auto [&[hidden]]:hidden`}
        onKeyDown={event => {
          if (event.key === 'Escape' && !event.defaultPrevented) {
            event.preventDefault();
            event.stopPropagation();
            close();
          }
        }}
      >
        <div className="shrink-0 border-b border-[#263e58] px-4 pt-3 pb-4">
          <div className="mb-3 flex items-center gap-2">
            <ListFilter size={17} className="shrink-0 text-[#76c7eb]" aria-hidden="true" />
            <h2
              id="equipment-explorer-title"
              ref={headingRef}
              tabIndex={-1}
              className="flex-1 text-[17px] leading-tight font-semibold"
            >
              시설 및 장비 탐색
            </h2>
            <button
              type="button"
              className={sidebarButton}
              data-zone="overview"
              title="전체 시설 보기"
              aria-label="전체 시설 보기"
            >
              <Building2 size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={sidebarButton}
              onClick={close}
              title="탐색 패널 닫기"
              aria-label="탐색 패널 닫기"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="grid gap-3">
            <label className="relative block">
              <span className="sr-only">장비명 또는 장비 ID 검색</span>
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8fb1cf]"
              />
              <input
                type="search"
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="장비명, 장비 ID 검색"
                className="h-10 w-full rounded-md border border-[#2a4a65] bg-[#091b2e] pr-3 pl-9 text-sm outline-none placeholder:text-[#8ca7c0] focus-visible:border-[#76ddff]"
              />
            </label>
            <ExplorerSelect
              facility
              label="시설"
              value={facility}
              onChange={event => setFacility(event.target.value)}
              options={facilities}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <ExplorerSelect
                label="장비 유형"
                value={type}
                onChange={event => setType(event.target.value)}
                options={typeOptions}
              />
              <ExplorerSelect
                label="운영 상태"
                value={status}
                onChange={event => setStatus(event.target.value)}
                options={Object.entries({ ...equipmentStatusLabels, all: '전체 상태' })}
              />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 px-4 py-2.5">
          <h3 className="text-sm font-semibold">장비 목록</h3>
          <span role="status" className="text-xs text-[#96b7d5] tabular-nums">
            {filtered.length}개
          </span>
          <button
            type="button"
            onClick={reset}
            disabled={!query && facility === 'overview' && type === 'all' && status === 'all'}
            className={`${panelTab} ml-auto min-h-8 rounded-md px-2 text-xs font-medium`}
          >
            초기화
          </button>
        </div>
        <div
          ref={listRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 [scrollbar-gutter:stable] [@media(max-height:540px)]:min-h-[96px]"
        >
          {filtered.length ? (
            <ul className="grid gap-1.5">
              {filtered.map(({ asset, assetStatus, statusKey }) => (
                <li key={asset.id}>
                  <button
                    type="button"
                    data-focus-id={asset.id}
                    aria-pressed={selectedId === asset.id}
                    onClick={mobile ? close : undefined}
                    className="grid w-full min-w-0 gap-1 rounded-md border border-[#29435c] bg-[#102238] px-3 py-2.5 text-left transition-colors hover:border-[#4d789c] hover:bg-[#142b43] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#76ddff] aria-pressed:border-[#65cbee] aria-pressed:bg-[#14334c]"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <strong className="min-w-0 truncate font-mono text-sm font-semibold text-[#eaf6ff]">
                        {asset.id}
                      </strong>
                      <span
                        className={`flex shrink-0 items-center gap-1.5 text-xs ${statusTone[statusKey]}`}
                      >
                        <i aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                        {assetStatus}
                      </span>
                    </span>
                    <span className="truncate text-sm text-[#d2e3f4]">
                      {asset.name.replace(asset.id, '').trim() || assetTypeLabel(asset.type)}
                    </span>
                    <span className="truncate text-xs text-[#9db7cf]">{asset.location}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-md border border-dashed border-[#35536b] px-3 py-8 text-center text-sm text-[#a9c1d9]">
              조건에 맞는 장비가 없습니다.
            </p>
          )}
        </div>
      </aside>
    </>
  );
}
