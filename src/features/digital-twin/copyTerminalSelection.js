function copyWithTextarea(document, text) {
  const previousFocus = document.activeElement;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.readOnly = true;
  textarea.tabIndex = -1;
  textarea.style.cssText = 'position: fixed; top: 0; left: 0; opacity: 0; pointer-events: none;';
  document.body.append(textarea);

  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    document.execCommand('copy');
  } finally {
    textarea.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export function enableTerminalSelectionCopy(terminal) {
  const element = terminal.element;
  const document = element.ownerDocument;
  const view = document.defaultView;
  const screen = element.querySelector('.xterm-screen');
  let dragStart;
  let selectionChanged = false;

  const selectionListener = terminal.onSelectionChange(() => {
    if (dragStart) selectionChanged = true;
  });

  const clearDrag = () => {
    dragStart = undefined;
    selectionChanged = false;
  };

  const handleMouseDown = event => {
    if (event.button !== 0) return;
    dragStart = { x: event.clientX, y: event.clientY };
    selectionChanged = false;
  };

  const handleMouseUp = event => {
    if (event.button !== 0 || !dragStart) return;
    const distance = Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y);
    const canCopy = terminal.modes.mouseTrackingMode === 'none' || selectionChanged;
    clearDrag();
    if (distance < 3 || !canCopy) return;

    const text = terminal.getSelection();
    if (!text) return;

    const clipboard = view.navigator.clipboard;
    if (clipboard?.writeText) {
      clipboard.writeText(text).catch(() => copyWithTextarea(document, text));
    } else {
      copyWithTextarea(document, text);
    }
  };

  screen.addEventListener('mousedown', handleMouseDown, true);
  // xterm finishes updating the selection on the document's mouseup.
  view.addEventListener('mouseup', handleMouseUp);
  view.addEventListener('blur', clearDrag);

  return () => {
    selectionListener.dispose();
    screen.removeEventListener('mousedown', handleMouseDown, true);
    view.removeEventListener('mouseup', handleMouseUp);
    view.removeEventListener('blur', clearDrag);
  };
}
