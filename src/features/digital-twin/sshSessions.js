import { createSshSessionHost } from './sshSessionHost.js';

const handlers = new Map();
let port;

function getPort() {
  if (port) return port;
  if (typeof SharedWorker === 'function') {
    port = new SharedWorker(new URL('./sshSessions.worker.js', import.meta.url), {
      type: 'module',
      name: 'knu-aidc-ssh',
    }).port;
  } else {
    // Without shared workers the sessions live in this window and end with it.
    const channel = new MessageChannel();
    createSshSessionHost(window.location)(channel.port2);
    port = channel.port1;
  }
  port.onmessage = ({ data }) => handlers.get(data.id)?.(data);
  window.addEventListener('pagehide', () => port.postMessage({ type: 'leave' }));
  return port;
}

// crypto.randomUUID needs HTTPS; this also works over plain HTTP on a local network.
export const createSessionId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
    byte.toString(16).padStart(2, '0')
  ).join('');

// Shows a session in this window's terminal: a new one, or with `attach` one that is already
// running in another window. onMoved runs when another window takes it over.
export function openSshSession(terminal, { id, deviceId, attach }, { onStatus, onMoved }) {
  const sessionPort = getPort();
  let enabled = false;

  function setStatus(status) {
    enabled = status === 'connected';
    terminal.options.disableStdin = !enabled;
    terminal.options.cursorBlink = enabled;
    onStatus(status);
    if (enabled) terminal.focus();
  }

  handlers.set(id, message => {
    if (message.type === 'output') terminal.write(message.data);
    else if (message.type === 'status') setStatus(message.status);
    else if (message.type === 'moved') onMoved();
    else if (message.type === 'missing') sessionPort.postMessage({ type: 'open', id, deviceId });
    // Input starts after the replay, so old terminal queries are not answered a second time.
    else if (message.type === 'attached')
      terminal.write(message.output, () => handlers.has(id) && setStatus(message.status));
  });
  const input = terminal.onData(data => {
    if (enabled) sessionPort.postMessage({ type: 'input', id, data });
  });
  sessionPort.postMessage(attach ? { type: 'attach', id } : { type: 'open', id, deviceId });

  return {
    dispose() {
      handlers.delete(id);
      input.dispose();
      sessionPort.postMessage({ type: 'close', id });
    },
  };
}
