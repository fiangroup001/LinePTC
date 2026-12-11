/**
 * Client-side DevTools & source-inspection deterrent module.
 * Blocks F12, Ctrl+Shift+I/J/C (and Cmd+Opt+I/J/C on macOS), Ctrl+U, and contextmenu
 * without interfering with normal form inputs, copy/paste, or typing.
 */
export function initDevToolsGuard() {
  if (typeof window === 'undefined' || window.__ltDevToolsGuardActive) {
    return;
  }
  window.__ltDevToolsGuardActive = true;

  document.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  document.addEventListener('keydown', (event) => {
    const key = typeof event.key === 'string' ? event.key.toUpperCase() : '';
    const isCtrlOrMeta = Boolean(event.ctrlKey || event.metaKey);

    if (event.key === 'F12' || event.keyCode === 123) {
      event.preventDefault();
      event.stopPropagation();
      return false;
    }

    if (isCtrlOrMeta && event.shiftKey && (key === 'I' || key === 'J' || key === 'C')) {
      event.preventDefault();
      event.stopPropagation();
      return false;
    }

    if (event.metaKey && event.altKey && (key === 'I' || key === 'J' || key === 'C')) {
      event.preventDefault();
      event.stopPropagation();
      return false;
    }

    if (isCtrlOrMeta && !event.shiftKey && !event.altKey && key === 'U') {
      event.preventDefault();
      event.stopPropagation();
      return false;
    }

    return true;
  });
}
