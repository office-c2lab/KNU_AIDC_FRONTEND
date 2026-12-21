import { uiClass } from '../styles/interfaceStyles.js';
import AssetModal from '../features/digital-twin/components/AssetModal.jsx';
import RackTerminalModal from '../features/digital-twin/components/RackTerminalModal.jsx';
import OperationsSidebar from '../features/digital-twin/components/OperationsSidebar.jsx';
import SceneControls from '../features/digital-twin/components/SceneControls.jsx';
import SceneViewport from '../features/digital-twin/components/SceneViewport.jsx';
import EquipmentExplorer from '../features/digital-twin/components/EquipmentExplorer.jsx';
import ControlTooltip from '../features/digital-twin/components/ControlTooltip.jsx';
import useDigitalTwinScene from '../features/digital-twin/useDigitalTwinScene.js';
export default function DigitalTwinPage() {
  const rootRef = useDigitalTwinScene();
  return (
    <div ref={rootRef} className={uiClass('digital-twin-scene [--equipment-explorer-width:320px]')}>
      <SceneViewport />
      <EquipmentExplorer />
      <OperationsSidebar open={false} />
      <SceneControls />
      <ControlTooltip rootRef={rootRef} />
      <AssetModal />
      <RackTerminalModal />
    </div>
  );
}
