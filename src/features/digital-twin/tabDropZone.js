// Lets terminal windows find each other while a tab is dragged. The dragging window
// announces the pointer's screen position; a window whose top strip lies under it answers.
const CHANNEL = 'knu-aidc-terminal-tabs';
const windowId = Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-');

// From the top of the window, title bar included, to just below the tab bar. The window's
// size on screen against its size in CSS pixels gives the browser zoom.
export function isInDropZone({ x, y }, frame, barBottom) {
  const zoom = frame.outerWidth / frame.innerWidth;
  const bottom = frame.screenY + frame.outerHeight - (frame.innerHeight - barBottom) * zoom;
  return (
    x >= frame.screenX &&
    x <= frame.screenX + frame.outerWidth &&
    y >= frame.screenY &&
    y <= bottom + 12
  );
}

// Dragging side. target() is the window under the pointer; of overlapping ones, the last used.
export function trackDropTargets() {
  const channel = new BroadcastChannel(CHANNEL);
  const targets = new Map();
  channel.onmessage = ({ data }) => {
    if (data.type !== 'answer' || data.to !== windowId) return;
    if (data.over) targets.set(data.from, data.focusedAt);
    else targets.delete(data.from);
  };
  const post = message => channel.postMessage({ ...message, from: windowId });
  return {
    move: (x, y) => post({ type: 'drag', x, y }),
    target: () => [...targets].sort((a, b) => b[1] - a[1])[0]?.[0],
    drop: (to, tab) => post({ type: 'drop', to, tab }),
    end() {
      post({ type: 'end' });
      channel.close();
    },
  };
}

// Receiving side. getBar returns the tab bar; onOver(true/false) marks it as the drop place.
export function acceptDroppedTabs(getBar, onOver, onDrop) {
  const channel = new BroadcastChannel(CHANNEL);
  let focusedAt = Date.now();
  let over = false;
  const setOver = next => {
    if (next !== over) onOver(next);
    over = next;
  };
  const onFocus = () => (focusedAt = Date.now());
  window.addEventListener('focus', onFocus);
  channel.onmessage = ({ data }) => {
    if (data.from === windowId) return;
    if (data.type === 'drag') {
      const bar = getBar();
      const next =
        Boolean(bar) &&
        document.visibilityState === 'visible' &&
        isInDropZone(data, window, bar.getBoundingClientRect().bottom);
      if (next || over) {
        channel.postMessage({
          type: 'answer',
          from: windowId,
          to: data.from,
          over: next,
          focusedAt,
        });
      }
      setOver(next);
    } else if (data.type === 'end') {
      setOver(false);
    } else if (data.type === 'drop' && data.to === windowId) {
      setOver(false);
      onDrop(data.tab);
    }
  };
  return () => {
    window.removeEventListener('focus', onFocus);
    channel.close();
  };
}
