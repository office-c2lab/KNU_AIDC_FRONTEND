import { useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import ScenarioFacilitySidebar from '../features/dashboard/ScenarioFacilitySidebar.jsx';
import { facilityGroups, useFacilityEquipment } from '../features/dashboard/facilityEquipment.js';
import TwinViewSwitch from '../features/twin/TwinViewSwitch.jsx';
import { TwinSidebarContext } from '../features/twin/twinSidebar.js';
import DigitalTwinPage from '../pages/DigitalTwinPage.jsx';
import RackTerminalModal from '../features/digital-twin/components/RackTerminalModal.jsx';
import UpsRecoveryModal from '../features/digital-twin/components/UpsRecoveryModal.jsx';
import { adminPaths, studentPaths } from '../router/appPaths.js';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
const sidebarLayout =
  'top-[var(--header-h)]! bottom-0! left-0 z-[19]! w-[320px] max-w-[52%] rounded-none! border-y-0! border-l-0!';
// The 3D view keeps the sidebar over the scene; its dock sits under the sidebar's end.
const sceneSidebar = `${sidebarLayout} max-[900px]:[&_nav]:pb-[86px] max-[480px]:[&_nav]:pb-[150px]`;
// The list view scrolls, so on phones the sidebar joins the page flow above the list.
const listSidebar = `${sidebarLayout} max-[760px]:relative! max-[760px]:top-auto! max-[760px]:bottom-auto! max-[760px]:mx-3 max-[760px]:mt-[calc(var(--header-h)+12px)] max-[760px]:max-h-[420px] max-[760px]:w-auto! max-[760px]:max-w-none! max-[760px]:border!`;

// One sidebar for both twin views; the active view supplies selection and click handling.
export default function TwinLayout({ admin = false }) {
  const paths = admin ? adminPaths : studentPaths;
  const { pathname } = useLocation();
  const sceneActive = (pathname.replace(/\/+$/, '') || '/') === paths.twin;
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const incidents = useDigitalTwinStore(state => state.incidents);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedFacilityId, setExpandedFacilityId] = useState(null);
  const [selection, setSelection] = useState({
    selectedAssetId: null,
    selectedFacilityId: 'all',
    overview: true,
  });
  const handlersRef = useRef({});
  const equipment = useFacilityEquipment(assets, incidents, statusFilter);
  // The 3D view is built the first time it is shown, then kept: other views only pause
  // it, so switching back is instant and keeps the camera where it was.
  const [sceneShown, setSceneShown] = useState(sceneActive);
  if (sceneActive && !sceneShown) setSceneShown(true);
  const context = {
    admin,
    setSelection,
    handlersRef,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    expandedFacilityId,
    setExpandedFacilityId,
    ...equipment,
  };

  return (
    <TwinSidebarContext.Provider value={context}>
      <ScenarioFacilitySidebar
        id="equipment-explorer"
        header={<TwinViewSwitch paths={paths} />}
        layoutClassName={sceneActive ? sceneSidebar : listSidebar}
        facilityGroups={facilityGroups}
        assetCatalog={equipment.statusFilteredAssets}
        summary={equipment.liveSummary}
        statusFilter={statusFilter}
        onStatusFilterChange={status => {
          setStatusFilter(status);
          setSearch('');
          setExpandedFacilityId(null);
          handlersRef.current.onStatusFilterChange?.(status);
        }}
        selectedAssetId={selection.selectedAssetId}
        selectedFacilityId={selection.selectedFacilityId}
        assetStatuses={equipment.assetStatuses}
        expandedFacilityId={expandedFacilityId}
        onExpandedFacilityChange={setExpandedFacilityId}
        search={search}
        onSearchChange={setSearch}
        overview={selection.overview}
        onShowOverview={(...args) => handlersRef.current.onShowOverview?.(...args)}
        onSelectAsset={(...args) => handlersRef.current.onSelectAsset?.(...args)}
        onSelectFacility={(...args) => handlersRef.current.onSelectFacility?.(...args)}
      />
      {sceneShown && <DigitalTwinPage active={sceneActive} />}
      <Outlet />
      {/* Opened from the trainee's alert popup or fault cards. */}
      <RackTerminalModal />
      {!admin && <UpsRecoveryModal />}
    </TwinSidebarContext.Provider>
  );
}
