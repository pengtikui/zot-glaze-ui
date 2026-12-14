import { createContext, useSyncExternalStore } from 'react'
import { appId } from './brand'
import { RegistryError } from './errors'
import { preferencesKey as storageKey } from './storage'
import type { Repository } from './types'

const changed = `${appId}:preference-changed`
type Preferences = Record<string, { IsStarred?: boolean; IsBookmarked?: boolean }>

export const LocalPreferences = createContext(false)

function read() {
  try { return localStorage.getItem(storageKey) } catch { return null }
}

function parse(raw: string | null): Preferences {
  try {
    const obj = raw && JSON.parse(raw)
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj
  } catch { /* Ignore corrupt preferences. */ }
  return {}
}

function subscribe(update: () => void) {
  window.addEventListener('storage', update)
  window.addEventListener(changed, update)
  return () => {
    window.removeEventListener('storage', update)
    window.removeEventListener(changed, update)
  }
}

export function usePreferences(repos: Repository[], local: boolean) {
  const raw = useSyncExternalStore(subscribe, read)
  if (!local || !raw) return repos
  const prefs = parse(raw)
  return repos.map(repo => {
    const s = repo.Summary
    const entry = prefs[s.Name]
    if (!entry) return repo
    return { ...repo, Summary: { ...s, IsStarred: !!entry.IsStarred, IsBookmarked: !!entry.IsBookmarked,
      StarCount: s.StarCount + Number(!!entry.IsStarred) } }
  })
}

export function toggleLocal(name: string, action: 'toggleStar' | 'toggleBookmark') {
  const prefs = parse(read())
  const key = action === 'toggleStar' ? 'IsStarred' : 'IsBookmarked'
  const entry = { ...prefs[name], [key]: !prefs[name]?.[key] }
  if (entry.IsStarred || entry.IsBookmarked) prefs[name] = entry
  else delete prefs[name]
  try {
    localStorage.setItem(storageKey, JSON.stringify(prefs))
  } catch { throw new RegistryError('storage') }
  window.dispatchEvent(new Event(changed))
}
