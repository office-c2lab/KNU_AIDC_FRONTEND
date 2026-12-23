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
    return document.execCommand('copy');
  } finally {
    textarea.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export function enableTerminalSelectionCopy(terminal, onCopied) {
  const element = terminal.element;
  const document = element.ownerDocument;
  const view = document.defaultView;
  const screen = element.querySelector('.xterm-screen');
  let dragStart;
  let selectionChanged = false;
  let disposed = false;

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

  const handleMouseUp = async event => {
    if (event.button !== 0 || !dragStart) return;
    const { x, y } = dragStart;
    const distance = Math.hypot(event.clientX - x, event.clientY - y);
    const canCopy = terminal.modes.mouseTrackingMode === 'none' || selectionChanged;
    clearDrag();
    if (distance < 3 || !canCopy) return;

    const text = terminal.getSelection();
    if (!text) return;

    const clipboard = view.navigator.clipboard;
    let copied = false;
    try {
      if (clipboard?.writeText) {
        await clipboard.writeText(text);
        copied = true;
      }
    } catch {
      // Try the legacy copy command if the Clipboard API rejects the write.
    }
    if (disposed) return;
    if (!copied) {
      try {
        copied = copyWithTextarea(document, text);
      } catch {
        return;
      }
    }
    if (!copied) return;

    const bounds = screen.getBoundingClientRect();
    const inset = 18;
    onCopied({
      x: Math.max(bounds.left + inset, Math.min(bounds.right - inset, (x + event.clientX) / 2)),
      y: Math.max(bounds.top + inset, Math.min(bounds.bottom - inset, (y + event.clientY) / 2)),
    });
  };

  screen.addEventListener('mousedown', handleMouseDown, true);
  // xterm finishes updating the selection on the document's mouseup.
  view.addEventListener('mouseup', handleMouseUp);
  view.addEventListener('blur', clearDrag);

  return () => {
    disposed = true;
    selectionListener.dispose();
    screen.removeEventListener('mousedown', handleMouseDown, true);
    view.removeEventListener('mouseup', handleMouseUp);
    view.removeEventListener('blur', clearDrag);
  };
}
