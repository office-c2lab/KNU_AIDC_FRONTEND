import { uiClass } from '../../../styles/interfaceStyles.js';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus, TerminalSquare, X } from 'lucide-react';
import { MAX_TERMINAL_TABS, useDigitalTwinStore } from '../../../stores/digitalTwinStore.js';
import { connectSshTerminal } from '../connectSshTerminal.js';
import '@xterm/xterm/css/xterm.css';
import { assetDisplayId } from '../scene/config/assetCatalog.js';
import './RackTerminalModal.css';

const statusText = {
  connecting: '접속 중',
  connected: '연결됨',
  closed: '연결 종료',
  error: '연결 실패',
};
const tabLabel = tab => `${assetDisplayId(tab.rackId)} (${tab.number})`;

// Size the terminal to its box so only xterm's own scrollback scrolls, not the modal.
// The cell size comes from xterm's renderer; there is no fit addon in this project.
function fitTerminal(terminal, host) {
  const cell = terminal._core?._renderService?.dimensions?.css?.cell;
  // Hidden tabs have no size; they are fitted again when shown.
  if (!cell?.width || !cell?.height || !host.clientWidth) return;
  const style = getComputedStyle(host);
  const width = host.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const height = host.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  // Leave room for xterm's vertical scrollbar.
  const cols = Math.max(20, Math.floor((width - 14) / cell.width));
  const rows = Math.max(5, Math.floor(height / cell.height));
  if (cols !== terminal.cols || rows !== terminal.rows) terminal.resize(cols, rows);
}

