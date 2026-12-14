import type { CVEPage, ImageDetail, Repository, Tag } from './types.ts'
import { validRepositoryName } from './sources.ts'
import { RegistryError } from './errors.ts'

// Zot checks this exact protocol value before accepting browser sessions.
export const sessionClient = 'zot-ui'

async function request(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  headers.set('X-ZOT-API-CLIENT', sessionClient)
  const response = await fetch(path, {
    ...init, headers, credentials: 'same-origin', redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.any([AbortSignal.timeout(25000), ...(init.signal ? [init.signal] : [])]),
  })
  if (!response.ok) {
    const code = response.status === 404 ? 'missing' :
      [401, 403].includes(response.status) ? 'forbidden' : 'request'
    throw new RegistryError(code, `HTTP ${response.status}`)
  }
  if (response.headers.get('content-type')?.includes('text/html')) {
    throw new RegistryError('unavailable')
  }
  return response
}

async function gql<T>(query: string, variables: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
  const res = await request('/v2/_zot/ext/search', {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  const { data, errors } = await res.json()
  if (errors?.length || !data) throw new RegistryError('query', errors?.[0]?.message)
  return data
}

const signatures = 'IsSigned SignatureInfo { Tool IsTrusted Author }'
const metadata = `${signatures} Vendor Title Description Source Documentation Licenses Authors Labels`
const tagFields = `RepoName Tag Digest Size LastUpdated TaggedTimestamp IsDeletable IsSigned
  DownloadCount ArtifactType Vendor Manifests { Digest Size Platform { Os Arch } }`
const repoFields = `Summary { Name Size LastUpdated DownloadCount StarCount IsStarred IsBookmarked
  Platforms { Os Arch } NewestImage { Tag Digest ${metadata} } }
  Images { ${tagFields} }`
const refs = 'Referrers { Digest ArtifactType MediaType Size Annotations { Key Value } }'

export async function repository(name: string, signal?: AbortSignal) {
  const result = await gql<{ repo: Repository }>(
    `query($name:String!) { repo:ExpandedRepoInfo(repo:$name) { ${repoFields} } }`, { name }, signal)
  if (!result.repo?.Summary?.Name) throw new RegistryError('missingRepo')
  return normalizeRepository(result.repo)
}

// The search index omits repositories without tags, including digest-only pull-through caches.
async function catalog(signal: AbortSignal) {
  const names = new Set<string>()
  let path = '/v2/_catalog?n=100'
  do {
    const res = await request(path, { signal })
    const { repositories } = await res.json()
    const before = names.size
    for (const name of repositories ?? []) names.add(name)
    const next = res.headers.get('link')?.match(/<([^>]+)>;\s*rel="?next"?/i)?.[1]
    if (!next) break
    if (names.size === before) throw new RegistryError('pagination')
    const url = new URL(next, res.url)
    if (url.pathname !== '/v2/_catalog') throw new RegistryError('pagination')
    path = url.pathname + url.search
  } while (path)
  return [...names]
}

function normalizeRepository(repo: Repository) {
  repo.Images ??= []
  for (const tag of repo.Images) tag.Manifests ??= []
  return repo
}

export async function listRepositories(signal: AbortSignal) {
  const names = await catalog(signal)
  const repos: Repository[] = []
  // Keep each request under the upstream search extension's query complexity limit.
  const batchSize = 8
  const batches = Array.from({ length: Math.ceil(names.length / batchSize) },
    (_, i) => names.slice(i * batchSize, (i + 1) * batchSize))
  async function expand(batch: string[]) {
    signal.throwIfAborted()
    const vars = Object.fromEntries(batch.map((name, n) => ['r' + n, name]))
    const keys = Object.keys(vars)
    const args = keys.map(k => `$${k}:String!`).join(',')
    const fields = keys.map(k => `${k}:ExpandedRepoInfo(repo:$${k}) { ${repoFields} }`).join('\n')
    const data = await gql<Record<string, Repository>>(`query(${args}) { ${fields} }`, vars, signal)
    return keys.map(key => {
      if (!data[key]?.Summary?.Name) throw new RegistryError('metadata', vars[key])
      return normalizeRepository(data[key])
    })
  }
  // Keep both parallelism and result order independent of registry size.
  const concurrency = 3
  for (let i = 0; i < batches.length; i += concurrency) {
    const group = await Promise.all(batches.slice(i, i + concurrency).map(expand))
    repos.push(...group.flat())
  }
  return repos
}

export type RegistryAuth = {
  htpasswd?: object
  ldap?: object
  openid?: { providers?: Record<string, { name?: string }> }
}

export async function registryInfo(signal: AbortSignal): Promise<{ releaseTag: string; http?: { auth?: RegistryAuth } }> {
  return (await request('/v2/_zot/ext/mgmt', { signal })).json()
}

// Zot owns the session. The user cookie is a display hint only.
export function sessionUser(cookies: string) {
  return cookies.split(/;\s*/).find(part => part.startsWith('user='))?.slice(5) || ''
}

export function allowsPassword(url: URL) {
  return url.protocol === 'https:' || (url.protocol === 'http:' &&
    ['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname))
}

export async function signIn(username: string, password: string) {
  if (!allowsPassword(new URL(location.href))) throw new RegistryError('secureLogin')
  if (!username || username.includes(':') || !password) throw new RegistryError('login')
  const bytes = new TextEncoder().encode(username + ':' + password)
  const token = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''))
  await request('/v2/', { headers: { Authorization: 'Basic ' + token } })
  if (!sessionUser(document.cookie)) throw new RegistryError('session')
}

export async function signOut() {
  await request('/zot/auth/logout', { method: 'POST' })
}

export async function imageDetail(image: string, signal: AbortSignal) {
  const result = await gql<{ Image: ImageDetail }>(`query($image:String!) {
    Image(image:$image) { ${tagFields} ${metadata} ${refs}
      MediaType PushTimestamp LastPullTimestamp PushedBy
      Manifests { ConfigDigest ArtifactType DownloadCount LastUpdated ${signatures} ${refs}
        Layers { Size Digest }
        History { Layer { Size Digest } HistoryDescription { Created CreatedBy Author Comment EmptyLayer } }
      }
    }
  }`, { image }, signal)
  if (!result.Image?.Digest) throw new RegistryError('missingImage')
  result.Image.Manifests ??= []
  return result.Image
}

export type Relation = 'BaseImageList' | 'DerivedImageList'
export const pageSize = 25

export async function relatedImages(field: Relation, image: string, digest: string, page: number, signal: AbortSignal) {
  const data = await gql<{ list: { Results: Tag[]; Page: { TotalCount: number } } }>(`
    query($image:String!, $digest:String, $page:PageInput) {
      list:${field}(image:$image,digest:$digest,requestedPage:$page) {
        Page { TotalCount } Results { ${tagFields} }
      }
    }`, { image, digest, page: { limit: pageSize, offset: page * pageSize } }, signal)
  return data.list
}

export async function vulnerabilities(image: string, search: string, exclude: string, severity: string, page: number, signal: AbortSignal) {
  try {
    const data = await gql<{ list: CVEPage }>(`query($image:String!, $page:PageInput,
      $search:String, $exclude:String, $severity:String) {
      list:CVEListForImage(image:$image, requestedPage:$page, searchedCVE:$search,
        excludedCVE:$exclude, severity:$severity) {
        Page { TotalCount }
        Summary { Count CriticalCount HighCount MediumCount LowCount UnknownCount }
        CVEList { Id Title Description Severity Reference
          PackageList { Name InstalledVersion FixedVersion PackagePath } }
      }
    }`, { image, search, exclude, severity, page: { limit: pageSize, offset: page * pageSize } }, signal)
    return data.list
  } catch (error) {
    if (error instanceof RegistryError && /cve search is disabled/i.test(error.message)) return null
    throw error
  }
}

export async function togglePreference(repo: string, action: 'toggleStar' | 'toggleBookmark') {
  const params = new URLSearchParams({ repo, action })
  await request('/v2/_zot/ext/userprefs?' + params, { method: 'PUT' })
}

export function deletePath(name: string, tag: string) {
  if (!validRepositoryName(name) ||
      !/^[\w][\w.-]{0,127}$/.test(tag)) throw new RegistryError('invalidTag')
  return `/v2/${name}/manifests/${tag}`
}

// Deleting a digest can affect other tags. Only send the tag confirmed in the dialog.
export async function deleteTag(name: string, tag: Tag) {
  const path = deletePath(name, tag.Tag)
  const fresh = (await repository(name)).Images.find(item => item.Tag === tag.Tag)
  if (!tag.IsDeletable || !fresh?.IsDeletable || fresh.Digest !== tag.Digest)
    throw new RegistryError('tagChanged')
  const res = await request(path, { method: 'DELETE' })
  if (res.status !== 202) throw new RegistryError('deleteFailed')
}
