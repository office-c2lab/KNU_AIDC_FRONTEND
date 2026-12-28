import { useEffect, useRef, useState } from 'react';
import { trackDropTargets } from './tabDropZone.js';

const DRAG_START = 6;
const DETACH_DISTANCE = 40;

// Drag a tab as in a browser: off its bar into a window of its own, or onto another terminal
// window. Mouse only: touch drags scroll the bar. onDetach(key, event) runs inside the
// release, while the browser still allows a pop-up; onMerge(key, drop) sends the tab over.
export function useTabDrag({ canDetach, onDetach, onMerge }) {
  const [drag, setDrag] = useState(null);
  const stopRef = useRef(null);
  useEffect(() => () => stopRef.current?.(), []);

  function onPointerDown(key, event) {
    if (event.button !== 0 || event.pointerType !== 'mouse') return;
    if (event.target.closest('.rack-terminal-tab-close')) return;
    stopRef.current?.();
    const element = event.currentTarget;
    const start = { x: event.clientX, y: event.clientY };
    let targets = null;

    const isOutside = ({ clientX, clientY }) => {
      const bar = element.closest('.rack-terminal-tabbar').getBoundingClientRect();
      return (
        clientX < 0 ||
        clientX > window.innerWidth ||
        clientY < bar.top - DETACH_DISTANCE ||
        clientY > bar.bottom + DETACH_DISTANCE
      );
    };
    // This window is in front, so another one only counts where this one does not cover it.
    const mergeTarget = ({ clientX, clientY }) => {
      const covered =
        clientX >= 0 &&
        clientX <= window.innerWidth &&
        clientY >= 0 &&
        clientY <= window.innerHeight;
      return covered ? undefined : targets.target();
    };
    // Listens on the window: a quick drag leaves the tab before its first move event.
    const listeners = new AbortController();
    const stop = () => {
      listeners.abort();
      targets?.end();
      stopRef.current = null;
      setDrag(null);
    };
    stopRef.current = stop;
    const listen = (type, listener) =>
      window.addEventListener(type, listener, { capture: true, signal: listeners.signal });

    listen('pointermove', move => {
      if (!move.buttons) return stop();
      if (!targets) {
        if (Math.hypot(move.clientX - start.x, move.clientY - start.y) < DRAG_START) return;
        targets = trackDropTargets();
        // Keeps the drag going outside the window; a plain click is never captured.
        element.setPointerCapture(move.pointerId);
      }
      targets.move(move.screenX, move.screenY);
      const outside = canDetach && isOutside(move);
      setDrag({ key, x: move.clientX, y: move.clientY, outside });
    });
    listen('pointerup', release => {
      const target = targets && mergeTarget(release);
      const detach = targets && !target && canDetach && isOutside(release);
      if (target) onMerge(key, tab => targets.drop(target, tab));
      stop();
      if (detach) onDetach(key, release);
    });
    listen('pointercancel', stop);
    listen('keydown', press => {
      if (!targets || press.key !== 'Escape') return;
      // Keeps the key from reaching the terminal.
      press.preventDefault();
      press.stopPropagation();
      stop();
    });
  }

  return { drag, onTabPointerDown: onPointerDown };
}
