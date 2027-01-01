import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { compileFunction } from 'node:vm';
import ts from 'typescript';
import { createPublicSeoSource, publicProjectTranslation } from '../public-seo-data.mjs';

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
  for (const name of ['project-media', 'website-settings', 'supabase', 'project-translations']) {
    const source = (await readFile(new URL('src/lib/' + name + '.ts', root), 'utf8'))
      .replaceAll('import.meta.env', 'fixtureEnv');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const exports = {};
    compileFunction(outputText, ['exports', 'require', 'fixtureEnv', 'fetch'])(
      exports, path => {
        assert.ok(['./project-media', './website-settings'].includes(path));
        return modules[path.slice(2)];
      }, { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key }, fetcher);
    modules[name] = exports;
  }
  return { ...modules.supabase, ...modules['project-translations'] };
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

test('localized project readers honor the exact projection and revision contracts', async () => {
  const summary = 'project_id,locale,name,category,intro,status,source_updated_at,seo_title,seo_description,media_copy';
  const detail = summary + ',challenge,approach,services,outcomes,quote_text,quote_attribution,quote_role';
  const parent = { id, slug: 'fixture', name: 'Source', intro: 'Source intro', status: 'published',
    updated_at: '2026-12-31T00:00:00Z', hero_media_path: 'fixture/hero.png',
    gallery: [{ path: 'fixture/gallery.png' }], quote: { text: 'Source quote' } };
  const row = { project_id: id, locale: 'ar', name: 'Translated', category: '',
    intro: 'Translated intro', status: 'published', source_updated_at: parent.updated_at,
    seo_title: 'Title', seo_description: 'Description',
    media_copy: [{ path: parent.hero_media_path, alt: 'Hero' }, { path: parent.gallery[0].path, alt: 'Gallery' }],
    challenge: '', approach: '', services: [], outcomes: [], quote_text: 'Quote', quote_attribution: 'Author', quote_role: '' };
  const calls = [];
  const fetcher = input => {
    const query = new URL(input).searchParams;
    calls.push(query);
    const projection = query.get('select').split(',');
    return Response.json([Object.fromEntries(projection.map(field => [field, row[field]]))]);
  };
  const browser = await browserReader(fetcher);
  const seo = createPublicSeoSource({ url, key, fetcher });
  const [short] = await browser.listPublicProjectTranslations([id], false, undefined, 'ar');
  const [long] = await browser.listPublicProjectTranslations([id], true);
  const [indexed] = await seo.projectTranslations([parent]);
  assert.deepEqual(Object.keys(short).sort(), summary.split(',').sort());
  for (const record of [long, indexed]) assert.deepEqual(Object.keys(record).sort(), detail.split(',').sort());
  assert.equal(calls[0].get('locale'), 'eq.ar');
  for (const query of calls) {
    assert.equal(query.get('project_id'), 'in.(' + id + ')');
    assert.equal(query.get('status'), 'eq.published');
  }
  for (const locale of ['en', 'ar', 'zh', 'fa', 'de']) {
    const copy = { ...row, locale };
    const expected = ['en', 'ar', 'zh'].includes(locale);
    assert.equal(browser.validDetailTranslation(copy, parent), expected);
    assert.equal(publicProjectTranslation(copy, parent, true), expected);
  }
  for (const [copy, original] of [
    [row, parent],
    [{ ...row, status: 'draft' }, parent],
    [{ ...row, project_id: 'unrelated' }, parent],
    [{ ...row, source_updated_at: 'stale' }, parent],
    [row, { ...parent, status: 'archived' }],
    [{ ...row, media_copy: [] }, parent],
    [{ ...row, media_copy: row.media_copy.slice(0, 1) }, parent],
    [{ ...row, services: [false] }, parent],
    [{ ...row, quote_attribution: '' }, parent],
  ]) {
    const expectedDetail = copy === row && original === parent;
    const expectedSummary = expectedDetail || (copy.status === 'published' && original.status === 'published' &&
      copy.source_updated_at === original.updated_at && copy.project_id === original.id && copy.media_copy.length > 0);
    assert.equal(browser.validDetailTranslation(copy, original), expectedDetail);
    assert.equal(publicProjectTranslation(copy, original, true), expectedDetail);
    assert.equal(Boolean(browser.localizeSummary(original, copy).translated), expectedSummary);
    assert.equal(publicProjectTranslation(copy, original), expectedSummary);
  }
});
