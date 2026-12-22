import { useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { uiClass } from '../styles/interfaceStyles.js';
import EquipmentCatalog from '../features/dashboard/EquipmentCatalog.jsx';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
import { facilityGroups } from '../features/dashboard/facilityEquipment.js';
import { useTwinSidebar } from '../features/twin/twinSidebar.js';
import { builtInScenarios, trainingIncidentId } from '../features/scenario/scenarioCatalog.js';
import { adminPaths } from '../router/appPaths.js';
import { canRecoverUps } from '../features/scenario/upsRecovery.js';
import { useUpsRecoveryStore } from '../stores/upsRecoveryStore.js';
import {
  openRackTerminalById,
  rackHasTerminal,
} from '../features/digital-twin/openRackTerminalById.js';

const openUpsRecovery = upsId => useUpsRecoveryStore.getState().open(upsId);

// Room for the shared twin sidebar (320px, at most 52% wide) on the left.
const listMain = 'ml-[calc(min(320px,52vw)+22px)]! max-[760px]:ml-3! max-[760px]:pt-3!';

// Equipment architecture view of TwinLayout: a read-only catalog of every device.
// Devices in an active exercise link to their detail from the catalog.
export default function EquipmentListPage() {
  const incidents = useDigitalTwinStore(state => state.incidents);
  const assetCatalog = useDigitalTwinStore(state => state.assetCatalog);
  const { state } = useLocation();
  const [selectedFacilityId, setSelectedFacilityId] = useState(
    () => facilityGroups.find(group => group.id === state?.facilityId)?.id ?? 'all'
  );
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
  const incidentIds = new Set(incidents.map(incident => incident.id));
  const getAssetLink = asset => {
    const training = builtInScenarios.find(item =>
      incidentIds.has(trainingIncidentId(item, asset.id))
    );
    return training && admin ? `${adminPaths.scenario}/${training.id}` : null;
  };
  const getAssetPress = asset => {
    if (admin) return null;
    if (canRecoverUps(asset, incidentIds))
      return { onPress: () => openUpsRecovery(asset.id), label: 'UPS 점검' };
    return rackHasTerminal(asset) &&
      builtInScenarios.some(item => incidentIds.has(trainingIncidentId(item, asset.id)))
      ? { onPress: () => openRackTerminalById(asset.id), label: '터미널 열기' }
      : null;
  };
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
            getAssetLink={getAssetLink}
            getAssetPress={getAssetPress}
            browse
          />
        </div>
      </section>
    </main>
  );
}
