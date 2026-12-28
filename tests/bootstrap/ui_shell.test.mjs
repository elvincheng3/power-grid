import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFixtureServer } from '../../scripts/dev_ui_server.mjs';

test('app shell contains semantic landmarks and fixture switcher', () => {
  const html = readFileSync('src/web/index.html', 'utf8');
  for (const tag of ['<header', '<main', '<aside', '<footer', 'id="fixture-select"']) {
    assert.ok(html.includes(tag), `missing ${tag} in src/web/index.html`);
  }
});

test('fixture dev server serves shell assets and protocol fixtures', async () => {
  const server = createFixtureServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const base = `http://127.0.0.1:${address.port}`;

  try {
    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get('content-type') ?? '', /text\/html/);

    const cssRes = await fetch(`${base}/styles.css`);
    assert.equal(cssRes.status, 200);

    const svgRes = await fetch(`${base}/assets/synthetic-map.svg`);
    assert.equal(svgRes.status, 200);
    assert.match(svgRes.headers.get('content-type') ?? '', /image\/svg\+xml/);

    const listRes = await fetch(`${base}/api/fixtures`);
    assert.equal(listRes.status, 200);
    const list = await listRes.json();
    assert.deepEqual(list.names, ['lobby', 'await_bid', 'finished']);

    const bidRes = await fetch(`${base}/api/fixtures/await_bid`);
    assert.equal(bidRes.status, 200);
    const bidView = await bidRes.json();
    assert.equal(bidView.phase, 'auctions');
    assert.equal(bidView.board.isSynthetic, true);

    const missingRes = await fetch(`${base}/api/fixtures/does-not-exist`);
    assert.equal(missingRes.status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
