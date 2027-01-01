import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { createPublicSeoSource } from '../public-seo-data.mjs';

const url = 'https://contract.invalid';
const key = 'sb_publishable_contract_fixture';
const id = '00000000-0000-4000-8000-000000000001';
const root = new URL('../../', import.meta.url);
const grantSql = await readFile(new URL(
  'supabase/migrations/20261231201913_public_cms_read_columns.sql', root), 'utf8');
const grants = new Map([...grantSql.matchAll(
  /grant select \(([^)]+)\)\s+on public\.(\w+) to anon, authenticated;/g
)].map(([, columns, table]) => [table, new Set(columns.split(',').map(column => column.trim()))]));

async function browserReader(fetcher) {
  // Execute the actual TypeScript transport with synthetic Vite configuration.
  // No global fetch or environment change, and no external request.
  const modules = {};
  for (const name of ['project-media', 'supabase']) {
    const source = (await readFile(new URL('src/lib/' + name + '.ts', root), 'utf8'))
      .replaceAll('import.meta.env', 'fixtureEnv');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const exports = {};
    compileFunction(outputText, ['exports', 'require', 'fixtureEnv', 'fetch'])(
      exports, path => {
        assert.equal(path, './project-media');
        return modules['project-media'];
      }, { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key }, fetcher);
    modules[name] = exports;
  }
  return modules.supabase;
}

test('browser and SEO public reads use published filters and explicit anonymous column grants', async () => {
  const calls = [];
  const fetcher = (input, init) => {
    const request = new URL(input);
    assert.equal(request.origin, url);
    assert.equal(request.searchParams.get('status'), 'eq.published');
    assert.equal(new Headers(init.headers).get('authorization'), 'Bearer ' + key);
    const table = request.pathname.split('/').at(-1);
    const allowed = grants.get(table);
    assert.ok(allowed, table);
    const fields = request.searchParams.get('select')?.split(',');
    assert.ok(fields?.includes('status'), table + ' must declare its projection');
    for (const field of fields) {
      assert.doesNotMatch(field, /\*|^(?:created_by|updated_by|published_by|archived_by)$/);
      assert.ok(allowed.has(field), table + '.' + field);
    }
    calls.push(table);
    return Response.json([]);
  };
  const browser = await browserReader(fetcher);
  const seo = createPublicSeoSource({ url, key, fetcher });
  for (const operations of [
    [() => browser.getProjects(), () => browser.getPublishedProjects(), () => browser.getProjectBySlug('fixture'),
      () => browser.listPublicProjectTranslations([id]), () => browser.listPublicProjectTranslations([id], true),
      () => browser.listPublishedEditorial('article', 'fa'), () => browser.getPublishedEditorial('article', 'fa', 'fixture'),
      () => browser.listPublishedTranslations('article', id), () => browser.getPublishedTeam('fa')],
    [() => seo.projects(), () => seo.projectsIndex(), () => seo.project('fixture'), () => seo.projectTranslations([{ id }]),
      () => seo.editorial('article', 'fa'), () => seo.article('article', 'fa', 'fixture'), () => seo.translations('article', id),
      () => seo.editorialAll(), () => seo.team('fa'), () => seo.teamAll()],
  ]) {
    for (const run of operations) await run();
  }
  assert.equal(calls.length, 19);
  assert.deepEqual(new Set(calls), new Set(['projects', 'project_translations', 'editorial_entries', 'team_members']));
});

test('editorial readers agree on publication, nonblank content and failure versus absence', async () => {
  const row = { id, kind: 'article', locale: 'fa', slug: 'fixture', translation_group: id,
    title: 'Fixture', summary: 'Summary', body: 'Body', status: 'published', published_at: '2026-12-31T00:00:00Z' };
  let response = row;
  let honorBodyFilter = true;
  let unavailable = false;
  const fetcher = input => {
    const request = new URL(input);
    if (unavailable) return new Response(null, { status: 503 });
    const bodyFilter = request.searchParams.get('body') === 'match.[^[:space:]]';
    if (honorBodyFilter && bodyFilter && !response.body.trim()) return Response.json([]);
    return Response.json([response]);
  };
  const browser = await browserReader(fetcher);
  const seo = createPublicSeoSource({ url, key, fetcher });
  const detail = [() => browser.getPublishedEditorial('article', 'fa', 'fixture'), () => seo.article('article', 'fa', 'fixture')];
  const lists = [() => browser.listPublishedEditorial('article', 'fa'), () => seo.editorial('article', 'fa'),
    () => browser.listPublishedTranslations('article', id), () => seo.translations('article', id)];
  for (const read of detail) assert.equal((await read())?.slug, 'fixture');
  for (const read of lists) assert.equal((await read()).length, 1);
  for (const bad of [{ ...row, status: 'draft' }, { ...row, body: '\n\t ' }]) {
    response = bad;
    for (const read of detail) assert.equal(await read(), null);
    for (const read of lists) assert.equal((await read()).length, 0);
  }
  honorBodyFilter = false;
  for (const read of detail) assert.equal(await read(), null);
  unavailable = true;
  for (const read of [...detail, ...lists]) await assert.rejects(read);
});
