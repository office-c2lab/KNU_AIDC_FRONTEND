import { createContext, useContext, useLayoutEffect } from 'react';

// Shared by TwinLayout with both twin views: the 3D view, which the layout keeps mounted,
// and the list view, which comes through the Outlet.
export const TwinSidebarContext = createContext(null);

// A view inside TwinLayout tells the shared sidebar what is selected and what its
// clicks do. Handlers are read through a ref so a new closure each render is fine;
// only a change in the selection itself re-renders the sidebar. A hidden view
// (active = false) leaves the sidebar to the visible one.
export function useTwinSidebar({ selection, handlers, active = true }) {
  const { setSelection, handlersRef, ...shared } = useContext(TwinSidebarContext);
  const { selectedAssetId = null, selectedFacilityId = 'all', overview = false } = selection;
  useLayoutEffect(() => {
    if (active) handlersRef.current = handlers;
  });
  useLayoutEffect(() => {
    if (!active) return;
    setSelection(current =>
      current.selectedAssetId === selectedAssetId &&
      current.selectedFacilityId === selectedFacilityId &&
      current.overview === overview
        ? current
        : { selectedAssetId, selectedFacilityId, overview }
    );
  }, [active, setSelection, selectedAssetId, selectedFacilityId, overview]);
  return shared;
}
