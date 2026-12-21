import { useMemo, useState } from 'react';
import { Bell, ChevronRight } from 'lucide-react';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
import ControlDashboardDetails from '../features/dashboard/ControlDashboardDetails.jsx';
import ControlDashboardPanels from '../features/dashboard/ControlDashboardPanels.jsx';
import { createDashboardSnapshot } from '../features/dashboard/controlDashboardData.js';

const alertTones = {
  warning: 'border-[#7d6945] bg-[#59482935] text-[#f2cf88]',
  fault: 'border-[#925867] bg-[#74364335] text-[#ff9ba5]',
};

function ActiveAlarms({ alarms, now, onDetails, onOpenNotifications }) {
  const faults = alarms.filter(alert => alert.tone === 'fault').length;
  const limit = 4;
  return (
    <section
      aria-label="활성 경보"
      className="flex min-h-11 min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-[#345271] bg-[#0f1d33] px-3 py-1.5"
    >
      <div className="flex shrink-0 items-center gap-2 border-r border-[#345271] pr-3 text-xs whitespace-nowrap">
        <b className="text-[#f3f8ff]">활성 경보</b>
        <span className="text-[#ff8e99]">장애 {faults}</span>
        <span className="text-[#eac476]">주의 {alarms.length - faults}</span>
      </div>
      {alarms.length ? (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {alarms.slice(0, limit).map(alert => (
            <button
              type="button"
              key={alert.asset.id}
              onClick={() => onDetails(alert.panel, alert.asset.id)}
              className={`flex min-w-0 max-w-full items-center gap-1.5 rounded border px-2 py-1 text-xs focus-visible:outline-2 focus-visible:outline-[#87bce9] ${alertTones[alert.tone]}`}
            >
              <span aria-hidden="true">{alert.tone === 'fault' ? '■' : '▲'}</span>
              <b className="shrink-0 font-mono text-[#eaf3ff]">{alert.asset.id}</b>
              <span className="truncate text-[#d5e2ee]">{alert.message}</span>
              <span className="shrink-0 text-[10px] text-[#a8bfd6]">
                {now - alert.started >= 60_000
                  ? `${Math.floor((now - alert.started) / 60_000)}분 전`
                  : '방금'}
              </span>
            </button>
          ))}
          {alarms.length > limit && (
            <button
              type="button"
              aria-label="나머지 활성 경보 보기"
              className="rounded border border-[#345271] px-2 py-1 text-xs text-[#b5d7f6] hover:bg-[#294762]"
              onClick={onOpenNotifications}
            >
              +{alarms.length - limit}
            </button>
          )}
        </div>
      ) : (
        <span className="text-xs text-[#a8bfd6]">진행 중인 경보가 없습니다.</span>
      )}
      <button
        type="button"
        className="ml-auto flex shrink-0 items-center gap-1 rounded px-1 py-1 text-xs text-[#b5d7f6] hover:text-white"
        onClick={onOpenNotifications}
      >
        <Bell size={14} aria-hidden="true" /> 알림 <ChevronRight size={13} aria-hidden="true" />
      </button>
    </section>
  );
}

export default function OperationsDashboardPage() {
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const incidents = useDigitalTwinStore(state => state.incidents);
  const simulationTime = useDigitalTwinStore(state => state.simulationTime);
  const setNotificationsOpen = useDigitalTwinStore(state => state.setNotificationsOpen);
  const [clockOrigin] = useState(() => Date.now() - simulationTime * 1000);
  const [selection, setSelection] = useState(null);
  const snapshot = useMemo(
    () =>
      createDashboardSnapshot(
        assets,
        incidents,
        simulationTime,
        clockOrigin + simulationTime * 1000
      ),
    [assets, incidents, simulationTime, clockOrigin]
  );

  const openDetails = (panel, assetId) => setSelection({ panel, assetId });
  return (
    <main
      aria-label="운영 대시보드"
      className="fixed inset-x-0 top-[var(--header-h)] bottom-0 z-5 overflow-y-auto bg-[#0a1325] px-6 py-3 text-[#dce9f8] [scrollbar-width:thin] [scrollbar-color:#41658c_transparent] max-[560px]:px-3"
    >
      <div className="mx-auto grid w-full min-w-0 max-w-[1920px] gap-3">
        <ActiveAlarms
          alarms={snapshot.alarms}
          now={snapshot.now}
          onDetails={openDetails}
          onOpenNotifications={() => setNotificationsOpen(true)}
        />
        <ControlDashboardPanels data={snapshot} onDetails={openDetails} />
      </div>
      <ControlDashboardDetails
        selection={selection}
        data={snapshot}
        onClose={() => setSelection(null)}
      />
    </main>
  );
}
