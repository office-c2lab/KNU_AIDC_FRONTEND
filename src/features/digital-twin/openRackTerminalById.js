import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';
import { openTerminalWindow } from './terminalWindow.js';

// Server and GPU racks carry a KVM console, so they can open the SSH terminal.
const TERMINAL_RACK_TYPES = new Set(['SERVER RACK', 'GPU SERVER RACK']);

export const rackHasTerminal = asset => TERMINAL_RACK_TYPES.has(asset?.type);

// Opens a rack's own KVM terminal window by asset ID; reads the asset list at call time.
export function openRackTerminalById(rackId) {
  const racks = useDigitalTwinStore.getState().assetCatalog.filter(rackHasTerminal);
  const order = racks.findIndex(item => item.id === rackId);
  if (order < 0) return;
  if (!openTerminalWindow(rackId, order))
    window.alert('팝업이 차단되어 터미널 창을 열지 못했습니다. 이 사이트의 팝업을 허용해 주세요.');
}
