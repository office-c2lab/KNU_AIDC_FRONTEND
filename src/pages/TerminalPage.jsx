import { useEffect, useRef, useState } from 'react';
import { Copy, Plus, TerminalSquare, X } from 'lucide-react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { uiClass } from '../styles/interfaceStyles.js';
import { useDigitalTwinStore } from '../stores/digitalTwinStore.js';
import { useDemoSessionStore } from '../stores/demoSessionStore.js';
import { createSessionId, openSshSession } from '../features/digital-twin/sshSessions.js';
import { useTabDrag } from '../features/digital-twin/useTabDrag.js';
import { acceptDroppedTabs } from '../features/digital-twin/tabDropZone.js';
import { enableTerminalSelectionCopy } from '../features/digital-twin/copyTerminalSelection.js';
import { rackHasTerminal } from '../features/digital-twin/openRackTerminalById.js';
import { listenForRacks, openDetachedTerminal } from '../features/digital-twin/terminalWindow.js';
import {
  assetDisplayId,
  rackHasFirewall,
} from '../features/digital-twin/scene/config/assetCatalog.js';
import { studentPaths } from '../router/appPaths.js';
import FirewallSettingsPage from '../features/firewall-policy/FirewallSettingsPage.jsx';
import '@xterm/xterm/css/xterm.css';
import './TerminalPage.css';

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
function TerminalPane({ tab, active, controls, onStatus, onMoved }) {
  const hostRef = useRef(null);
  const [copyPosition, setCopyPosition] = useState(null);
  useEffect(() => {
    let cancelled = false;
    let terminal;
    let session;
    let observer;
    let disableSelectionCopy;
    let copyTimer;
    const registry = controls.current;
    import('@xterm/xterm')
      .then(({ Terminal }) => {
        if (cancelled || !hostRef.current) return;
        terminal = new Terminal({
          cols: 80,
          rows: 24,
          disableStdin: true,
          cursorBlink: false,
          // Latin from a fixed-width font; Hangul falls back to the app's own web font.
          fontFamily: "Consolas, 'D2Coding', monospace, 'Noto Sans KR Variable'",
          letterSpacing: 0,
          fontSize: 14,
          lineHeight: 1.4,
          scrollback: 1000,
          theme: {
            background: '#070e19',
            foreground: '#d4e7f5',
            cursor: '#79d7be',
            scrollbarSliderBackground: '#2b4a6699',
            scrollbarSliderHoverBackground: '#3c5d76cc',
            scrollbarSliderActiveBackground: '#527aa5',
          },
        });
        const host = hostRef.current;
        terminal.open(host);
        disableSelectionCopy = enableTerminalSelectionCopy(terminal, position => {
          setCopyPosition(position);
          clearTimeout(copyTimer);
          copyTimer = setTimeout(() => setCopyPosition(null), 1100);
        });
        fitTerminal(terminal, host);
        observer = new ResizeObserver(() => fitTerminal(terminal, host));
        observer.observe(host);
        terminal.writeln('\x1b[1;36mKNU AIDC / RACK CONSOLE\x1b[0m');
        terminal.writeln(`Rack   : ${assetDisplayId(tab.rackId)}`);
        terminal.writeln('');
        const id = tab.sessionId ?? createSessionId();
        registry[tab.key] = { focus: () => terminal.focus(), sessionId: id };
        session = openSshSession(
          terminal,
          { id, deviceId: tab.rackId, attach: Boolean(tab.sessionId) },
          { onStatus: next => onStatus(tab.key, next), onMoved: () => onMoved(tab.key) }
        );
      })
      .catch(() => {
        if (!cancelled) onStatus(tab.key, 'error', true);
      });
    return () => {
      cancelled = true;
      delete registry[tab.key];
      observer?.disconnect();
      session?.dispose();
      disableSelectionCopy?.();
      clearTimeout(copyTimer);
      terminal?.dispose();
    };
    // A tab is one session for its whole life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab.key]);
  return (
    <div
      className={uiClass('rack-terminal-body')}
      hidden={!active}
      role="tabpanel"
      id={`terminal-panel-${tab.key}`}
      aria-labelledby={`terminal-tab-${tab.key}`}
      aria-label={`${tabLabel(tab)} 터미널 화면`}
    >
      <div className="rack-terminal-content" ref={hostRef} />
      {copyPosition && (
        <span
          className="rack-terminal-copy-feedback"
          style={{ left: copyPosition.x, top: copyPosition.y }}
          aria-hidden="true"
        >
          <Copy size={16} />
        </span>
      )}
      <span className="sr-only" role="status">
        {copyPosition && '클립보드에 복사했습니다.'}
      </span>
    </div>
  );
}

// Every rack's terminals as tabs of one browser window opened from the digital twin.
function TerminalWindow() {
  const [params] = useSearchParams();
  const tabs = useDigitalTwinStore(state => state.terminalTabs);
  const activeKey = useDigitalTwinStore(state => state.activeTerminalKey);
  const assets = useDigitalTwinStore(state => state.assetCatalog);
  const {
    selectTerminalTab,
    closeTerminalTab,
    addTerminalTab,
    openRackTerminal,
    noteMovedTerminalTab,
  } = useDigitalTwinStore.getState();
  const [statuses, setStatuses] = useState({});
  const controls = useRef({});
  const opened = useRef(false);
  const barRef = useRef(null);
  const [dropHere, setDropHere] = useState(false);
  const active = tabs.find(tab => tab.key === activeKey) ?? tabs[0];

  const rackId = params.get('rack');
  const sessionId = params.get('session');
  const number = Number(params.get('number'));
  // The first rack comes from the address and opens once; later ones arrive as messages.
  useEffect(() => {
    const openRack = (id, moved) => {
      const rack = useDigitalTwinStore.getState().assetCatalog.find(item => item.id === id);
      if (rackHasTerminal(rack)) openRackTerminal(rack, moved);
    };
    if (!opened.current) {
      opened.current = true;
      openRack(rackId, { sessionId: sessionId ?? undefined, number });
      // The session may move on to another window; reloading this one must not take it back.
      if (sessionId) {
        const address = `/terminal?${new URLSearchParams({ rack: rackId, number })}`;
        window.history.replaceState(window.history.state, '', address);
      }
    }
    const stopListening = listenForRacks(id => openRack(id));
    const stopAccepting = acceptDroppedTabs(
      () => barRef.current,
      setDropHere,
      tab => {
        openRack(tab.rackId, tab);
        window.focus();
      }
    );
    return () => {
      stopListening();
      stopAccepting();
    };
  }, [rackId, sessionId, number, openRackTerminal]);
  const activeRackId = active?.rackId;
  useEffect(() => {
    document.title = activeRackId ? `${assetDisplayId(activeRackId)} · 원격 터미널` : '원격 터미널';
  }, [activeRackId]);
  useEffect(() => {
    if (!active) return;
    const id = setTimeout(() => controls.current[active.key]?.focus(), 0);
    return () => clearTimeout(id);
  }, [active]);

  // The receiving window takes the session over; this one drops the tab once that has happened.
  const movableTab = key => {
    const tab = tabs.find(item => item.key === key);
    const session = controls.current[key]?.sessionId;
    return tab && session && { rackId: tab.rackId, sessionId: session, number: tab.number };
  };
  const { drag, onTabPointerDown } = useTabDrag({
    canDetach: tabs.length > 1,
    onDetach(key, event) {
      const tab = movableTab(key);
      if (!tab) return;
      if (!openDetachedTerminal(tab, event.screenX, event.screenY)) {
        window.alert(
          '팝업이 차단되어 새 창을 열지 못했습니다. 이 사이트의 팝업을 허용한 뒤 다시 끌어 주세요.'
        );
      }
    },
    onMerge(key, drop) {
      const tab = movableTab(key);
      if (tab) drop(tab);
    },
  });
  const onMoved = key => {
    const moved = useDigitalTwinStore.getState().terminalTabs.find(tab => tab.key === key);
    if (moved) noteMovedTerminalTab(moved);
    closeTerminalTab(key);
    if (!useDigitalTwinStore.getState().terminalTabs.length) window.close();
  };
  const draggedTab = drag && tabs.find(tab => tab.key === drag.key);

  if (!active) {
    return (
      <p className="terminal-page-empty">
        열린 터미널이 없습니다. 디지털 트윈에서 랙의 터미널을 열어 주세요.
        <button type="button" onClick={() => window.close()}>
          창 닫기
        </button>
      </p>
    );
  }
  const onStatus = (key, status, loadError = false) =>
    setStatuses(current => ({ ...current, [key]: { status, loadError } }));
  const activeStatus = statuses[active.key] ?? { status: 'connecting' };
  const rack = assets.find(item => item.id === active.rackId);

  return (
    <section
      className={`${uiClass('rack-terminal-window')} terminal-page-window`}
      aria-labelledby="rack-terminal-title"
    >
      <header className={uiClass('rack-terminal-header')}>
        <TerminalSquare size={22} aria-hidden="true" />
        <h1 id="rack-terminal-title" className="rack-terminal-title">
          {assetDisplayId(active.rackId)} · 원격 터미널
        </h1>
      </header>
      <div className="rack-terminal-tabbar" data-drop={dropHere || undefined} ref={barRef}>
        <div role="tablist" aria-label="터미널 세션">
          {tabs.map(tab => {
            const status = statuses[tab.key]?.status ?? 'connecting';
            const selected = tab.key === active.key;
            return (
              <div
                className="rack-terminal-tab"
                data-selected={selected}
                data-dragging={drag?.key === tab.key || undefined}
                title={
                  tabs.length > 1
                    ? '밖으로 끌면 새 창으로 분리, 다른 터미널 창에 놓으면 합치기'
                    : '다른 터미널 창의 탭 줄로 끌면 합치기'
                }
                key={tab.key}
                onPointerDown={event => onTabPointerDown(tab.key, event)}
              >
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
                  onClick={() => (tabs.length === 1 ? window.close() : closeTerminalTab(tab.key))}
                  aria-label={`${tabLabel(tab)} 닫기`}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
        {rack && (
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
        {dropHere && <span className="rack-terminal-drop-hint">놓으면 이 창에 합치기</span>}
      </div>
      {tabs.map(tab => (
        <TerminalPane
          key={tab.key}
          tab={tab}
          active={tab.key === active.key}
          controls={controls}
          onStatus={onStatus}
          onMoved={onMoved}
        />
      ))}
      {draggedTab && (
        <div
          className="rack-terminal-drag"
          data-outside={drag.outside}
          style={{ left: drag.x, top: drag.y }}
          aria-hidden="true"
        >
          <strong>{tabLabel(draggedTab)}</strong>
          {drag.outside && <span>놓으면 새 창으로 분리</span>}
        </div>
      )}
      {activeStatus.loadError && (
        <p role="alert">터미널 화면을 불러오지 못했습니다. 탭을 닫고 다시 열어 주세요.</p>
      )}
    </section>
  );
}

export default function TerminalPage() {
  const hasEntered = useDemoSessionStore(state => state.hasEntered);
  const [params] = useSearchParams();
  if (!hasEntered) return <Navigate to={studentPaths.login} replace />;
  const rackId = params.get('rack');
  const purpose = params.get('purpose');
  if ((purpose === 'firewall' || purpose === 'firewall-practice') && rackHasFirewall(rackId)) {
    return <FirewallSettingsPage rackId={rackId} />;
  }
  return (
    <div className="terminal-page">
      <TerminalWindow />
    </div>
  );
}
