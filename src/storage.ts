import { appId } from './brand.ts'

export const languageKey = `${appId}:language`
export const preferencesKey = `${appId}:preferences:v1`

// Carry over the language, anonymous stars and bookmarks on the first visit after the rename.
export function migratePreferences(storage: Storage) {
  for (const key of [languageKey, preferencesKey]) {
    const previous = key.replace(appId, 'zot-ui')
    const value = storage.getItem(previous)
    if (value === null) continue
    if (storage.getItem(key) === null) storage.setItem(key, value)
    storage.removeItem(previous)
  }
}
