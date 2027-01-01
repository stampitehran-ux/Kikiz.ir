// Linux, disposable fixtures only. No import/export options, external DB or hosted storage.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createCipheriv, createDecipheriv, createHash, randomBytes, randomInt, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

if (process.argv.length !== 2 || process.platform !== 'linux' || process.getuid() === 0) {
  console.error('Run as an unprivileged Linux user, with no arguments.')
  process.exit(2)
}

process.umask(0o077)
const repo = fileURLToPath(new URL('../', import.meta.url))
const work = mkdtempSync('/tmp/kikiz-recovery-')
const backup = join(work, 'checkpoint')
const names = ['database.dump', 'project-media/qa-recovery/draft.png', 'project-media/qa-recovery/public.png']
const id = randomUUID()
const key = randomBytes(32)
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const stage = label => console.log('Recovery drill:', label)

// No inherited PG*, service files, credentials or external hosts. Each isolated
// cluster has a random port, loopback-only binding and a fresh SCRAM password.
function cluster(label, run) {
  const home = join(work, label)
  const data = join(home, 'data')
  mkdirSync(home)
  const env = {
    PATH: process.env.PATH, HOME: home, LC_ALL: 'C', PGHOST: '127.0.0.1', PGPORT: String(randomInt(49152, 65536)),
    PGDATABASE: 'postgres', PGUSER: 'postgres', PGPASSWORD: randomBytes(32).toString('hex'),
    PGCONNECT_TIMEOUT: '5'
  }
  function tool(command, args, input) {
    const child = spawnSync(command, args, { env, cwd: home, input, maxBuffer: 32 * 1024 * 1024 })
    // Keep SQL, data, environment and tool stderr out of CI output.
    if (child.status !== 0) {
      const state = child.stderr?.toString().match(/(?:ERROR|FATAL):\s+([A-Z0-9]{5}):/)?.[1]
      throw new Error(label + ' ' + command + ' failed ' + (state ?? child.error?.code ?? child.status))
    }
    return child.stdout
  }
  const sql = text => tool('psql', ['-X', '-w', '-Atq', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose'], text).toString().trim()
  const passwordFile = join(home, 'init-password')
  writeFileSync(passwordFile, env.PGPASSWORD + '\n', { flag: 'wx' })
  tool('initdb', ['-D', data, '--locale=C', '-E', 'UTF8', '-U', 'postgres',
    '--auth=scram-sha-256', '--pwfile=' + passwordFile])
  unlinkSync(passwordFile)
  tool('pg_ctl', ['-D', data, '-o', '-c unix_socket_directories= -h 127.0.0.1 -p ' + env.PGPORT, '-l', join(home, 'server.log'), '-w', 'start'])
  try {
    assert.equal(sql("select current_setting('data_directory')"), data)
    assert.equal(sql("select current_setting('listen_addresses') = '127.0.0.1' and inet_server_addr() = inet '127.0.0.1'"), 't')
    stage(label + ' PostgreSQL ' + sql('show server_version').split(' ')[0] + ', loopback only')
    return run(sql, tool)
  } finally {
    tool('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop'])
  }
}

// Names are a fixed allowlist. Paths and keys never come from a manifest.
function seal(name, bytes) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from(id + '/' + name))
  return Buffer.concat([iv, cipher.update(bytes), cipher.final(), cipher.getAuthTag()])
}
function open(name, packet) {
  const cipher = createDecipheriv('aes-256-gcm', key, packet.subarray(0, 12))
  cipher.setAAD(Buffer.from(id + '/' + name))
  cipher.setAuthTag(packet.subarray(-16))
  return Buffer.concat([cipher.update(packet.subarray(12, -16)), cipher.final()])
}
function inventory(files) {
  return files.map((bytes, i) => ({ name: names[i], size: bytes.length, sha256: hash(bytes) }))
}
function snapshot(sql, testDrift = false) {
  const query = `select jsonb_build_object(
    'users', (select jsonb_agg(u order by id) from auth.users u),
    'projects', (select jsonb_agg(p order by id) from public.projects p),
    'audit', (select jsonb_agg(a order by id) from public.project_audit_log a),
    'bucket', (select to_jsonb(b) from storage.buckets b where id='project-media'),
    'objects', (select jsonb_agg(o order by name) from storage.objects o)
  )`
  if (!testDrift) return sql(query)
  return sql(`begin;
    update storage.objects set name='qa-recovery/unmatched.png' where name='qa-recovery/draft.png';
    ${query};
    rollback;`)
}
function media(dir, rows) {
  const state = JSON.parse(rows)
  assert.equal(state.bucket.public, false)
  assert.equal(state.users.length, 1)
  assert.equal(state.audit.length, 2)
  assert.deepEqual(state.objects.map(o => o.bucket_id + '/' + o.name), names.slice(1))
  assert.deepEqual(state.projects.map(p => 'project-media/' + p.hero_media_path).sort(), names.slice(1))
  const keys = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(entry => !entry.isDirectory()).map(entry => {
      assert(entry.isFile())
      return join(entry.parentPath, entry.name).slice(dir.length + 1)
    }).sort()
  assert.deepEqual(keys, names.slice(1))
  return keys.map(name => readFileSync(join(dir, name)))
}

