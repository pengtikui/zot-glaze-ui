import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { languagePreference, messages, resolveLocale, type LanguagePreference, type Locale, type Messages } from './index'
import { languageKey as key } from '../storage'

const Language = createContext<{
  locale: Locale
  t: Messages
  preference: LanguagePreference
  setPreference: (next: LanguagePreference) => void
} | null>(null)

function savedPreference(): LanguagePreference {
  try { return languagePreference(localStorage.getItem(key)) } catch { return 'auto' }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [preference, setChoice] = useState(savedPreference)
  const [languages, setLanguages] = useState(() => [...(navigator.languages ?? [])])
  const locale = resolveLocale(preference, languages, navigator.language)

  useLayoutEffect(() => { document.documentElement.lang = locale }, [locale])
  useEffect(() => {
    const detect = () => setLanguages([...(navigator.languages ?? [])])
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) setChoice(savedPreference())
    }
    window.addEventListener('languagechange', detect)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('languagechange', detect)
      window.removeEventListener('storage', sync)
    }
  }, [])

  function setPreference(next: LanguagePreference) {
    setChoice(next)
    try {
      if (next === 'auto') localStorage.removeItem(key)
      else localStorage.setItem(key, next)
    } catch { /* Keep the selection in memory when storage is unavailable. */ }
  }

  return <Language.Provider value={{ locale, t: messages[locale], preference, setPreference }}>
    {children}
  </Language.Provider>
}

export function useLanguage() {
  const language = useContext(Language)
  if (!language) throw new Error('Missing LanguageProvider')
  return language
}