// One SSH session. It stays mounted while other tabs are shown, so it keeps running.
function TerminalPane({ tab, active, controls, onStatus }) {
  const hostRef = useRef(null);
  useEffect(() => {
    let cancelled = false;
    let terminal;
    let session;
    let observer;
    const registry = controls.current;
    import('@xterm/xterm')
      .then(({ Terminal }) => {
        if (cancelled || !hostRef.current) return;
        terminal = new Terminal({
          cols: 80,
          rows: 24,
          disableStdin: true,
          cursorBlink: false,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
          fontSize: 14,
          lineHeight: 1.4,
          scrollback: 1000,
          theme: { background: '#070e19', foreground: '#d4e7f5', cursor: '#79d7be' },
        });
        const host = hostRef.current;
        terminal.open(host);
        fitTerminal(terminal, host);
        observer = new ResizeObserver(() => fitTerminal(terminal, host));
        observer.observe(host);
        terminal.writeln('\x1b[1;36mKNU AIDC / RACK CONSOLE\x1b[0m');
        terminal.writeln(`Rack   : ${assetDisplayId(tab.rackId)}`);
        terminal.writeln('');
        const connect = () => {
          if (session) return;
          session = connectSshTerminal(terminal, next => {
            if (next === 'closed' || next === 'error') session = null;
            onStatus(tab.key, next);
          });
        };
        registry[tab.key] = {
          connect,
          disconnect: () => session?.disconnect(),
          focus: () => terminal.focus(),
        };
        connect();
      })
      .catch(() => {
        if (!cancelled) onStatus(tab.key, 'error', true);
      });
    return () => {
      cancelled = true;
      delete registry[tab.key];
      observer?.disconnect();
      session?.dispose();
      terminal?.dispose();
    };
    // A tab is one session for its whole life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab.key]);
  return (
    <div
      className={uiClass('rack-terminal-body')}
      ref={hostRef}
      hidden={!active}
      role="tabpanel"
      id={`terminal-panel-${tab.key}`}
      aria-labelledby={`terminal-tab-${tab.key}`}
      aria-label={`${tabLabel(tab)} 터미널 화면`}
    />
  );
}

export default function RackTerminalModal() {
  const tabs = useDigitalTwinStore(state => state.terminalTabs);
  const activeKey = useDigitalTwinStore(state => state.activeTerminalKey);
  const minimized = useDigitalTwinStore(state => state.terminalMinimized);
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const { selectTerminalTab, closeTerminalTab, closeRackTerminal, addTerminalTab } =
    useDigitalTwinStore.getState();
  const setMinimized = useDigitalTwinStore(state => state.setTerminalMinimized);
  const [statuses, setStatuses] = useState({});
  const controls = useRef({});
  const windowRef = useRef(null);
  const active = tabs.find(tab => tab.key === activeKey) ?? tabs[0];
  const open = tabs.length > 0 && !minimized;

  useEffect(() => () => closeRackTerminal(), [closeRackTerminal]);
  // Bring the shown session under the keyboard, and return focus when the window hides.
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    return () => previous?.isConnected && previous.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    if (open && active) {
      const id = setTimeout(() => controls.current[active.key]?.focus(), 0);
      return () => clearTimeout(id);
    }
  }, [open, active]);

  if (!tabs.length) return null;
  const onStatus = (key, status, loadError = false) =>
    setStatuses(current => ({ ...current, [key]: { status, loadError } }));
  const activeStatus = statuses[active.key] ?? { status: 'connecting' };
  const rack = assets.find(item => item.id === active.rackId);
  const full = tabs.length >= MAX_TERMINAL_TABS;

  const handleKeyDown = event => {
    event.stopPropagation();
    if (event.key === 'Escape' && !event.target.closest?.('.xterm')) {
      event.preventDefault();
      setMinimized(true);
    }
    if (event.key === 'Tab' && !event.target.closest?.('.xterm')) {
      const focusable = [...windowRef.current.querySelectorAll('button:not(:disabled)')];
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  };

  // Rendered at the app root (which carries the font and UI scale), so the twin sidebar
  // and header cannot sit on top of it. Minimized, the sessions keep running underneath.
  return createPortal(
    <>
      <div className={uiClass('rack-terminal-overlay')} hidden={!open} onKeyDown={handleKeyDown}>
        <div
          className={uiClass('rack-terminal-backdrop cursor-pointer')}
          onClick={() => setMinimized(true)}
        />
        <section
          ref={windowRef}
          className={uiClass('rack-terminal-window')}
          role="dialog"
          aria-modal="true"
          aria-labelledby="rack-terminal-title"
        >
          <header className={uiClass('rack-terminal-header')}>
            <TerminalSquare size={22} aria-hidden="true" />
            <h2 id="rack-terminal-title" className="rack-terminal-title">
              {assetDisplayId(active.rackId)} · 원격 터미널
            </h2>
            <div className="rack-terminal-actions">
              <button type="button" onClick={() => setMinimized(true)} aria-label="터미널 최소화">
                <Minus size={18} aria-hidden="true" />
              </button>
              <button type="button" onClick={closeRackTerminal} aria-label="모든 터미널 닫기">
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </header>
          <div className="rack-terminal-tabbar">
            <div role="tablist" aria-label="터미널 세션">
              {tabs.map(tab => {
                const status = statuses[tab.key]?.status ?? 'connecting';
                const selected = tab.key === active.key;
                return (
                  <div className="rack-terminal-tab" data-selected={selected} key={tab.key}>
                    <button
                      type="button"
                      role="tab"
                      id={`terminal-tab-${tab.key}`}
                      aria-selected={selected}
                      aria-controls={`terminal-panel-${tab.key}`}
                      onClick={() => selectTerminalTab(tab.key)}
                    >
                      <i data-status={status} aria-label={statusText[status]} />
                      {tabLabel(tab)}
                    </button>
                    <button
                      type="button"
                      className="rack-terminal-tab-close"
                      onClick={() => closeTerminalTab(tab.key)}
                      aria-label={`${tabLabel(tab)} 닫기`}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
            {/* At the limit the add button goes away instead of sitting disabled. */}
            {!full && rack && (
              <button
                type="button"
                className="rack-terminal-add"
                onClick={() => addTerminalTab(rack)}
                aria-label={`${assetDisplayId(active.rackId)} 터미널 추가`}
                title="터미널 추가"
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            )}
            {/* One button per state: end a live session, or reconnect an ended one. */}
            {!activeStatus.loadError &&
              (['closed', 'error'].includes(activeStatus.status) ? (
                <button
                  type="button"
                  className="rack-terminal-reconnect"
                  onClick={() => controls.current[active.key]?.connect()}
                >
                  다시 연결
                </button>
              ) : (
                <button
                  type="button"
                  className="rack-terminal-reconnect"
                  onClick={() => controls.current[active.key]?.disconnect()}
                >
                  연결 끊기
                </button>
              ))}
          </div>
          {tabs.map(tab => (
            <TerminalPane
              key={tab.key}
              tab={tab}
              active={tab.key === active.key}
              controls={controls}
              onStatus={onStatus}
            />
          ))}
          {activeStatus.loadError && (
            <p role="alert">터미널 화면을 불러오지 못했습니다. 탭을 닫고 다시 열어 주세요.</p>
          )}
        </section>
      </div>
      {minimized && (
        <button type="button" className="rack-terminal-dock" onClick={() => setMinimized(false)}>
          <TerminalSquare size={16} aria-hidden="true" />
          터미널 {tabs.length}개 열림
        </button>
      )}
    </>,
    document.querySelector('.digital-twin-root') ?? document.body
  );
}
