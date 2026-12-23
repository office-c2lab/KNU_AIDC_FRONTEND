const WIDTH = 1100;
const HEIGHT = 720;
// Each rack's window sits a little lower right than the previous rack's.
const CASCADE = 28;

// Opens a rack's terminal window for the requested purpose, or brings that rack's window to
// the front so its sessions keep running. Call it straight from a click handler,
// never after an await: browsers only allow pop-ups during the click itself.
export function openTerminalWindow(rackId, order = 0, purpose) {
  const shift = (order % 6) * CASCADE;
  const left = Math.round(window.screenX + Math.max(0, (window.outerWidth - WIDTH) / 2) + shift);
  const top = Math.round(window.screenY + Math.max(0, (window.outerHeight - HEIGHT) / 2) + shift);
  // An empty address finds the rack's window without reloading it.
  const popup = window.open(
    '',
    `knu-aidc-terminal-${rackId}${purpose ? `-${purpose}` : ''}`,
    `popup=yes,width=${WIDTH},height=${HEIGHT},left=${left},top=${top}`
  );
  if (!popup) return false;
  let fresh = true;
  try {
    fresh = popup.location.href === 'about:blank';
  } catch {
    // Not readable: treat it as a window that still has to load the page.
  }
  if (fresh) {
    const parameters = new URLSearchParams({ rack: rackId });
    if (purpose) parameters.set('purpose', purpose);
    popup.location.href = `/terminal?${parameters}`;
  }
  popup.focus();
  return true;
}
