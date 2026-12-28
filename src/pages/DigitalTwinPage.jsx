import { uiClass } from '../styles/interfaceStyles.js';
import { facilityGroups } from '../features/dashboard/facilityEquipment.js';
import OperationsOverview from '../features/digital-twin/components/OperationsOverview.jsx';
import OperationsSidebar from '../features/digital-twin/components/OperationsSidebar.jsx';
import SceneControls from '../features/digital-twin/components/SceneControls.jsx';
import SceneViewport from '../features/digital-twin/components/SceneViewport.jsx';
import ControlTooltip from '../features/digital-twin/components/ControlTooltip.jsx';
import useDigitalTwinScene from '../features/digital-twin/useDigitalTwinScene.js';
import { useTwinSidebar } from '../features/twin/twinSidebar.js';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';

// 3D view of TwinLayout. The shared sidebar moves the camera; the scene's own selection
// (clicks in 3D) flows back to the sidebar through the store. While the list view is open
// the layout keeps this mounted but inactive: hidden, and the scene stops rendering.
export default function DigitalTwinPage({ active = true }) {
  const selectedAssetId = useDigitalTwinStore(state => state.selectedId);
  const activeFloor = useDigitalTwinStore(state => state.activeFloor);
  const activeZone = useDigitalTwinStore(state => state.activeZone);
  const navigateScene = detail => {
    rootRef.current?.dispatchEvent(new CustomEvent('scene-navigation', { detail }));
  };
  const { admin } = useTwinSidebar({
    active,
    selection: {
      selectedAssetId,
      selectedFacilityId:
        activeFloor ?? facilityGroups.find(group => group.zone === activeZone)?.id ?? 'all',
      overview: activeZone === 'overview',
    },
    handlers: {
      onShowOverview: () => navigateScene({ zone: 'overview' }),
      onSelectAsset: (_, asset) => navigateScene({ assetId: asset.id }),
      onSelectFacility: facilityId =>
        navigateScene({ zone: facilityGroups.find(group => group.id === facilityId)?.zone }),
    },
  });
  const rootRef = useDigitalTwinScene({ canControlScenarios: admin, paused: !active });

  return (
    <div
      ref={rootRef}
      // Hide the entire scene, including overlays whose visibility is set by the renderer.
      className={uiClass(`digital-twin-scene${active ? '' : ' opacity-0 pointer-events-none'}`)}
      aria-hidden={!active}
      inert={!active}
    >
      <SceneViewport admin={admin} />
      <OperationsSidebar open={false} />
      {active && <OperationsOverview />}
      <SceneControls />
      <ControlTooltip rootRef={rootRef} />
    </div>
  );
}
