import { createSshSessionHost } from './sshSessionHost.js';

// Shared by every terminal window; the browser ends it when the last one closes.
const connect = createSshSessionHost(self.location);
self.onconnect = event => connect(event.ports[0]);
