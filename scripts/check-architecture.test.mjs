import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { checkImports } from './check-architecture.mjs';

async function fixture(t, files) {
  const root = await mkdtemp(join(tmpdir(), 'kikiz-imports-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const config = {
    compilerOptions: { moduleResolution: 'bundler', module: 'ESNext', jsx: 'react-jsx' },
    include: ['src'],
  };
  for (const [name, source] of Object.entries({ ...files, 'tsconfig.app.json': JSON.stringify(config) })) {
    const path = join(root, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, source);
  }
  return checkImports(root);
}

test('allows the explicit lazy admin route and erases type-only edges', async t => {
  const result = await fixture(t, {
    'src/App.tsx': "import('./admin/AdminTeamPage'); import('./public')",
    'src/public.ts': "import { type Manager } from './admin/AdminTeamPage'; export const value = 1",
    'src/admin/AdminTeamPage.tsx': "export interface Manager {}; export { value } from '../public'",
  });
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.edges.map(edge => edge.kind), ['lazy', 'lazy', 're-export']);
});

test('finds a lazy cycle through shared code and a privileged module', async t => {
  const result = await fixture(t, {
    'src/public.ts': "import './lib/shared'",
    'src/lib/shared.ts': "import('../admin/AdminTeamPage')",
    'src/admin/AdminTeamPage.tsx': "export * from '../public'",
  });
  assert.equal(result.errors.length, 2);
  assert.match(result.errors.join('\n'), /src\/lib\/shared.ts:1 -> src\/admin\/AdminTeamPage.tsx \(lazy\) crosses/);
  assert.match(result.errors.join('\n'), /cycle src\/admin\/AdminTeamPage.tsx -> src\/public.ts -> src\/lib\/shared.ts -> src\/admin\/AdminTeamPage.tsx/);
});

test('rejects eager admin imports and module specifiers it cannot follow', async t => {
  const result = await fixture(t, {
    'src/App.tsx': "import './AdminProjectsPage'; import(variable); import('./missing')",
    'src/AdminProjectsPage.tsx': 'export {}',
  });
  assert.equal(result.errors.length, 3);
  assert.match(result.errors[0], /static.*crosses/);
  assert.match(result.errors[1], /nonliteral lazy/);
  assert.match(result.errors[2], /unresolved .\/missing/);
});
