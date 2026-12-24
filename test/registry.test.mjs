import assert from 'node:assert/strict'
import test from 'node:test'
import { deletePath, deleteTag, listRepositories, togglePreference, vulnerabilities } from '../src/api.ts'
import {
  artifact, findRepos, formatSize, knownPlatforms, matchingTags, pullCommand, repoPath,
  searchSuggestions, shortTag, tagPath,
} from '../src/model.ts'

const tag = {
  Tag: 'latest', Digest: 'sha256:0000', IsDeletable: true, IsSigned: false,
  Manifests: [
    { Digest: 'sha256:1234', Platform: { Os: 'linux', Arch: 'amd64' } },
    { Digest: 'sha256:5678', Platform: { Os: 'linux', Arch: 'arm64/v8' } },
    { Digest: 'sha256:abcd', Platform: { Os: 'unknown', Arch: 'unknown' } },
  ],
}
const node = { Summary: { Name: 'library/node', DownloadCount: 2, IsStarred: true }, Images: [tag] }
const cache = { Summary: { Name: 'example.org/oci/node', DownloadCount: 0 }, Images: [] }
const app = {
  Summary: { Name: 'team/app', DownloadCount: 19, IsBookmarked: true },
  Images: [{ ...tag, Tag: 'build', IsSigned: true, Manifests: tag.Manifests.slice(0, 1) }],
}
const find = search => findRepos([node, app, cache], new URLSearchParams(search), [])

test('official paths preserve nested names and encode platform digests', () => {
  assert.equal(repoPath(cache.Summary.Name), '/image/example.org%2Foci%2Fnode')
  assert.equal(tagPath('a/b', 'edge', 'sha256:1234'), '/image/a%2Fb/tag/edge?digest=sha256%3A1234')
})

test('source, popularity, signed, bookmark and star filters', () => {
  assert.deepEqual(find('scope=tagged&sortby=DOWNLOADS'), [app, node])
  assert.deepEqual(find('scope=untagged'), [cache])
  assert.deepEqual(find('filter=IsStarred'), [node])
  assert.deepEqual(find('filter=IsBookmarked&filter=HasToBeSigned'), [app])
  assert.equal(find('sortby=DOWNLOADS')[0], app)
})

test('nested repository, full reference, tag, architecture and digest search', () => {
  assert.deepEqual(find('search=example.org/oci/node'), [cache])
  assert.deepEqual(find('search=library/node:latest'), [node])
  assert.deepEqual(find('search=Build'), [app])
  assert.deepEqual(find('search=5678'), [node])
  assert.deepEqual(find('search=library/node@sha256:0000'), [node])
  assert.deepEqual(find('os=linux&arch=arm64%2Fv8'), [node])
  assert.deepEqual(find('filter=arm64'), [node])
  assert.deepEqual(find('arch=arm64%2Fv8&search=build'), [])
  assert.equal(knownPlatforms(tag.Manifests).length, 2)
  assert.deepEqual(matchingTags(node, 'abcd'), [tag])
})

test('label formatting never truncates the command sent to the clipboard', () => {
  const id = 'abcdef1234'.repeat(4)
  assert.equal(shortTag(id), id.slice(0, 12))
  assert.equal(pullCommand('Docker', 'host/a/b:' + id), 'docker pull host/a/b:' + id)
  assert.equal(pullCommand('Skopeo', 'h/a:v1'), 'skopeo copy docker://h/a:v1 dir:./image')
  assert.equal(pullCommand('Podman', 'h/a:v1', true), 'podman artifact pull h/a:v1')
  assert.equal(artifact('application/vnd.oci.image.config.v1+json'), false)
  assert.equal(formatSize(1800000), '1.8 MB')
  assert.equal(formatSize(null), '—')
})

