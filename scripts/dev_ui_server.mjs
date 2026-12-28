import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const WEB_DIR = join(ROOT, 'src', 'web');
const DIST_WEB_DIR = join(ROOT, 'dist', 'web');
const FIXTURES_PATH = join(ROOT, 'tests', 'fixtures', 'protocol', 'views.json');

const STATIC_FILES = new Map([
  ['/', { path: join(WEB_DIR, 'index.html'), type: 'text/html; charset=utf-8' }],
  ['/index.html', { path: join(WEB_DIR, 'index.html'), type: 'text/html; charset=utf-8' }],
  ['/styles.css', { path: join(WEB_DIR, 'styles.css'), type: 'text/css; charset=utf-8' }],
  ['/mobile.css', { path: join(WEB_DIR, 'mobile.css'), type: 'text/css; charset=utf-8' }],
  ['/polish.css', { path: join(WEB_DIR, 'polish.css'), type: 'text/css; charset=utf-8' }],
  ['/assets/synthetic-map.svg', { path: join(WEB_DIR, 'assets', 'synthetic-map.svg'), type: 'image/svg+xml' }],
  ['/dist/main.js', { path: join(DIST_WEB_DIR, 'main.js'), type: 'text/javascript; charset=utf-8' }],
]);

export function createFixtureServer() {
  const fixtures = JSON.parse(readFileSync(FIXTURES_PATH, 'utf8'));

  return createServer((req, res) => {
    let url;
    try {
      url = new URL(req.url ?? '/', 'http://127.0.0.1');
    } catch {
      res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Bad request');
      return;
    }

    if (url.pathname === '/api/fixtures') {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ names: Object.keys(fixtures.states), errors: Object.keys(fixtures.errors) }));
      return;
    }

    if (url.pathname.startsWith('/api/fixtures/')) {
      let name;
      try {
        name = decodeURIComponent(url.pathname.slice('/api/fixtures/'.length));
      } catch {
        res.writeHead(400, { 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Malformed fixture name' }));
        return;
      }
      if (!Object.hasOwn(fixtures.states, name)) {
        res.writeHead(404, { 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: `Unknown fixture: ${name}` }));
        return;
      }
      const state = fixtures.states[name];
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ...state, board: fixtures.syntheticBoard }));
      return;
    }

    if (url.pathname.startsWith('/dist/') && url.pathname.endsWith('.js')) {
      const relative = url.pathname.slice('/dist/'.length);
      const filePath = resolve(DIST_WEB_DIR, relative);
      if (!filePath.startsWith(`${DIST_WEB_DIR}/`) || !existsSync(filePath)) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' });
      res.end(readFileSync(filePath));
      return;
    }

    const asset = STATIC_FILES.get(url.pathname);
    if (!asset || !existsSync(asset.path)) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    res.writeHead(200, { 'content-type': asset.type });
    res.end(readFileSync(asset.path));
  });
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const port = Number(process.env.PORT ?? 4173);
  const server = createFixtureServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`UI fixture server listening at http://127.0.0.1:${port}`);
  });
}
