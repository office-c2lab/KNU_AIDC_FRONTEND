import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate as flush } from 'node:timers/promises';
import { createSshSessionHost } from './sshSessionHost.js';

test('a session moves between windows without reconnecting, and only its owner controls it', async t => {
  const sockets = [];
  class Socket {
    static OPEN = 1;
    static CLOSING = 2;
    readyState = 1;
    sent = [];
    constructor() {
      sockets.push(this);
    }
    send(data) {
      this.sent.push(data);
    }
    close() {
      this.readyState = 3;
    }
  }
  const { WebSocket, fetch } = globalThis;
  t.after(() => Object.assign(globalThis, { WebSocket, fetch }));
  Object.assign(globalThis, {
    WebSocket: Socket,
    fetch: async () => Response.json({ connected: true }),
  });

  const connect = createSshSessionHost({ protocol: 'http:', host: 'lab.example.test' });
  const openWindow = () => {
    const port = { received: [], postMessage: message => port.received.push(message) };
    connect(port);
    port.send = data => port.onmessage({ data });
    return port;
  };
  const first = openWindow();
  const second = openWindow();

  first.send({ type: 'open', id: 'a', deviceId: 'WEB-01' });
  await flush();
  await flush();
  sockets[0].onopen();
  sockets[0].onmessage({ data: 'prompt$ ' });
  first.send({ type: 'input', id: 'a', data: 'one' });

  second.send({ type: 'attach', id: 'a' });
  assert.deepEqual(first.received.at(-1), { type: 'moved', id: 'a' });
  const attached = second.received.at(-1);
  assert.equal(attached.status, 'connected');
  assert.match(attached.output, /prompt\$ $/);

  // The old window drops its tab and closes; neither may touch the moved session.
  first.send({ type: 'input', id: 'a', data: 'stale' });
  first.send({ type: 'close', id: 'a' });
  first.send({ type: 'leave' });
  second.send({ type: 'input', id: 'a', data: 'two' });
  assert.deepEqual(sockets[0].sent, ['one', 'two']);
  assert.equal(sockets[0].readyState, 1);
  sockets[0].onmessage({ data: 'later' });
  assert.deepEqual(second.received.at(-1), { type: 'output', id: 'a', data: 'later' });

  second.send({ type: 'leave' });
  assert.equal(sockets[0].readyState, 3);
  assert.equal(sockets.length, 1);
  second.send({ type: 'attach', id: 'a' });
  assert.deepEqual(second.received.at(-1), { type: 'missing', id: 'a' });
});
