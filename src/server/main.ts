import { createGameServer } from './index.js';
import { FileGameStore } from '../stores/file.js';

declare const process: {
  readonly env: Record<string, string | undefined>;
};

const port = Number(process.env['PORT'] ?? '3000');
const host = process.env['HOST'] ?? '127.0.0.1';
const storePath = process.env['STORE_PATH'] ?? 'data/games.json';

if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new RangeError(`invalid PORT: ${process.env['PORT']}`);
}

const store = new FileGameStore(storePath);
const server = createGameServer(store);

server.listen(port, host, () => {
  const addr = server.address();
  const actualPort = addr && typeof addr !== 'string' ? addr.port : port;
  console.log(`Power Grid server listening on http://${host}:${actualPort} (store: ${storePath})`);
});
