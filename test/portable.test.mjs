import assert from 'node:assert/strict'
import test from 'node:test'
import { activeScope, parseSources, source } from '../src/sources.ts'
import { allowsPassword, listRepositories, sessionUser } from '../src/api.ts'
import { migratePreferences } from '../src/storage.ts'

test('the rename carries browser preferences forward without replacing newer choices', () => {
  const prefs = JSON.stringify({ 'team/app': { IsStarred: true, IsBookmarked: true } })
  const items = new Map([['zot-ui:language', 'zh-CN'], ['zot-ui:preferences:v1', prefs]])
  const storage = {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: key => items.delete(key),
  }
  migratePreferences(storage)
  assert.equal(items.get('zot-glaze-ui:language'), 'zh-CN')
  assert.equal(items.get('zot-glaze-ui:preferences:v1'), prefs)
  assert.equal(items.size, 2)
  items.set('zot-ui:language', 'en')
  migratePreferences(storage)
  assert.equal(items.get('zot-glaze-ui:language'), 'zh-CN')
  items.delete('zot-glaze-ui:language')
  migratePreferences(storage)
  assert.equal(items.has('zot-glaze-ui:language'), false)
})

test('source mappings are opt-in, match path segments and prefer the longest prefix', () => {
  const rules = parseSources([
    { prefix: 'team', kind: 'local' },
    { prefix: 'team/cache', kind: 'cache', label: 'Mirror' },
  ])
  assert.equal(source('library/app', []).scope, 'other')
  assert.equal(source('team/app', rules).scope, 'local')
  assert.equal(source('team', rules).scope, 'local')
  assert.equal(source('team-b/app', rules).scope, 'other')
  assert.equal(source('team/cache/app', rules).label, 'Mirror')
  assert.equal(source('team/cached', rules).scope, 'local')
  assert.equal(activeScope('cache', false), 'all')
  assert.equal(activeScope('untagged', true), 'all')
})

test('source configuration rejects malformed or ambiguous rules', () => {
  const rule = { prefix: 'org', kind: 'local' }
  for (const input of [null, [null], [rule, rule], [{ ...rule, prefix: 'a/../b' }],
    [{ ...rule, kind: 'unknown' }], [{ ...rule, label: ' ' }]]) {
    assert.throws(() => parseSources(input), /ui.config.json/)
  }
})

test('password form is restricted to HTTPS or loopback and reads only the user cookie', () => {
  for (const origin of ['https://example.org', 'http://localhost:5000', 'http://127.0.0.1', 'http://[::1]']) {
    assert.ok(allowsPassword(new URL(origin)))
  }
  for (const origin of ['http://example.org', 'http://localhost.example.org', 'file:///']) {
    assert.equal(allowsPassword(new URL(origin)), false)
  }
  assert.equal(sessionUser('some_user=other; user=alice; data=1'), 'alice')
  assert.equal(sessionUser('some_user=other'), '')
})

test('larger catalogs use bounded same-origin requests and preserve catalog order', async t => {
  const names = Array.from({ length: 61 }, (_, i) => 'team/image-' + i)
  let active = 0
  let peak = 0
  t.mock.method(globalThis, 'fetch', async (path, init) => {
    assert.equal(init.headers.get('X-ZOT-API-CLIENT'), 'zot-ui')
    assert.equal(init.credentials, 'same-origin')
    assert.equal(init.redirect, 'error')
    if (path.startsWith('/v2/_catalog?')) return Response.json({ repositories: names })
    assert.equal(path, '/v2/_zot/ext/search')
    const { variables } = JSON.parse(init.body)
    assert.ok(Object.keys(variables).length <= 8)
    peak = Math.max(peak, ++active)
    await new Promise(resolve => setTimeout(resolve, variables.r0.endsWith('0') ? 8 : 1))
    active--
    const data = Object.fromEntries(Object.entries(variables).map(([key, Name]) => [key, { Summary: { Name }, Images: null }]))
    return Response.json({ data })
  })
  const list = await listRepositories(new AbortController().signal)
  assert.equal(peak, 3)
  assert.deepEqual(list.map(r => r.Summary.Name), names)
  assert.ok(list.every(r => Array.isArray(r.Images)))
})
