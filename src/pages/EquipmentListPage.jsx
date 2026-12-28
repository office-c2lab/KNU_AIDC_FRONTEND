import { useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { uiClass } from '../styles/interfaceStyles.js';
import EquipmentCatalog from '../features/dashboard/EquipmentCatalog.jsx';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
import { facilityGroups } from '../features/dashboard/facilityEquipment.js';
import { useTwinSidebar } from '../features/twin/twinSidebar.js';
import CatalogAssetPopup from '../features/dashboard/CatalogAssetPopup.jsx';

// Room for the shared twin sidebar (320px, at most 52% wide) on the left.
const listMain = 'ml-[calc(min(320px,52vw)+22px)]! max-[760px]:ml-3! max-[760px]:pt-3!';

// Equipment architecture page: a catalog of every device. Picking one, here or in the
// sidebar, opens the same summary card as in the 3D view.
export default function EquipmentListPage() {
  const incidents = useDigitalTwinStore(state => state.incidents);
  const assetCatalog = useDigitalTwinStore(state => state.assetCatalog);
  const { state } = useLocation();
  const [selectedFacilityId, setSelectedFacilityId] = useState(
    () => facilityGroups.find(group => group.id === state?.facilityId)?.id ?? 'all'
  );
  const [highlightedAssetId, setHighlightedAssetId] = useState(null);
  const closePopup = () => setHighlightedAssetId(null);
  const overview = selectedFacilityId === 'all';
  const selectedFacility = facilityGroups.find(group => group.id === selectedFacilityId);
  const workspaceRef = useRef(null);
  const scrollToTop = () => requestAnimationFrame(() => workspaceRef.current?.scrollTo({ top: 0 }));
  const shownGroups = useMemo(
    () =>
      overview ? facilityGroups : facilityGroups.filter(group => group.id === selectedFacilityId),
    [overview, selectedFacilityId]
  );
  const { admin, search, setSearch, statusFilter, setExpandedFacilityId, statusFilteredAssets } =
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
        onSelectAsset: (facilityId, asset) => {
          setSelectedFacilityId(facilityId);
          setExpandedFacilityId(facilityId);
          setSearch('');
          setHighlightedAssetId(asset.id);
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
        <div
          className={uiClass('scenario-workspace-scroll relative')}
          ref={workspaceRef}
          onClick={event => {
            if (!event.target.closest('[data-asset-id], .selected-asset-popup')) closePopup();
          }}
          onKeyDown={event => {
            if (event.key === 'Escape') closePopup();
          }}
        >
          <EquipmentCatalog
            facilityGroups={shownGroups}
            title={overview ? '전체 설비' : `${selectedFacility?.name} 설비`}
            assets={assetCatalog}
            visibleAssets={statusFilteredAssets}
            statusFilter={statusFilter}
            showScenarioProgress={admin}
            showIpAddress={!admin}
            incidents={incidents}
            search={search}
            highlightedAssetId={highlightedAssetId}
            onSelectAsset={(_, asset) =>
              setHighlightedAssetId(current => (current === asset.id ? null : asset.id))
            }
          />
          <CatalogAssetPopup
            admin={admin}
            assetId={highlightedAssetId}
            containerRef={workspaceRef}
            onClose={closePopup}
          />
        </div>
      </section>
    </main>
  );
}
