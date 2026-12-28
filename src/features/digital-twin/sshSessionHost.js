import { connectSshTerminal } from './connectSshTerminal.js';

// Enough recent output to redraw a session's screen and scrollback in another window.
const OUTPUT_LIMIT = 400_000;

// Holds SSH sessions apart from the window that shows them, so a tab can move to another
// window without reconnecting. Each session belongs to one window's port at a time.
// Returns a function that takes the port of each window that connects.
export function createSshSessionHost(location) {
  const sessions = new Map();

  function open(port, { id, deviceId }) {
    if (sessions.has(id)) return;
    const session = { port, status: 'connecting', output: '', input: null, link: null };
    sessions.set(id, session);
    const write = data => {
      session.output = (session.output + data).slice(-OUTPUT_LIMIT);
      session.port.postMessage({ type: 'output', id, data });
    };
    // The connection code drives a terminal; this one passes everything to the window.
    const terminal = {
      options: {},
      focus() {},
      write,
      writeln: line => write(`${line}\r\n`),
      onData(listener) {
        session.input = listener;
        return { dispose: () => (session.input = null) };
      },
    };
    session.link = connectSshTerminal(
      terminal,
      deviceId,
      status => {
        session.status = status;
        session.port.postMessage({ type: 'status', id, status });
      },
      location
    );
  }

  function attach(port, { id }) {
    const session = sessions.get(id);
    if (!session) {
      port.postMessage({ type: 'missing', id });
      return;
    }
    const previous = session.port;
    session.port = port;
    port.postMessage({ type: 'attached', id, output: session.output, status: session.status });
    if (previous !== port) previous.postMessage({ type: 'moved', id });
  }

  function close(id) {
    sessions.get(id)?.link.dispose();
    sessions.delete(id);
  }

  return function connect(port) {
    // A window that has handed a session over can no longer type into it or close it.
    const owns = id => sessions.get(id)?.port === port;
    port.onmessage = ({ data }) => {
      if (data.type === 'open') open(port, data);
      else if (data.type === 'attach') attach(port, data);
      else if (data.type === 'input' && owns(data.id)) sessions.get(data.id).input?.(data.data);
      else if (data.type === 'close' && owns(data.id)) close(data.id);
      else if (data.type === 'leave') {
        for (const id of [...sessions.keys()]) if (owns(id)) close(id);
      }
    };
  };
}
