import assert from 'node:assert/strict'
import test from 'node:test'
import { languagePreference, messages, relativeTime, resolveLocale } from '../src/i18n/index.ts'
import { RegistryError, errorText } from '../src/errors.ts'
import { findRepos } from '../src/model.ts'

const { en, 'zh-CN': zh } = messages

test('auto follows the first supported language, then navigator.language, then English', () => {
  assert.equal(resolveLocale('auto', ['zh-CN', 'en-US']), 'zh-CN')
  assert.equal(resolveLocale('auto', ['en-GB', 'zh-Hans']), 'en')
  assert.equal(resolveLocale('auto', ['de-DE', 'ZH-Hant-TW', 'en']), 'zh-CN')
  assert.equal(resolveLocale('auto', ['fr', 'en', 'zh']), 'en')
  assert.equal(resolveLocale('auto', [], 'zh'), 'zh-CN')
  assert.equal(resolveLocale('auto', ['ja-JP'], 'ja'), 'en')
  assert.equal(resolveLocale('auto', []), 'en')
})

test('explicit language overrides the browser, absent or obsolete settings return to auto', () => {
  assert.equal(resolveLocale(languagePreference('zh-CN'), ['en']), 'zh-CN')
  assert.equal(resolveLocale(languagePreference('en'), ['zh']), 'en')
  for (const value of [null, '', 'auto', 'fr', 'toString']) {
    assert.equal(languagePreference(value), 'auto')
  }
})

test('relative time, calendar dates and English singular forms are localized', () => {
  const now = Date.parse('2026-12-14T02:00:00Z')
  const before = seconds => new Date(now - seconds * 1000).toISOString()
  assert.equal(relativeTime(before(59), 'zh-CN', now), '刚刚')
  assert.equal(relativeTime(before(59), 'en', now), 'Just now')
  assert.match(relativeTime(before(120), 'zh-CN', now), /2\s*分钟前/)
  assert.match(relativeTime(before(7200), 'en', now), /2 .*ago/)
  assert.equal(relativeTime(before(86400), 'en', now), '1 day ago')
  assert.equal(relativeTime('invalid', 'zh-CN', now), '—')
  for (const locale of Object.keys(messages)) {
    const old = before(86400 * 31)
    assert.equal(relativeTime(old, locale, now), new Date(old).toLocaleDateString(locale))
  }
  assert.equal(en.tagTotal(1), '1 tag')
  assert.equal(en.tagTotal(0), '0 tags')
  assert.equal(en.pullTotal(1), '1 pull')
  assert.equal(en.resultCount(2), '2 results')
  assert.equal(zh.tagTotal(3), '3 个标签')
})

test('a cached error can be rendered again in either language without another request', () => {
  const error = new RegistryError('forbidden', 'HTTP 403')
  assert.match(errorText(error, zh), /权限.*403/)
  assert.match(errorText(error, en), /permission.*403/)
  assert.equal(errorText(new TypeError('Failed to fetch'), zh), zh.errors.network)
  assert.equal(errorText(new DOMException('timeout', 'TimeoutError'), en), en.errors.timeout)
  assert.equal(errorText(new RegistryError('tagChanged'), en), en.errors.tagChanged)
})

test('source search and cache filters are independent of the display language', () => {
  const repos = ['team/app', 'library/node', 'nested/path/unknown'].map(Name => ({ Summary: { Name }, Images: [] }))
  const rules = [{prefix: 'team', kind: 'local'}, {prefix: 'library', kind: 'cache'}]
  const find = params => findRepos(repos, new URLSearchParams(params), rules)
  for (const search of ['本地发布', 'Local']) assert.deepEqual(find({ search }), [repos[0]])
  assert.deepEqual(find({ scope: 'cache' }), [repos[1]])
  assert.deepEqual(find({ scope: 'cache', search: 'Other' }), [])
})

test('translation sets have the same fields and English labels contain no Chinese text', () => {
  for (const group of [null, 'sources', 'levels', 'errors']) {
    const a = group ? en[group] : en
    const b = group ? zh[group] : zh
    assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort())
    for (const value of Object.values(a)) {
      if (typeof value === 'string') assert.doesNotMatch(value, /\p{Script=Han}/u)
    }
  }
})
