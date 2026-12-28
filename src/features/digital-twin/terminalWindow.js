const WIDTH = 1100;
const HEIGHT = 720;
// Each firewall window sits a little lower right, so it does not hide the terminal window.
const CASCADE = 28;
const OPEN_RACK = 'knu-aidc-open-rack-terminal';
const READY = 'knuAidcTerminalReady';

// Hands a rack to the open terminal window, waiting briefly if its page is still loading.
function sendRack(popup, rackId, attempts = 25) {
  if (popup.closed) return;
  if (popup[READY]) popup.postMessage({ type: OPEN_RACK, rackId }, window.location.origin);
  else if (attempts) setTimeout(() => sendRack(popup, rackId, attempts - 1), 200);
}

// Terminals of every rack share one window as tabs; each rack's firewall has its own window.
// An open window comes to the front without reloading, so its sessions keep running.
// Call it straight from a click handler, never after an await: browsers only allow pop-ups
// during the click itself.
export function openTerminalWindow(rackId, order = 0, purpose) {
  const shift = purpose ? (order + 1) * CASCADE : 0;
  const left = Math.round(window.screenX + Math.max(0, (window.outerWidth - WIDTH) / 2) + shift);
  const top = Math.round(window.screenY + Math.max(0, (window.outerHeight - HEIGHT) / 2) + shift);
  // An empty address finds the window without reloading it.
  const popup = window.open(
    '',
    purpose ? `knu-aidc-terminal-${rackId}-${purpose}` : 'knu-aidc-terminal',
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
  } else if (!purpose) {
    sendRack(popup, rackId);
  }
  popup.focus();
  return true;
}

// Moves a running session into a window of its own at the pointer. Same pop-up rule as above.
export function openDetachedTerminal({ rackId, sessionId, number }, screenX, screenY) {
  const parameters = new URLSearchParams({ rack: rackId, number, session: sessionId });
  return Boolean(
    window.open(
      `/terminal?${parameters}`,
      `knu-aidc-terminal-${sessionId}`,
      `popup=yes,width=${WIDTH},height=${HEIGHT},left=${Math.round(screenX - 90)},top=${Math.round(screenY - 20)}`
    )
  );
}

// Terminal window side: calls back with each rack opened from the digital twin.
export function listenForRacks(onRack) {
  const receive = event => {
    if (event.origin === window.location.origin && event.data?.type === OPEN_RACK) {
      onRack(event.data.rackId);
    }
  };
  window.addEventListener('message', receive);
  window[READY] = true;
  return () => {
    window[READY] = false;
    window.removeEventListener('message', receive);
  };
}
