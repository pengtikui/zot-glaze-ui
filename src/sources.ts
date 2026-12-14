import config from '../ui.config.json' with { type: 'json' }

type SourceRule = { prefix: string; kind: 'local' | 'cache'; label?: string }
const namespace = /^[a-z0-9]+(?:(?:[._]|__|-+)[a-z0-9]+)*(?:\/[a-z0-9]+(?:(?:[._]|__|-+)[a-z0-9]+)*)*$/

export function parseSources(input: unknown): SourceRule[] {
  if (!Array.isArray(input)) throw new Error('ui.config.json: sources must be an array')
  const seen = new Set<string>()
  const rules = input.map((rule, i): SourceRule => {
    if (!rule || typeof rule.prefix !== 'string' || !namespace.test(rule.prefix) ||
        !['local', 'cache'].includes(rule.kind) || seen.has(rule.prefix) ||
        (rule.label !== undefined && (typeof rule.label !== 'string' || !rule.label.trim()))) {
      throw new Error('ui.config.json: invalid or duplicate source at index ' + i)
    }
    seen.add(rule.prefix)
    return { prefix: rule.prefix, kind: rule.kind, label: rule.label?.trim() }
  })
  return rules.sort((a, b) => b.prefix.length - a.prefix.length)
}

export const sourceRules = parseSources(config.sources)
export const hasSources = sourceRules.length > 0

export function source(name: string, rules = sourceRules) {
  const match = rules.find(r => name === r.prefix || name.startsWith(r.prefix + '/'))
  const scope = match?.kind ?? 'other'
  const colors = ['lilac', 'sky', 'mint', 'peach', 'aqua'] as const
  const group = name.split('/')[0]
  let hash = 0
  for (const ch of group) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  const hue = scope === 'local' ? 'lilac' : scope === 'cache' ? 'sky' : colors[hash % colors.length]
  return { scope, hue, label: match?.label } as const
}

export function activeScope(value: string | null, configured = hasSources) {
  if (configured && (value === 'local' || value === 'cache')) return value
  if (!configured && (value === 'tagged' || value === 'untagged')) return value
  return 'all'
}

export function validRepositoryName(name: string) {
  return namespace.test(name)
}
