import { useEffect, useRef, useState } from 'react'
import { Link, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { MagnifyingGlass, TagSimple, Translate, X } from '@phosphor-icons/react'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StatusDot } from '@/components/ui/status-dot'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { listRepositories, registryInfo, sessionUser } from './api'
import { appName, pageTitle } from './brand'
import { Login, SessionButton } from './Session'
import { findRepos, matchingTags, repoPath, tagPath } from './model'
import { LocalPreferences, usePreferences } from './preferences'
import { Empty, host, Notify, Pending, type Notice } from './shared'
import { errorText, RegistryError } from './errors'
import { languagePreference } from './i18n'
import { useLanguage } from './i18n/Language'
import type { Repository } from './types'
import { Catalog } from './Catalog'
import { RepoPage } from './RepoPage'
import { ImagePage } from './ImagePage'

function LanguagePicker() {
  const { t, locale, preference, setPreference } = useLanguage()
  const names = { 'zh-CN': '简体中文', en: 'English' }
  return <Select value={preference} onValueChange={v => { if (v) setPreference(languagePreference(v)) }}>
    <SelectTrigger size="sm" surface="white" aria-label={t.language} title={t.language} className="language-picker">
      <Translate size={17} weight="bold" />
      <SelectValue>{() => names[locale]}</SelectValue>
    </SelectTrigger>
    <SelectContent align="end">
      <SelectItem value="auto">{t.automatic}</SelectItem>
      <SelectItem value="zh-CN" lang="zh-CN">{names['zh-CN']}</SelectItem>
      <SelectItem value="en" lang="en">{names.en}</SelectItem>
    </SelectContent>
  </Select>
}

function Search({ repos }: { repos: Repository[] }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params, setParams] = useSearchParams()
  const onList = ['/', '/explore', '/home'].includes(pathname)
  const current = params.get('search') || ''
  const [input, setInput] = useState(current)
  const [focused, setFocused] = useState(false)
  const [active, setActive] = useState(-1)
  const ref = useRef<HTMLInputElement>(null)
  const q = input.trim()
  const hits = focused && q ? findRepos(repos, new URLSearchParams({ search: q })).slice(0, 6).flatMap(repo => {
    const name = repo.Summary.Name
    const items = [{ title: name, url: repoPath(name), tag: false }]
    if (!name.includes(q) || name === q) {
      for (const tag of matchingTags(repo, q).slice(0, 5)) {
        const digest = tag.Manifests.find(m => m.Digest.includes(q) && m.Digest !== tag.Digest)?.Digest
        items.push({ title: name + ':' + tag.Tag, url: tagPath(name, tag.Tag, digest), tag: true })
      }
    }
    return items
  }).slice(0, 7) : []

  useEffect(() => { setInput(current); setActive(-1) }, [current, pathname])
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.key === '/' && !(e.target instanceof HTMLInputElement)) || ((e.metaKey || e.ctrlKey) && e.key === 'k')) {
        e.preventDefault()
        ref.current?.focus()
        ref.current?.select()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  function change(value: string) {
    setInput(value)
    setActive(-1)
    if (!onList) return
    const next = new URLSearchParams(params)
    if (value) next.set('search', value)
    else next.delete('search')
    next.delete('page')
    setParams(next, { replace: true })
  }

  function submit() {
    ref.current?.blur()
    const exact = hits.find(h => h.tag && h.title === q)
    if (hits[active] || exact) navigate((hits[active] || exact).url)
    else if (onList) change(q)
    else navigate('/explore?' + new URLSearchParams({ search: q }))
  }

  return <div className="search" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) { setFocused(false); setActive(-1) }
  }}>
    <InputGroup surface="white" className="h-10">
      <InputGroupAddon><MagnifyingGlass size={18} weight="bold" /></InputGroupAddon>
      <InputGroupInput ref={ref} placeholder={t.search} aria-label={t.search}
        role="combobox" autoComplete="off" aria-autocomplete="list" aria-expanded={hits.length > 0}
        aria-controls={hits.length ? 'suggestions' : undefined} aria-activedescendant={hits[active] ? 'hit-' + active : undefined}
        value={input} onChange={e => change(e.target.value)} onFocus={() => setFocused(true)}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Escape') { ref.current?.blur(); return }
          if (e.key === 'Enter') { e.preventDefault(); submit() }
          if (hits.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault()
            setActive((active + (e.key === 'ArrowDown' ? 1 : active === -1 ? 0 : -1) + hits.length) % hits.length)
          }
        }} />
      <InputGroupAddon align="inline-end">{input ?
        <InputGroupButton aria-label={t.clearSearch} onClick={() => { change(''); ref.current?.focus() }}><X /></InputGroupButton>
        : <kbd>/</kbd>}</InputGroupAddon>
    </InputGroup>
    {hits.length > 0 && <div id="suggestions" role="listbox" className="suggestions">
      {hits.map((hit, i) => <Link key={hit.url} role="option" to={hit.url} tabIndex={-1} id={'hit-' + i}
        onMouseDown={e => e.preventDefault()} aria-selected={i === active}
        onClick={() => { setFocused(false); ref.current?.blur() }}>
        {hit.tag ? <TagSimple /> : <MagnifyingGlass />}<span className="truncate">{hit.title}</span>
      </Link>)}
    </div>}
  </div>
}

