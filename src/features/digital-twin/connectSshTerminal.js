const connectionTimeout = 15_000;

// The FastAPI contract uses text frames and keeps its PTY at 80 columns × 24 rows.
export function connectSshTerminal(terminal, deviceId, onStatus, location = window.location) {
  const abort = new AbortController();
  let socket;
  let input;
  let opened = false;
  let disposed = false;
  const timeout = setTimeout(
    () => finish('error', 'SSH 접속 시간이 초과되었습니다.'),
    connectionTimeout
  );

  function setInputEnabled(enabled) {
    terminal.options.disableStdin = !enabled;
    terminal.options.cursorBlink = enabled;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    clearTimeout(timeout);
    abort.abort();
    input?.dispose();
    setInputEnabled(false);
    if (!socket) return;
    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;
    if (socket.readyState < WebSocket.CLOSING) socket.close();
  }

  function finish(status, message) {
    if (disposed) return;
    dispose();
    terminal.writeln(`\r\n${message}`);
    onStatus(status);
  }

  async function open() {
    try {
      const devicePath = encodeURIComponent(deviceId);
      const response = await fetch(`/ssh/check/${devicePath}`, {
        signal: abort.signal,
        cache: 'no-store',
      });
      if (response.status === 401 || response.status === 403) {
        finish('error', 'SSH 터미널 접속 권한을 확인해 주세요.');
        return;
      }
      if (!response.ok) {
        finish('error', `SSH 접속 확인 요청에 실패했습니다. (HTTP ${response.status})`);
        return;
      }
      if (response.headers.get('content-type')?.includes('text/html')) {
        finish(
          'error',
          'SSH 접속 확인 API가 HTML을 반환했습니다. 서버의 프록시 경로를 확인해 주세요.'
        );
        return;
      }
      const result = await response.json().catch(() => null);
      if (typeof result?.connected !== 'boolean') {
        finish('error', 'SSH 접속 확인 API의 응답 형식이 올바르지 않습니다.');
        return;
      }
      if (!result.connected) {
        finish('error', '백엔드가 SSH 접속을 확인하지 못했습니다.');
        return;
      }
      if (disposed) return;

      const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
      socket = new WebSocket(`${protocol}//${location.host}/ws/ssh/${devicePath}`);
      socket.onopen = () => {
        opened = true;
        clearTimeout(timeout);
        input = terminal.onData(data => {
          if (socket.readyState === WebSocket.OPEN) socket.send(data);
        });
        setInputEnabled(true);
        onStatus('connected');
        terminal.focus();
      };
      socket.onmessage = event => terminal.write(event.data);
      socket.onerror = () => finish('error', 'SSH 터미널에 연결하지 못했습니다.');
      socket.onclose = event => {
        if (event.code === 1008) {
          finish('error', 'SSH 터미널 접속 권한을 확인해 주세요.');
        } else if (opened && [1000, 1001, 1005].includes(event.code)) {
          finish('closed', 'SSH 연결이 종료되었습니다.');
        } else {
          finish('error', opened ? 'SSH 연결이 끊겼습니다.' : 'SSH 터미널에 연결하지 못했습니다.');
        }
      };
    } catch {
      finish('error', 'SSH 접속 확인 API에 연결하지 못했습니다.');
    }
  }

  setInputEnabled(false);
  onStatus('connecting');
  terminal.writeln('SSH 서버에 연결하는 중입니다…');
  void open();
  return {
    disconnect: () => finish('closed', 'SSH 연결을 종료했습니다.'),
    dispose,
  };
}
