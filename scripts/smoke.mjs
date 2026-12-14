// Start only a fresh local registry. Never take an existing registry URL.
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { listRepositories, imageDetail, registryInfo, repository, deleteTag, sessionClient, signIn, signOut, togglePreference } from '../src/api.ts'

const [target, flag] = process.argv.slice(2)
const docker = target === '--docker'
const auth = !docker && flag === '--auth'
const demo = !docker && flag === '--demo'
const binary = resolve(target ?? 'out/' + process.platform + '-' + (process.arch === 'x64' ? 'amd64' : process.arch) + '/zot')
const rawFetch = globalThis.fetch
const username = 'sample'
const password = randomBytes(24).toString('hex')
const cookies = new Map()
const signal = AbortSignal.timeout(90000)
let origin, child, container, logs = ''
const directory = await mkdtemp(join(tmpdir(), 'zot-glaze-ui-smoke-'))
const read = path => readFile(path, 'utf8')
const sha256 = buf => 'sha256:' + createHash('sha256').update(buf).digest('hex')
const dockerCLI = (...args) => execFileSync('docker', args, { encoding: 'utf8', timeout: 60000 }).trim()

async function start() {
  if (docker) {
    assert.ok(flag && !flag.startsWith('-'), 'Specify a local Docker image tag')
    container = dockerCLI('run', '--pull=never', '--rm', '-d', '-p', '127.0.0.1::5000',
      '--mount', 'type=volume,destination=/var/lib/registry', flag)
    const address = dockerCLI('port', container, '5000/tcp')
    assert.match(address, /^127\.0\.0\.1:\d+$/)
    origin = 'http://' + address
    return
  }
  const socket = createServer()
  socket.listen(0, '127.0.0.1')
  await once(socket, 'listening')
  const port = socket.address().port
  await new Promise(resolve => socket.close(resolve))
  origin = 'http://127.0.0.1:' + port
  const config = JSON.parse(await read('config/local.json'))
  config.http.address = '127.0.0.1'
  config.http.port = String(port)
  config.storage = { rootDirectory: join(directory, 'registry') }
  if (auth) {
    const path = join(directory, 'htpasswd')
    const entry = execFileSync('htpasswd', ['-inB', '-C', '5', username], { input: password + '\n' })
    await writeFile(path, entry, { mode: 0o600 })
    config.http.auth = { htpasswd: { path } }
  }
  const configFile = join(directory, 'config.json')
  await writeFile(configFile, JSON.stringify(config))
  child = spawn(binary, ['serve', configFile], { cwd: directory, stdio: ['ignore', 'pipe', 'pipe'] })
  for (const stream of [child.stdout, child.stderr]) stream.on('data', b => { logs = (logs + b).slice(-1600) })
  child.on('error', err => { logs = err.message })
}

async function waitForUI() {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (child && (child.exitCode !== null || !child.pid)) throw new Error('zot failed to start: ' + logs)
    try {
      const res = await rawFetch(origin + '/', { signal: AbortSignal.timeout(800) })
      if (res.ok) {
        assert.equal(await res.text(), await read('build/index.html'), 'embedded UI differs from the current build')
        return
      }
    } catch (err) {
      if (err instanceof assert.AssertionError) throw err
    }
    await delay(100)
  }
  throw new Error('No embedded UI at ' + origin + ' ' + logs)
}

async function sameOrigin(path, init = {}) {
  const url = new URL(path, origin)
  assert.equal(url.origin, origin)
  const headers = new Headers(init.headers)
  if (cookies.size) headers.set('Cookie', [...cookies].map(([k, v]) => k + '=' + v).join('; '))
  const response = await rawFetch(url, { signal, ...init, headers, redirect: 'error' })
  for (const header of response.headers.getSetCookie()) {
    const [item] = header.split(';')
    const at = item.indexOf('=')
    if (item.slice(at + 1)) cookies.set(item.slice(0, at), item.slice(at + 1))
    else cookies.delete(item.slice(0, at))
  }
  return response
}

