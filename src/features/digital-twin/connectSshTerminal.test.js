import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate as flush } from 'node:timers/promises';
import { connectSshTerminal } from './connectSshTerminal.js';

const location = { protocol: 'https:', host: 'lab.example.test:8443' };

function mockConnection(t, fetchResponse = async () => Response.json({ connected: true })) {
  const sockets = [];
  const statuses = [];
  const output = [];
  let onInput;
  let inputDisposals = 0;
  class Socket {
    static OPEN = 1;
    static CLOSING = 2;
    readyState = 0;
    sent = [];
    closed = false;

    constructor(url) {
      this.url = url;
      sockets.push(this);
    }

    open() {
      this.readyState = Socket.OPEN;
      this.onopen?.();
    }

    send(data) {
      this.sent.push(data);
    }

    close() {
      this.closed = true;
      this.readyState = 3;
    }
  }
  const originalSocket = globalThis.WebSocket;
  globalThis.WebSocket = Socket;
  t.after(() => {
    globalThis.WebSocket = originalSocket;
  });
  const fetch = t.mock.method(globalThis, 'fetch', fetchResponse);
  const terminal = {
    options: {},
    onData(handler) {
      onInput = handler;
      return { dispose: () => inputDisposals++ };
    },
    write: data => output.push(data),
    writeln: data => output.push(data),
    focus() {},
  };
  return {
    fetch,
    output,
    sockets,
    statuses,
    terminal,
    type: data => onInput?.(data),
    get inputDisposals() {
      return inputDisposals;
    },
    start: (target = location, deviceId = 'WEB-01') =>
      connectSshTerminal(terminal, deviceId, status => statuses.push(status), target),
  };
}

test('checks SSH and sends terminal text unchanged over one same-origin WebSocket', async t => {
  const mock = mockConnection(t);
  const session = mock.start();
  t.after(session.dispose);
  assert.equal(mock.terminal.options.disableStdin, true);
  assert.deepEqual(mock.statuses, ['connecting']);
  await flush();

  const [[checkUrl, options]] = mock.fetch.mock.calls.map(call => call.arguments);
  assert.equal(checkUrl, '/ssh/check/WEB-01');
  assert.equal(options.cache, 'no-store');
  assert.equal(mock.sockets.length, 1);
  const [socket] = mock.sockets;
  assert.equal(socket.url, 'wss://lab.example.test:8443/ws/ssh/WEB-01');
  assert.equal(mock.terminal.options.disableStdin, true);

  socket.open();
  assert.equal(mock.terminal.options.disableStdin, false);
  mock.type('pwd\r');
  mock.type('\x1b[A');
  assert.deepEqual(socket.sent, ['pwd\r', '\x1b[A']);
  const text = '\x1b[32mstudent@lab\x1b[0m\r\n';
  socket.onmessage({ data: text });
  assert.equal(mock.output.at(-1), text);

  socket.readyState = 3;
  socket.onclose({ code: 1000 });
  assert.deepEqual(mock.statuses, ['connecting', 'connected', 'closed']);
  assert.equal(mock.terminal.options.disableStdin, true);
  assert.equal(mock.inputDisposals, 1);
  assert.equal(socket.onmessage, null);
});

test('encodes the same device ID in the check and WebSocket paths', async t => {
  const mock = mockConnection(t);
  const session = mock.start(location, 'SRV/01 #2');
  t.after(session.dispose);
  await flush();

  const [checkUrl] = mock.fetch.mock.calls[0].arguments;
  assert.equal(checkUrl, '/ssh/check/SRV%2F01%20%232');
  assert.equal(mock.sockets[0].url, 'wss://lab.example.test:8443/ws/ssh/SRV%2F01%20%232');
});

test('blocks session creation when the check is refused or SSH is unavailable', async t => {
  for (const [name, response] of [
    ['access refused', new Response(null, { status: 403 })],
    ['SSH unavailable', Response.json({ connected: false })],
  ]) {
    await t.test(name, async subtest => {
      const mock = mockConnection(subtest, async () => response);
      const session = mock.start();
      subtest.after(session.dispose);
      await flush();
      assert.deepEqual(mock.statuses, ['connecting', 'error']);
      assert.equal(mock.sockets.length, 0);
      assert.equal(mock.terminal.options.disableStdin, true);
    });
  }
});

test('reports an HTML response from the proxy before opening a WebSocket', async t => {
  const mock = mockConnection(
    t,
    async () =>
      new Response('<!doctype html><title>Digital Twin</title>', {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      })
  );
  const session = mock.start();
  t.after(session.dispose);
  await flush();

  assert.match(mock.output.at(-1), /API가 HTML을 반환했습니다/);
  assert.deepEqual(mock.statuses, ['connecting', 'error']);
  assert.equal(mock.sockets.length, 0);
});

test('cancelled checks cannot create a socket after the window closes', async t => {
  let resolveCheck;
  const mock = mockConnection(t, async () => new Promise(resolve => (resolveCheck = resolve)));
  const session = mock.start();
  const [, { signal }] = mock.fetch.mock.calls[0].arguments;
  session.dispose();
  assert.equal(signal.aborted, true);
  resolveCheck(Response.json({ connected: true }));
  await flush();
  assert.equal(mock.sockets.length, 0);
  assert.deepEqual(mock.statuses, ['connecting']);
});

test('disconnect and reconnect manage independent sockets and dispose input handlers', async t => {
  const mock = mockConnection(t);
  const origin = { protocol: 'http:', host: 'localhost:5173' };
  const first = mock.start(origin);
  await flush();
  const [socket] = mock.sockets;
  assert.equal(socket.url, 'ws://localhost:5173/ws/ssh/WEB-01');
  socket.open();
  first.disconnect();
  assert.equal(socket.closed, true);
  assert.equal(socket.onclose, null);
  assert.equal(mock.inputDisposals, 1);

  const second = mock.start(origin);
  t.after(second.dispose);
  await flush();
  assert.equal(mock.sockets.length, 2);
  mock.sockets[1].onerror();
  assert.equal(mock.sockets[1].closed, true);
  assert.equal(mock.terminal.options.disableStdin, true);
  assert.deepEqual(mock.statuses, ['connecting', 'connected', 'closed', 'connecting', 'error']);
});
