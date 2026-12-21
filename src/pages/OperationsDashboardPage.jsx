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
