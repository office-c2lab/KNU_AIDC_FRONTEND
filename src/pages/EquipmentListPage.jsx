import { useMemo, useRef, useState } from 'react';
import { uiClass } from '../styles/interfaceStyles.js';
import EquipmentCatalog from '../features/dashboard/EquipmentCatalog.jsx';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
import { facilityGroups } from '../features/dashboard/facilityEquipment.js';
import { useTwinSidebar } from '../features/twin/twinSidebar.js';

// Room for the shared twin sidebar (320px, at most 52% wide) on the left.
const listMain = 'ml-[calc(min(320px,52vw)+22px)]! max-[760px]:ml-3! max-[760px]:pt-3!';

// Equipment architecture view of TwinLayout: a read-only catalog of every device.
// Device detail now lives in the trainee's scenario detail, so the cards are not clickable.
export default function EquipmentListPage() {
  const incidents = useDigitalTwinStore(state => state.incidents);
  const assetCatalog = useDigitalTwinStore(state => state.assetCatalog);
  const [selectedFacilityId, setSelectedFacilityId] = useState('all');
  const [highlightedAssetId, setHighlightedAssetId] = useState(null);
  const overview = selectedFacilityId === 'all';
  const selectedFacility = facilityGroups.find(group => group.id === selectedFacilityId);
  const workspaceRef = useRef(null);
  const scrollToTop = () => requestAnimationFrame(() => workspaceRef.current?.scrollTo({ top: 0 }));
  const shownGroups = useMemo(
    () =>
      overview ? facilityGroups : facilityGroups.filter(group => group.id === selectedFacilityId),
    [overview, selectedFacilityId]
  );
  const { search, setSearch, statusFilter, setExpandedFacilityId, statusFilteredAssets } =
    useTwinSidebar({
      selection: { selectedAssetId: highlightedAssetId, selectedFacilityId, overview },
      handlers: {
        onStatusFilterChange: () => {
          setSelectedFacilityId('all');
          setHighlightedAssetId(null);
          scrollToTop();
        },
        onShowOverview: () => {
          setSelectedFacilityId('all');
          setHighlightedAssetId(null);
          scrollToTop();
        },
        onSelectFacility: facilityId => {
          setSelectedFacilityId(facilityId);
          setHighlightedAssetId(null);
          scrollToTop();
        },
        // Picking a device in the sidebar shows its card in its facility.
        onSelectAsset: (facilityId, asset) => {
          setSelectedFacilityId(facilityId);
          setExpandedFacilityId(facilityId);
          setSearch('');
          setHighlightedAssetId(asset.id);
          requestAnimationFrame(() =>
            workspaceRef.current
              ?.querySelector(`[data-asset-id="${CSS.escape(asset.id)}"]`)
              ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
          );
        },
      },
    });
  return (
    <main className={uiClass(`dashboard-main ${listMain}`)}>
      <section
        className={uiClass(
          'scenario-workspace flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
        )}
        aria-label={`${overview ? '전체 층 및 시설별' : selectedFacility?.name} 설비`}
      >
        <div className={uiClass('scenario-workspace-scroll')} ref={workspaceRef}>
          <EquipmentCatalog
            facilityGroups={shownGroups}
            title={overview ? '전체 설비' : `${selectedFacility?.name} 설비`}
            assets={assetCatalog}
            visibleAssets={statusFilteredAssets}
            statusFilter={statusFilter}
            incidents={incidents}
            search={search}
            highlightedAssetId={highlightedAssetId}
            browse
          />
        </div>
      </section>
    </main>
  );
}
