import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createNodeSeoServer } from '../node-adapter.mjs';
import { createPublicSeoSource } from '../public-seo-data.mjs';

const dist = new URL('../../dist/', import.meta.url);
const html = await readFile(new URL('index.html', dist), 'utf8');
assert.match(html, /name="kikiz-build-mode" content="release-candidate"/);

async function listening(server, t) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    const closed = once(server, 'close');
    server.close();
    server.closeAllConnections();
    return closed;
  });
  return server.address().port;
}

function get(port, path, host = 'kikiz.ir') {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, headers: { Host: host } }, async res => {
      try {
        const chunks = [];
        for await (const chunk of res) chunks.push(chunk);
        resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() });
      } catch (error) { reject(error); }
    });
    req.on('error', reject);
    req.setTimeout(10000, () => req.destroy(new Error('Local response timeout')));
    req.end();
  });
}

test('candidate assets and preview run from an isolated copy using Node alone', { timeout: 15000 }, async t => {
  const root = await mkdtemp(join(tmpdir(), 'kikiz-portable-'));
  const staging = join(root, 'server');
  await mkdir(staging);
  const childCleanup = [];
  t.after(async () => {
    await Promise.all(childCleanup.map(async child => {
      if (child.exitCode !== null || child.signalCode !== null) return;
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }));
    await rm(root, { recursive: true, force: true });
  });
  await cp(dist, join(root, 'dist'), { recursive: true });
  for (const name of ['node-adapter', 'seo-handler', 'security-headers', 'public-seo-data']) {
    await cp(new URL('../' + name + '.mjs', import.meta.url), join(staging, name + '.mjs'));
  }
  // The isolated import binds its own OS-assigned port without inheriting a release flag.
  const isolated = spawn(process.execPath, ['--input-type=module', '-e', [
    "import { readFile } from 'node:fs/promises'",
    "import { createNodeSeoServer } from './server/node-adapter.mjs'",
    "const html = await readFile('./dist/index.html', 'utf8')",
    "const server = createNodeSeoServer({ html, dist: './dist', source: null, releaseEnabled: false })",
    "server.listen(0, '127.0.0.1', () => console.log(server.address().port))"
  ].join('\n')], { cwd: root, env: {}, stdio: ['ignore', 'pipe', 'inherit'] });
  childCleanup.push(isolated);
  const port = await Promise.race([
    once(isolated.stdout, 'data').then(([chunk]) => Number(chunk.toString().trim())),
    once(isolated, 'exit').then(([code]) => { throw new Error('Standalone server exited with ' + code); })
  ]);
  assert.ok(Number.isInteger(port) && port > 0);
  const page = await get(port, '/about', 'localhost');
  assert.equal(page.status, 200);
  assert.equal(page.headers['x-robots-tag'], 'noindex, nofollow');
  assert.match(await get(port, '/robots.txt', 'localhost').then(r => r.body), /Disallow: \//);
  assert.equal((await get(port, '/sitemap.xml', 'localhost')).status, 404);
  const asset = page.body.match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
  assert.ok(asset);
  assert.equal((await get(port, asset, 'localhost')).status, 200);
});

test('a slow CMS connection interrupted mid-response gives 503, and clean retry can give 404', { timeout: 12000 }, async t => {
  let signalStart;
  const started = new Promise(resolve => { signalStart = resolve; });
  let interrupt = true;
  const backend = createServer((req, res) => {
    if (!req.url.startsWith('/rest/v1/projects?')) { res.writeHead(400).end(); return; }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    if (!interrupt) { res.end('[]'); return; }
    res.write('[{"name":"QA incomplete response"');
    signalStart(res);
  });
  const backendPort = await listening(backend, t);
  const source = createPublicSeoSource({
    url: 'https://fixture.invalid', key: 'sb_publishable_synthetic',
    fetcher(url, options) {
      const req = new URL(url);
      assert.equal(req.origin, 'https://fixture.invalid');
      assert.equal(req.searchParams.get('status'), 'eq.published');
      return fetch('http://127.0.0.1:' + backendPort + req.pathname + req.search, options);
    }
  });
  const port = await listening(createNodeSeoServer({ html, source, releaseEnabled: true, dist: dist.pathname }), t);
  let settled = false;
  const pending = get(port, '/projects/qa-portable').finally(() => { settled = true; });
  const partial = await Promise.race([started, pending.then(() => { throw new Error('CMS was never queried'); })]);
  try {
    await new Promise(resolve => setTimeout(resolve, 350));
    assert.equal(settled, false);
  } finally {
    partial.destroy();
  }
  const outage = await pending;
  assert.equal(outage.status, 503);
  assert.match(outage.headers['x-robots-tag'], /noindex/);
  assert.doesNotMatch(outage.body, /QA incomplete response/);
  interrupt = false;
  const retry = await get(port, '/projects/qa-portable');
  assert.equal(retry.status, 404);
  assert.match(retry.headers['x-robots-tag'], /noindex/);
});