test('search suggestions keep full tag links and select the matching platform digest', () => {
  const repos = [node, app, cache]
  assert.deepEqual(searchSuggestions(repos, '  '), [])
  assert.deepEqual(searchSuggestions(repos, 'team/app:build'), [
    { title: 'team/app', url: '/image/team%2Fapp', tag: false },
    { title: 'team/app:build', url: '/image/team%2Fapp/tag/build', tag: true },
  ])
  for (const query of ['5678', 'SHA256:5678', 'library/node@sha256:5678']) {
    const hit = searchSuggestions(repos, query).find(item => item.tag)
    assert.equal(hit.url, '/image/library%2Fnode/tag/latest?digest=sha256%3A5678')
  }
  for (const query of ['library/node', 'sha256:0000', 'library/node@sha256:0000']) {
    const index = searchSuggestions(repos, query).find(item => item.title === 'library/node:latest')
    assert.equal(index.url, '/image/library%2Fnode/tag/latest')
  }
})

test('catalog follows the Link cursor on the same endpoint and retains untagged repos', async t => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (path, init) => {
    calls.push(path)
    if (calls.length === 1) {
      const first = Response.json({ repositories: ['library/node'] }, {
        headers: { link: '<https://elsewhere.invalid/v2/_catalog?last=library%2Fnode>; rel="next"' },
      })
      return Object.defineProperty(first, 'url', { value: 'https://registry.test' + path })
    }
    if (calls.length === 2) return Response.json({ repositories: [cache.Summary.Name] })
    assert.deepEqual(JSON.parse(init.body).variables, { r0: 'library/node', r1: cache.Summary.Name })
    return Response.json({ data: { r0: node, r1: cache } })
  })
  assert.deepEqual(await listRepositories(new AbortController().signal), [node, cache])
  assert.deepEqual(calls, ['/v2/_catalog?n=100', '/v2/_catalog?last=library%2Fnode', '/v2/_zot/ext/search'])
})

test('disabling CVE is distinct from a scan with zero results or a failed query', async t => {
  const args = ['library/node@sha256:1234', '', '', '', 0, new AbortController().signal]
  const errors = ['cve search is disabled', 'unexpected server error']
  t.mock.method(globalThis, 'fetch', async () => Response.json({ errors: [{ message: errors.shift() }] }))
  assert.equal(await vulnerabilities(...args), null)
  await assert.rejects(vulnerabilities(...args), /unexpected server error/)
})

test('unsafe or digest based delete paths are rejected before any request', () => {
  for (const label of ['', '../v2', 'sha256:abcd', '?latest', 'a/b', 'a'.repeat(129)])
    assert.throws(() => deletePath('library/node', label))
  for (const name of ['a//b', '../b', 'a/../b', '', '/library/node'])
    assert.throws(() => deletePath(name, 'tag'))
})

test('deletion rechecks permission and digest, then targets a single confirmed tag', async t => {
  const calls = []
  const candidates = [{ ...tag, IsDeletable: false }, { ...tag, Digest: 'sha256:other' }, tag]
  t.mock.method(globalThis, 'fetch', async (path, { method }) => {
    if (method === 'POST') return Response.json({ data: { repo: { ...node, Images: [candidates.shift()] } } })
    calls.push([method, path])
    return new Response(null, { status: 202 })
  })
  await assert.rejects(deleteTag('library/node', tag), /已变更/)
  await assert.rejects(deleteTag('library/node', tag), /已变更/)
  assert.deepEqual(calls, [])
  await deleteTag('library/node', tag)
  assert.deepEqual(calls, [['DELETE', '/v2/library/node/manifests/latest']])
})

test('authenticated preference actions send only a scoped PUT', async t => {
  t.mock.method(globalThis, 'fetch', async (path, { method }) => {
    assert.equal(path, '/v2/_zot/ext/userprefs?repo=library%2Fnode&action=toggleBookmark')
    assert.equal(method, 'PUT')
    return new Response(null)
  })
  await togglePreference('library/node', 'toggleBookmark')
})
