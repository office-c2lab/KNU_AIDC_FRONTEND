import { useEffect, useLayoutEffect, useRef } from 'react';
import SelectedAssetPopup from '../digital-twin/components/SelectedAssetPopup.jsx';

const GAP = 12;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// Sets the popup beside its card, inside the scrolling catalog so both move together.
function placePopup(container, popup, assetId) {
  const card = container.querySelector(`[data-asset-id="${CSS.escape(assetId)}"]`);
  popup.style.visibility = card ? 'visible' : 'hidden';
  if (!card) return;

  // Rectangles are in screen pixels; styles are in the scaled interface's own pixels.
  const box = container.getBoundingClientRect();
  const rect = card.getBoundingClientRect();
  const scale = box.width / container.offsetWidth || 1;
  const cardLeft = (rect.left - box.left) / scale;
  const cardRight = (rect.right - box.left) / scale;
  const cardTop = (rect.top - box.top) / scale + container.scrollTop;
  const cardBottom = (rect.bottom - box.top) / scale + container.scrollTop;
  const { offsetWidth: width, offsetHeight: height } = popup;
  const maxLeft = container.clientWidth - width - GAP;

  let left = cardRight + GAP;
  let top = cardTop;
  if (left > maxLeft) left = cardLeft - GAP - width;
  if (left < GAP) {
    // No room on either side: below the card.
    left = clamp(cardLeft, GAP, Math.max(GAP, maxLeft));
    top = cardBottom + GAP;
  } else {
    const viewTop = container.scrollTop + GAP;
    const viewBottom = container.scrollTop + container.clientHeight - GAP;
    const inView = cardBottom > viewTop && cardTop < viewBottom;
    if (inView) top = clamp(cardTop, viewTop, Math.max(viewTop, viewBottom - height));
  }
  popup.style.left = `${left}px`;
  popup.style.top = `${top}px`;
}

// The 3D view's summary card, opened from the equipment catalog.
export default function CatalogAssetPopup({ admin, assetId, containerRef, onClose }) {
  const popupRef = useRef(null);

  // Every render of the page may move or hide the card: search, filters, a new facility.
  useLayoutEffect(() => {
    if (assetId) placePopup(containerRef.current, popupRef.current, assetId);
  });

  useEffect(() => {
    if (!assetId) return;
    const container = containerRef.current;
    placePopup(container, popupRef.current, assetId);
    // Scrolls whichever box scrolls: the catalog, or the whole page on phones.
    popupRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const observer = new ResizeObserver(() => placePopup(container, popupRef.current, assetId));
    observer.observe(container);
    return () => observer.disconnect();
  }, [assetId, containerRef]);

  if (!assetId) return null;
  return (
    <SelectedAssetPopup
      id="catalog-asset-popup"
      ref={popupRef}
      admin={admin}
      assetId={assetId}
      onClose={onClose}
    />
  );
}
