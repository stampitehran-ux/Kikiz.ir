import { relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const privileged = path => path.startsWith('src/admin/') ||
  path === 'src/AdminProjectsPage.tsx' || path === 'src/lib/admin-recovery.ts';

const adminRoutes = new Set([
  'src/AdminProjectsPage.tsx',
  'src/admin/AdminAnalyticsPage.tsx',
  'src/admin/AdminProjectTranslationsPage.tsx',
  'src/admin/AdminRecoveryPage.tsx',
  'src/admin/AdminSubmissionPage.tsx',
  'src/admin/AdminTeamPage.tsx',
  'src/admin/AdminWebsiteSettingsPage.tsx',
  'src/admin/AdminThinksPage.tsx',
  'src/admin/MediaLibrary.tsx',
]);

export function checkImports(root = process.cwd()) {
  const configPath = resolve(root, 'tsconfig.app.json');
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root, undefined, configPath);
  if (parsed.errors.length) {
    throw new Error(parsed.errors.map(error => ts.flattenDiagnosticMessageText(error.messageText, '\n')).join('\n'));
  }
  const display = file => relative(root, file).split(sep).join('/');
  const files = parsed.fileNames.filter(file => display(file).startsWith('src/') &&
    /\.[cm]?[jt]sx?$/.test(file) && !/\.d\.[cm]?ts$/.test(file)).sort();
  if (!files.length) throw new Error('No application source under src/');
  const graph = new Map(files.map(file => [display(file), []]));
  const errors = [];
  const cache = ts.createModuleResolutionCache(root, value => value, parsed.options);

  function inspect(node, source, file) {
    function add(specifier, kind) {
      const from = display(file);
      const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
      if (!specifier || !ts.isStringLiteralLike(specifier)) {
        errors.push(`${from}:${line}: nonliteral ${kind} cannot be checked`);
        return;
      }
      const name = specifier.text;
      if (/\.(css|svg|png|jpe?g|webp|woff2?)$/.test(name)) return;
      const module = ts.resolveModuleName(name, file, parsed.options, ts.sys, cache).resolvedModule;
      if (!module && name.startsWith('.')) {
        errors.push(`${from}:${line}: unresolved ${name}`);
        return;
      }
      if (!module || module.isExternalLibraryImport) return;
      // TypeScript can resolve a JS import to its declaration file.
      const runtimePath = name.startsWith('.') ? resolve(file, '..', name) : '';
      const target = /\.[cm]?jsx?$/.test(name) && runtimePath && ts.sys.fileExists(runtimePath)
        ? runtimePath : module.resolvedFileName;
      const to = display(target);
      const edge = { from, to, kind, line };
      graph.get(from).push(edge);
      const route = from === 'src/App.tsx' && kind === 'lazy' && adminRoutes.has(to);
      if (!privileged(from) && privileged(to) && !route) {
        errors.push(`${from}:${line} -> ${to} (${kind}) crosses the public/admin boundary`);
      }
    }

    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause;
      const bindings = clause?.namedBindings;
      const onlyTypes = clause?.isTypeOnly || (!clause?.name && bindings &&
        ts.isNamedImports(bindings) && bindings.elements.length > 0 &&
        bindings.elements.every(item => item.isTypeOnly));
      if (!onlyTypes) add(node.moduleSpecifier, 'static');
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      const clause = node.exportClause;
      const onlyTypes = node.isTypeOnly || (clause && ts.isNamedExports(clause) &&
        clause.elements.length > 0 && clause.elements.every(item => item.isTypeOnly));
      if (!onlyTypes) add(node.moduleSpecifier, 're-export');
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      add(node.arguments[0], 'lazy');
    } else if (ts.isNewExpression(node) && ts.isIdentifier(node.expression) &&
        node.expression.text === 'Worker') {
      const url = node.arguments?.[0];
      if (url && ts.isNewExpression(url) && ts.isIdentifier(url.expression) &&
          url.expression.text === 'URL' && url.arguments?.[1]?.getText(source) === 'import.meta.url') {
        add(url.arguments[0], 'worker');
      }
    }
    ts.forEachChild(node, child => inspect(child, source, file));
  }

  for (const file of files) {
    const source = ts.createSourceFile(file, ts.sys.readFile(file), ts.ScriptTarget.Latest, true);
    inspect(source, source, file);
  }

  const done = new Set();
  const stack = new Set();
  const path = [];
  function visit(from) {
    if (done.has(from)) return;
    stack.add(from);
    path.push(from);
    for (const edge of graph.get(from) ?? []) {
      if (stack.has(edge.to)) {
        const cycle = [...path.slice(path.indexOf(edge.to)), edge.to];
        errors.push(`${edge.from}:${edge.line}: cycle ${cycle.join(' -> ')}`);
      } else {
        visit(edge.to);
      }
    }
    path.pop();
    stack.delete(from);
    done.add(from);
  }
  for (const file of graph.keys()) visit(file);
  return { modules: graph.size, edges: [...graph.values()].flat(), errors };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const result = checkImports();
  for (const error of result.errors) console.error(error);
  const lazy = result.edges.filter(edge => edge.kind === 'lazy').length;
  console.log(`Architecture: ${result.modules} modules, ${result.edges.length} local references (${lazy} lazy), ${result.errors.length} issues`);
  if (process.argv.includes('--graph')) console.log(JSON.stringify(result.edges, null, 2));
  if (result.errors.length) process.exitCode = 1;
}