function createBackup(sql, tool) {
  sql(readFileSync(join(repo, 'supabase/tests/bootstrap_test_db.sql')))
  const migrations = join(repo, 'supabase/migrations')
  const entries = readdirSync(migrations, { withFileTypes: true }).filter(f => f.name.endsWith('.sql'))
  assert(entries.every(f => f.isFile() && /^\d{14}_[a-z0-9_]+\.sql$/.test(f.name)))
  for (const file of entries.map(f => f.name).sort()) {
    if (file.endsWith('_seed_empty_kikiz_project_records.sql')) continue
    sql(readFileSync(join(migrations, file)))
  }
  sql(readFileSync(join(repo, 'supabase/tests/recovery/seed.sql')))
  const dir = join(work, 'original')
  mkdirSync(join(dir, 'project-media/qa-recovery'), { recursive: true })
  // Two distinct 1x1 synthetic PNGs, independent of Storage metadata.
  writeFileSync(join(dir, names[1]), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMQVDIGAACuAGcVHqFfAAAAAElFTkSuQmCC', 'base64'))
  writeFileSync(join(dir, names[2]), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNYtfsMAAREAjLFENlZAAAAAElFTkSuQmCC', 'base64'))
  const rows = snapshot(sql)
  const files = [tool('pg_dump', ['-w', '-Fc', '--no-tablespaces', 'postgres']), ...media(dir, rows)]
  const manifest = { version: 1, id, rows: hash(rows), files: inventory(files) }
  mkdirSync(backup)
  files.forEach((bytes, i) => writeFileSync(join(backup, i + '.enc'), seal(names[i], bytes)))
  writeFileSync(join(backup, 'manifest.enc'), seal('manifest', Buffer.from(JSON.stringify(manifest))))
}

function readBackup() {
  const manifest = JSON.parse(open('manifest', readFileSync(join(backup, 'manifest.enc'))))
  assert.equal(manifest.version, 1)
  assert.equal(manifest.id, id)
  const files = names.map((name, i) => open(name, readFileSync(join(backup, i + '.enc'))))
  assert.deepEqual(inventory(files), manifest.files)
  return { manifest, files }
}

function restore(sql, tool) {
  const { manifest, files } = readBackup()
  // pg_dump excludes cluster-global roles. Provision the known NOLOGIN fixtures only.
  sql('create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;')
  tool('pg_restore', ['-w', '--single-transaction', '--exit-on-error', '-d', 'postgres'], files[0])
  const rows = snapshot(sql)
  assert.equal(hash(rows), manifest.rows)
  const dir = join(work, 'restored')
  mkdirSync(join(dir, 'project-media/qa-recovery'), { recursive: true })
  const verify = () => assert.deepEqual(inventory([files[0], ...media(dir, snapshot(sql))]), manifest.files)
  writeFileSync(join(dir, names[1]), files[1])
  assert.throws(verify, assert.AssertionError)
  writeFileSync(join(dir, names[2]), files[1])
  assert.throws(verify, assert.AssertionError)
  writeFileSync(join(dir, names[2]), files[2])
  verify()
  const mismatch = snapshot(sql, true)
  assert.throws(() => media(dir, mismatch), assert.AssertionError)
  assert.equal(hash(snapshot(sql)), manifest.rows)
  stage('PASS missing, substituted and unreferenced metadata rejected, two media checksums verified')
  sql(readFileSync(join(repo, 'supabase/tests/recovery/roles.sql')))
  assert.equal(hash(snapshot(sql)), manifest.rows)
  verify()
  stage('PASS Auth fixture, RLS, grants, private bucket, manager audit and rollback')
}

try {
  cluster('source', createBackup)
  // Exercise authentication failure on copies of our own temporary artifacts.
  for (const file of ['manifest.enc', '0.enc', '1.enc']) {
    const path = join(backup, file)
    const saved = readFileSync(path)
    const damaged = Buffer.from(saved)
    damaged[12] ^= 1
    writeFileSync(path, damaged)
    assert.throws(readBackup)
    writeFileSync(path, saved)
  }
  readBackup()
  stage('PASS corrupted manifest, dump and object rejected before restore')
  cluster('target', restore)
} catch (error) {
  console.error('Synthetic recovery failed:', error instanceof assert.AssertionError ? 'verification mismatch' : error.message.split('\n')[0])
  process.exitCode = 1
} finally {
  key.fill(0)
  if (['source', 'target'].some(name => existsSync(join(work, name, 'data/postmaster.pid')))) {
    console.error('Cluster shutdown unconfirmed. Inspect only the disposable drill location:', work)
    process.exitCode = 1
  } else {
    rmSync(work, { recursive: true })
  }
}
