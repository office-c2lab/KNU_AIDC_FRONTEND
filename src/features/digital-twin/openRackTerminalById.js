import { useDigitalTwinStore } from '../../stores/digitalTwinStore.js';

// Server and GPU racks carry a KVM console, so they can open the SSH terminal.
const TERMINAL_RACK_TYPES = new Set(['SERVER RACK', 'GPU SERVER RACK']);

export const rackHasTerminal = asset => TERMINAL_RACK_TYPES.has(asset?.type);

// Opens a rack's KVM terminal by asset ID; reads the asset list at call time.
export function openRackTerminalById(rackId) {
  const state = useDigitalTwinStore.getState();
  const rack = state.assetCatalog.find(item => item.id === rackId);
  if (rackHasTerminal(rack)) state.openRackTerminal(rack);
}
