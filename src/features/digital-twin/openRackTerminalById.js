import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';
import { openTerminalWindow } from './terminalWindow.js';

// Server and GPU racks carry a KVM console, so they can open the SSH terminal.
const TERMINAL_RACK_TYPES = new Set(['SERVER RACK', 'GPU SERVER RACK']);

export const rackHasTerminal = asset => TERMINAL_RACK_TYPES.has(asset?.type);

// Opens a rack in the terminal window, or its firewall settings, by asset ID; reads the asset list at call time.
export function openRackTerminalById(rackId, { purpose } = {}) {
  const { assetCatalog } = useDigitalTwinStore.getState();
  const racks = assetCatalog.filter(rackHasTerminal);
  const order = racks.findIndex(item => item.id === rackId);
  if (order < 0) return;
  if (!openTerminalWindow(rackId, order, purpose)) {
    const title = purpose === 'firewall' ? '방화벽 설정' : '터미널';
    window.alert(
      `팝업이 차단되어 ${title} 창을 열지 못했습니다. 이 사이트의 팝업을 허용해 주세요.`
    );
  }
}
