import { uiClass } from '../../../styles/interfaceStyles.js';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TerminalSquare, X } from 'lucide-react';
import { useDigitalTwinStore } from '../../../stores/digitalTwinStore.js';
import { connectSshTerminal } from '../connectSshTerminal.js';
import '@xterm/xterm/css/xterm.css';
import { assetDisplayId } from '../scene/config/assetCatalog.js';
// Size the terminal to its box so only xterm's own scrollback scrolls, not the modal.
// The cell size comes from xterm's renderer; there is no fit addon in this project.
function fitTerminal(terminal, host) {
  const cell = terminal._core?._renderService?.dimensions?.css?.cell;
  if (!cell?.width || !cell?.height) return;
  const style = getComputedStyle(host);
  const width = host.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const height = host.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  // Leave room for xterm's vertical scrollbar.
  const cols = Math.max(20, Math.floor((width - 14) / cell.width));
  const rows = Math.max(5, Math.floor(height / cell.height));
  if (cols !== terminal.cols || rows !== terminal.rows) terminal.resize(cols, rows);
}

function TerminalWindow({ rack, close }) {
  const [loadError, setLoadError] = useState(false);
  const [status, setStatus] = useState('connecting');
  const controlsRef = useRef(null);
  const hostRef = useRef(null);
  const closeRef = useRef(null);
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    closeRef.current?.focus();
    return () => {
      if (previouslyFocused?.isConnected)
        previouslyFocused.focus({
          preventScroll: true,
        });
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    let terminal;
    let session;
    let observer;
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
          theme: {
            background: '#070e19',
            foreground: '#d4e7f5',
            cursor: '#79d7be',
          },
        });
        terminal.open(hostRef.current);
        const host = hostRef.current;
        fitTerminal(terminal, host);
        observer = new ResizeObserver(() => fitTerminal(terminal, host));
        observer.observe(host);
        terminal.writeln('\x1b[1;36mKNU AIDC / RACK CONSOLE\x1b[0m');
        terminal.writeln(`Rack   : ${assetDisplayId(rack.id)}`);
        terminal.writeln('');

        const connect = () => {
          if (session) return;
          session = connectSshTerminal(terminal, next => {
            if (next === 'closed' || next === 'error') session = null;
            setStatus(next);
          });
        };
        controlsRef.current = {
          connect,
          disconnect: () => session?.disconnect(),
        };
        connect();
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError(true);
        setStatus('error');
      });
    return () => {
      cancelled = true;
      controlsRef.current = null;
      observer?.disconnect();
      session?.dispose();
      terminal?.dispose();
    };
  }, [rack.id]);
  const handleKeyDown = event => {
    event.stopPropagation();
    if (event.key === 'Escape' && !hostRef.current?.contains(event.target)) {
      event.preventDefault();
      close();
    }
    if (event.key === 'Tab') {
      const controls = [
        ...event.currentTarget.querySelectorAll('button:not(:disabled), select, input, textarea'),
      ];
      const first = controls[0];
      const last = controls.at(-1);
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
  // and header cannot sit on top of it.
  return createPortal(
    <div className={uiClass('rack-terminal-overlay')} onKeyDown={handleKeyDown}>
      <div className={uiClass('rack-terminal-backdrop cursor-pointer')} onClick={close} />
      <section
        className={uiClass('rack-terminal-window')}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rack-terminal-title"
      >
        <header className={uiClass('rack-terminal-header')}>
          <TerminalSquare size={22} aria-hidden="true" />
          <div>
            <small>KNU AIDC / KVM CONSOLE</small>
            <h2 id="rack-terminal-title">{assetDisplayId(rack.id)} · 원격 터미널</h2>
          </div>
          <button ref={closeRef} type="button" onClick={close} aria-label="터미널 닫기">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className={uiClass('rack-terminal-toolbar')}>
          <label>접속 대상 · 실습 SSH 서버</label>
          <span role="status">
            {
              {
                connecting: '접속 중',
                connected: '접속됨',
                closed: '연결 종료',
                error: '연결 실패',
              }[status]
            }
          </span>
          {status === 'connected' || status === 'connecting' ? (
            <button type="button" onClick={() => controlsRef.current?.disconnect()}>
              연결 종료
            </button>
          ) : (
            <button
              type="button"
              disabled={loadError}
              onClick={() => controlsRef.current?.connect()}
            >
              접속
            </button>
          )}
        </div>
        <div
          className={uiClass('rack-terminal-body')}
          ref={hostRef}
          aria-label="서버 터미널 화면"
        />
        {loadError && (
          <p role="alert">터미널 화면을 불러오지 못했습니다. 창을 닫고 다시 열어 주세요.</p>
        )}
        <footer className={uiClass('rack-terminal-footer')}>
          {rack.name} · 실습용 SSH 연결 <span>Esc 닫기</span>
        </footer>
      </section>
    </div>,
    document.querySelector('.digital-twin-root') ?? document.body
  );
}
export default function RackTerminalModal() {
  const rack = useDigitalTwinStore(state => state.terminalRack);
  const close = useDigitalTwinStore(state => state.closeRackTerminal);
  useEffect(() => () => close(), [close]);
  return rack ? <TerminalWindow key={rack.id} rack={rack} close={close} /> : null;
}