export function App() {
  const { locale, t } = useLanguage()
  const { pathname } = useLocation()
  const repos = useQuery({ queryKey: ['repos'], queryFn: ctx => listRepositories(ctx.signal) })
  const info = useQuery({ queryKey: ['registry'], queryFn: ctx => registryInfo(ctx.signal) })
  const [message, setMessage] = useState<Notice | null>(null)
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), 2300)
    return () => clearTimeout(timer)
  }, [message])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    if (!pathname.startsWith('/image/')) document.title = pageTitle(t.repositories)
  }, [pathname, t])
  const auth = info.data?.http?.auth
  const loginAvailable = !import.meta.env.DEV && !!(auth?.htpasswd || auth?.ldap ||
    Object.keys(auth?.openid?.providers ?? {}).length)
  const user = loginAvailable ? sessionUser(document.cookie) : ''
  const denied = repos.error instanceof RegistryError && repos.error.code === 'forbidden'
  const showLogin = loginAvailable && (denied || (pathname === '/login' && !user))
  const local = !user
  const data = usePreferences(repos.data ?? [], local)
  const list = <Catalog repos={data} />
  return <Notify.Provider value={setMessage}><LocalPreferences.Provider value={local}>
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <Link to="/" aria-label={t.home}><img width="36" height="36" src="/zot-glaze-ui.svg" alt="" />{appName}</Link>
          <span className="hostname"><StatusDot size="sm" status={repos.error ? 'error' : repos.data ? 'normal' : 'disabled'} />{host}</span>
        </div>
        <Search repos={data} />
        <div className="tools">
          <LanguagePicker />
          {loginAvailable && !showLogin && <SessionButton user={user} />}
          <ThemeToggle variant="segmented" size="sm" className="bg-glaze-n0" />
        </div>
      </header>
      <main>
        {showLogin ? <Login auth={auth!} /> : <>
          {repos.error && <Empty error={repos.error} retry={() => repos.refetch()} />}
          <Routes>
            <Route path="/image/:name/tag/:tag" element={<ImagePage />} />
            <Route path="/image/:name" element={<RepoPage repos={data} loading={repos.isPending} />} />
            {['/', '/home', '/explore', '/user', '/login'].map(path => <Route key={path} path={path} element={
              repos.isPending ? <Pending /> : repos.data ? list : null
            } />)}
            <Route path="*" element={<Empty>{t.missingPage} <Link to="/" className="link">{t.goHome}</Link></Empty>} />
          </Routes>
        </>}
      </main>
      <footer className="site-footer">
        <a href="https://zotregistry.dev/" target="_blank" rel="noreferrer" className="link">Zot {info.data?.releaseTag}</a>
        {repos.dataUpdatedAt > 0 && <span>{t.refreshed(new Date(repos.dataUpdatedAt).toLocaleTimeString(locale))}</span>}
      </footer>
    </div>
    {message && <div role="status" className="notice">{typeof message === 'string' ? t[message] : errorText(message, t)}</div>}
  </LocalPreferences.Provider></Notify.Provider>
}