async function seed(name, index) {
  const created = new Date(Date.now() - (index + 1) * 3_600_000).toISOString()
  const config = JSON.stringify({
    architecture: index % 3 === 0 ? 'arm64' : 'amd64', os: 'linux', created,
    config: { Labels: { 'org.opencontainers.image.title': name } },
    rootfs: { type: 'layers', diff_ids: [] }, history: [],
  })
  const digest = sha256(config)
  const upload = await fetch('/v2/' + name + '/blobs/uploads/', { method: 'POST' })
  assert.equal(upload.status, 202)
  const url = new URL(upload.headers.get('location'), origin)
  url.searchParams.set('digest', digest)
  const blob = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: config })
  assert.equal(blob.status, 201)
  const mediaType = 'application/vnd.oci.image.manifest.v1+json'
  const manifest = JSON.stringify({ schemaVersion: 2, mediaType,
    config: { mediaType: 'application/vnd.oci.image.config.v1+json', digest, size: Buffer.byteLength(config) }, layers: [] })
  const tags = index === 0 ? ['stable', 'v1.2.0'] : [index % 2 ? 'v2.3.' + index : 'latest']
  for (const tag of tags) {
    const res = await fetch('/v2/' + name + '/manifests/' + tag,
      { method: 'PUT', headers: { 'Content-Type': mediaType }, body: manifest })
    assert.equal(res.status, 201, name + ' ' + await res.text())
  }
  return sha256(manifest)
}

async function verify() {
  globalThis.fetch = sameOrigin
  globalThis.location = new URL(origin)
  globalThis.document = { get cookie() { return 'user=' + (cookies.get('user') ?? '') } }
  const index = await read('build/index.html')
  for (const path of ['/home', '/explore', '/image/team%2Fweb', '/image/team%2Fweb/tag/stable', '/login', '/user']) {
    const res = await fetch(path)
    assert.equal(res.status, 200, path)
    assert.equal(await res.text(), index, path)
  }
  for (const [, path] of index.matchAll(/(?:src|href)="(\/[^"]+)"/g)) {
    const res = await fetch(path)
    assert.equal(res.status, 200, path)
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), await readFile('build' + path), path)
  }
  const info = await registryInfo(signal)
  assert.match(info.releaseTag, /^v2\.1\./)
  if (auth) {
    assert.ok(info.http.auth.htpasswd)
    await assert.rejects(listRepositories(signal), e => e.code === 'forbidden')
    await signIn(username, password)
    assert.ok(cookies.has('session'))
    assert.equal(cookies.get('user'), username)
  }
  assert.deepEqual(await listRepositories(signal), [])
  if (auth) {
    const userFetch = globalThis.fetch
    globalThis.fetch = (path, options) => {
      const headers = new Headers(options?.headers)
      headers.set('X-ZOT-API-CLIENT', sessionClient)
      return userFetch(path, { ...options, headers })
    }
  }
  const names = ['team/web', 'platform/api', 'edge/gateway', 'observability/metrics', 'library/postgres',
    'library/redis', 'build/runner', 'infra/backup', 'tools/cli', 'team/worker', 'platform/search',
    'infra/proxy', 'build/frontend', 'edge/cache', 'platform/queue', 'monitoring/agent', 'tools/report']
  const digests = []
  for (const [index, name] of names.entries()) digests.push(await seed(name, index))
  const repos = await listRepositories(signal)
  assert.deepEqual(repos.map(r => r.Summary.Name).sort(), [...names].sort())
  const repo = await repository(names[0], signal)
  assert.equal(repo.Images.length, 2)
  assert.equal((await imageDetail(names[0] + ':stable', signal)).Digest, digests[0])
  if (auth) {
    await togglePreference(names[0], 'toggleStar')
    assert.equal((await repository(names[0], signal)).Summary.IsStarred, true)
  }
  const tag = repo.Images.find(t => t.Tag === 'v1.2.0')
  if (tag.IsDeletable && !demo) {
    await deleteTag(names[0], tag)
    assert.deepEqual((await repository(names[0], signal)).Images.map(t => t.Tag), ['stable'])
  }
  if (auth) {
    await signOut()
    await assert.rejects(listRepositories(signal), e => e.code === 'forbidden')
  }
  if (docker) dockerCLI('exec', container, '/usr/bin/zot', 'healthcheck', '/etc/zot/config.json')
  console.log('OK', info.releaseTag, auth ? 'htpasswd, user preferences, logout' : 'anonymous',
    '· embedded HTML + assets · 6 deep links ·', names.length, 'OCI repositories · image metadata',
    tag.IsDeletable && !demo ? '· single-tag deletion' : '')
  if (demo) {
    console.log('Temporary demo at ' + origin + ' (Ctrl-C to stop)')
    await new Promise(resolve => {
      process.once('SIGINT', resolve)
      process.once('SIGTERM', resolve)
      child.once('exit', resolve)
    })
  }
}

try {
  await start()
  await waitForUI()
  await verify()
} finally {
  if (child?.pid && child.exitCode === null && child.signalCode === null) {
    const closed = once(child, 'exit')
    child.kill('SIGTERM')
    const timeout = setTimeout(() => child.kill('SIGKILL'), 5000)
    await closed
    clearTimeout(timeout)
  }
  if (container) dockerCLI('stop', '--time', '3', container)
  await rm(directory, { recursive: true, force: true })
}
