import { useState } from 'react';
import { uiClass } from '../styles/interfaceStyles.js';
import ScenarioFacilitySidebar from '../features/dashboard/ScenarioFacilitySidebar.jsx';
import { facilityGroups, useFacilityEquipment } from '../features/dashboard/facilityEquipment.js';
import AssetModal from '../features/digital-twin/components/AssetModal.jsx';
import RackTerminalModal from '../features/digital-twin/components/RackTerminalModal.jsx';
import OperationsSidebar from '../features/digital-twin/components/OperationsSidebar.jsx';
import SceneControls from '../features/digital-twin/components/SceneControls.jsx';
import SceneViewport from '../features/digital-twin/components/SceneViewport.jsx';
import ControlTooltip from '../features/digital-twin/components/ControlTooltip.jsx';
import useDigitalTwinScene from '../features/digital-twin/useDigitalTwinScene.js';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';

export default function DigitalTwinPage({ admin = false }) {
  const rootRef = useDigitalTwinScene({ canControlScenarios: admin });
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const incidents = useDigitalTwinStore(state => state.incidents);
  const selectedAssetId = useDigitalTwinStore(state => state.selectedId);
  const activeFloor = useDigitalTwinStore(state => state.activeFloor);
  const activeZone = useDigitalTwinStore(state => state.activeZone);
  const [expandedFacilityId, setExpandedFacilityId] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const { assetStatuses, liveSummary, statusFilteredAssets } = useFacilityEquipment(
    assets,
    incidents,
    statusFilter
  );
  const selectedFacilityId =
    activeFloor ?? facilityGroups.find(group => group.zone === activeZone)?.id ?? 'all';
  const navigateScene = detail => {
    rootRef.current?.dispatchEvent(new CustomEvent('scene-navigation', { detail }));
  };

  return (
    <div ref={rootRef} className={uiClass('digital-twin-scene')}>
      <SceneViewport />
      <ScenarioFacilitySidebar
        id="equipment-explorer"
        layoutClassName="top-[var(--header-h)]! bottom-0! left-0 z-[19]! w-[320px] max-w-[52%] rounded-none! border-y-0! border-l-0! max-[480px]:[&_.scenario-status-filters]:grid max-[480px]:[&_.scenario-status-filters]:grid-cols-2 max-[480px]:[&_.scenario-status-filters]:px-3 max-[900px]:[&_nav]:pb-[86px] max-[480px]:[&_nav]:pb-[150px]"
        facilityGroups={facilityGroups}
        assetCatalog={statusFilteredAssets}
        summary={liveSummary}
        statusFilter={statusFilter}
        onStatusFilterChange={filter => {
          setStatusFilter(filter);
          setSearch('');
          setExpandedFacilityId(null);
        }}
        selectedAssetId={selectedAssetId}
        selectedFacilityId={selectedFacilityId}
        assetStatuses={assetStatuses}
        expandedFacilityId={expandedFacilityId}
        onExpandedFacilityChange={setExpandedFacilityId}
        search={search}
        onSearchChange={setSearch}
        overview={activeZone === 'overview'}
        onShowOverview={() => navigateScene({ zone: 'overview' })}
        onSelectAsset={(_, asset) => navigateScene({ assetId: asset.id })}
        onSelectFacility={facilityId =>
          navigateScene({ zone: facilityGroups.find(group => group.id === facilityId)?.zone })
        }
      />
      <OperationsSidebar open={false} />
      <SceneControls />
      <ControlTooltip rootRef={rootRef} />
      <AssetModal />
      <RackTerminalModal />
    </div>
  );
}
