import { initDigitalTwin } from './runtime/createDigitalTwinRuntime.js';

// The equipment and floor models are built in code, which takes a while, so they are built
// once and kept in memory for the whole session. Previews, thumbnails and the campus view
// all share this library and never dispose it.
let library = null;

export function getModelLibrary() {
  library ??= initDigitalTwin(document.createElement('div'), { modelsOnly: true });
  return library;
}

// A copy of one equipment model to place in a scene. The copy shares geometry and materials
// with the cached model, so it is cheap; callers must not dispose those.
export function cloneEquipmentModel(id) {
  return getModelLibrary().models.get(id)?.clone(true) ?? null;
}

// Rendered catalog thumbnails (PNG data URLs) by equipment ID.
export const thumbnailCache = new Map();
