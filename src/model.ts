import { activeScope, source, sourceRules } from './sources.ts'
import { messages } from './i18n/index.ts'
import type { Manifest, Platform, Repository, Tag } from './types.ts'

export function repoPath(name: string) {
  return '/image/' + encodeURIComponent(name)
}

export function tagPath(name: string, tag: string, digest?: string) {
  return `${repoPath(name)}/tag/${encodeURIComponent(tag)}` + (digest ? '?digest=' + encodeURIComponent(digest) : '')
}

export function formatSize(input: string | number | null | undefined) {
  if (input == null || input === '' || !Number.isFinite(Number(input))) return '—'
  const size = Number(input)
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const step = Math.min(units.length - 1, Math.floor(Math.log10(Math.max(size, 1)) / 3))
  return `${Number((size / 1000 ** step).toFixed(1))} ${units[step]}`
}

export function platformName(platform?: Platform | null) {
  return [platform?.Os, platform?.Arch].filter(Boolean).join('/')
}

export function knownPlatforms(manifests: Manifest[]) {
  const values = new Map<string, Platform>()
  for (const { Platform: p } of manifests) {
    if (p && (p.Os || p.Arch) && p.Os !== 'unknown' && p.Arch !== 'unknown') values.set(platformName(p), p)
  }
  return [...values.values()]
}

export function tagTime(tag: Tag) {
  return tag.TaggedTimestamp || tag.LastUpdated
}

export function shortTag(tag: string) {
  return /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(tag) ? tag.slice(0, 12) : tag
}

export function digestPreview(value: string) {
  return value.split(':').at(-1)!.slice(0, 12)
}

export function artifact(media: string | undefined) {
  return !!media && !['application/vnd.oci.image.config.v1+json', 'application/vnd.docker.container.image.v1+json'].includes(media)
}

export function pullCommand(tool: string, address: string, isArtifact = false) {
  switch (tool) {
    case 'Skopeo': return `skopeo copy docker://${address} dir:./image`
    case 'ORAS': return `oras pull ${address}`
    case 'Podman': return `podman ${isArtifact ? 'artifact ' : ''}pull ${address}`
    default: return `docker pull ${address}`
  }
}

function matchesDigest(name: string, digest: string, query: string) {
  return digest.includes(query) || (query.includes('@') && (name + '@' + digest).includes(query))
}

export function matchingTags(repo: Repository, term: string) {
  const q = term.toLowerCase().trim()
  return repo.Images.filter(t => {
    const ref = repo.Summary.Name + ':' + t.Tag
    return !q || ref.toLowerCase().includes(q) ||
      [t.Digest, ...t.Manifests.map(m => m.Digest)].some(d => matchesDigest(repo.Summary.Name, d, q))
  })
}

export function findRepos(repos: Repository[], params: URLSearchParams, rules = sourceRules) {
  const term = (params.get('search') || '').trim().toLowerCase()
  const scope = activeScope(params.get('scope'), rules.length > 0)
  const filters = params.getAll('filter')
  const os = params.getAll('os')
  const arch = params.getAll('arch')
  const extra = filters.filter(f => !['IsStarred', 'IsBookmarked', 'HasToBeSigned'].includes(f))
  const sortBy = params.get('sortby') || (term ? 'RELEVANCE' : 'UPDATE_TIME')
  const score = (name: string) => name === term ? 3 : name.split('/').at(-1) === term ? 2 : name.includes(term) ? 1 : 0
  return repos.filter(repo => {
    const s = repo.Summary
    if (scope === 'tagged' && !repo.Images.length) return false
    if (scope === 'untagged' && repo.Images.length) return false
    const origin = source(s.Name, rules)
    if ((scope === 'local' || scope === 'cache') && origin.scope !== scope) return false
    if (filters.includes('IsStarred') && !s.IsStarred) return false
    if (filters.includes('IsBookmarked') && !s.IsBookmarked) return false
    const labels = rules.length && term ? [origin.label, ...Object.values(messages).map(t => t.sources[origin.scope])] : []
    const all = !term || [s.Name, ...labels,
      s.NewestImage?.Description, s.NewestImage?.Vendor,
      s.NewestImage?.Title].some(v => v?.toLowerCase().includes(term))
    const tags = all ? repo.Images : matchingTags(repo, term)
    if (!all && !tags.length) return false
    const signed = filters.includes('HasToBeSigned')
    if (!signed && !os.length && !arch.length && !extra.length) return true
    return tags.some(t => (!signed || t.IsSigned) && (
      (!os.length && !arch.length && !extra.length) ||
      t.Manifests.some(({ Platform: p }) => p &&
        (!os.length || os.includes(p.Os || '')) &&
        (!arch.length || arch.includes(p.Arch || '')) &&
        extra.every(f => f === p.Os || f === p.Arch || f === p.Arch?.split('/')[0]))))
  }).sort(({ Summary: a, Images: x }, { Summary: b, Images: y }) => {
    const name = a.Name.localeCompare(b.Name)
    const recent = (Date.parse(b.LastUpdated || '') || 0) - (Date.parse(a.LastUpdated || '') || 0)
    switch (sortBy) {
      case 'ALPHABETIC_ASC': return name
      case 'ALPHABETIC_DSC': return -name
      case 'DOWNLOADS': return b.DownloadCount - a.DownloadCount || recent
      case 'STARS': return b.StarCount - a.StarCount || recent
      case 'SIZE': return Number(b.Size) - Number(a.Size) || name
      case 'TAGS': return y.length - x.length || name
      case 'RELEVANCE': return score(b.Name) - score(a.Name) || recent
      default: return recent || name
    }
  })
}

export function searchSuggestions(repos: Repository[], term: string) {
  const q = term.trim().toLowerCase()
  if (!q) return []
  return findRepos(repos, new URLSearchParams({ search: q })).slice(0, 6).flatMap(repo => {
    const name = repo.Summary.Name
    const items = [{ title: name, url: repoPath(name), tag: false }]
    if (!name.includes(q) || name === q) {
      for (const tag of matchingTags(repo, q).slice(0, 5)) {
        const digest = name === q ? undefined : tag.Manifests.find(m =>
          m.Digest !== tag.Digest && matchesDigest(name, m.Digest, q))?.Digest
        items.push({ title: name + ':' + tag.Tag, url: tagPath(name, tag.Tag, digest), tag: true })
      }
    }
    return items
  }).slice(0, 7)
}
