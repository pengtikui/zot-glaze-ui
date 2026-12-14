import { en, type Messages } from './en.ts'
import { zhCN } from './zh-CN.ts'

export type { Messages }
export const messages = { 'zh-CN': zhCN, en }
export type Locale = keyof typeof messages
export type LanguagePreference = Locale | 'auto'

export function languagePreference(value: string | null): LanguagePreference {
  return value === 'zh-CN' || value === 'en' ? value : 'auto'
}

export function resolveLocale(preference: LanguagePreference, languages: readonly string[], language?: string): Locale {
  if (preference !== 'auto') return preference
  for (const name of [...languages, language]) {
    const primary = name?.toLowerCase().split(/[-_]/)[0]
    if (primary === 'zh') return 'zh-CN'
    if (primary === 'en') return 'en'
  }
  return 'en'
}

const relative = {
  'zh-CN': new Intl.RelativeTimeFormat('zh-CN'),
  en: new Intl.RelativeTimeFormat('en', { style: 'short' }),
}

export function relativeTime(value: string, locale: Locale, now = Date.now()) {
  const diff = Math.floor((now - Date.parse(value)) / 1000)
  if (!Number.isFinite(diff)) return '—'
  if (diff < 60) return messages[locale].justNow
  if (diff < 3600) return relative[locale].format(-Math.floor(diff / 60), 'minute')
  if (diff < 86400) return relative[locale].format(-Math.floor(diff / 3600), 'hour')
  if (diff < 30 * 86400) return relative[locale].format(-Math.floor(diff / 86400), 'day')
  return new Date(value).toLocaleDateString(locale)
}
