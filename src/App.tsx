import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { MagnifyingGlassIcon, TagSimpleIcon, TranslateIcon } from '@phosphor-icons/react'
import {
  Autocomplete, AutocompleteClear, AutocompleteContent, AutocompleteInput, AutocompleteItem, AutocompleteList,
} from '@/components/ui/autocomplete'
import { Button } from '@/components/ui/button'
import { InputGroupAddon } from '@/components/ui/input'
import { Kbd } from '@/components/ui/kbd'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StatusDot } from '@/components/ui/status-dot'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { ToastProvider } from '@/components/ui/toast'
import { listRepositories, registryInfo, sessionUser } from './api'
import { appName, pageTitle } from './brand'
import { Login, SessionButton } from './Session'
import { searchSuggestions } from './model'
import { LocalPreferences, usePreferences } from './preferences'
import { Empty, ErrorAlert, host, Pending } from './shared'
import { RegistryError } from './errors'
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
      <TranslateIcon size={17} weight="bold" />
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
  const ref = useRef<HTMLInputElement>(null)
  const q = input.trim()
  const hits = useMemo(() => searchSuggestions(repos, q), [repos, q])

  useEffect(() => { setInput(current) }, [current, pathname])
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
    if (!onList) return
    const next = new URLSearchParams(params)
    if (value) next.set('search', value)
    else next.delete('search')
    next.delete('page')
    setParams(next, { replace: true })
  }

  function submit() {
    setFocused(false)
    ref.current?.blur()
    const exact = hits.find(h => h.tag && h.title === q)
    if (exact) navigate(exact.url)
    else if (onList) change(q)
    else navigate('/explore?' + new URLSearchParams({ search: q }))
  }

  return <form className="search" role="search" onSubmit={e => { e.preventDefault(); submit() }}>
    <Autocomplete items={hits} filter={null} itemToStringValue={hit => hit.title}
      value={input} onValueChange={change} open={focused && hits.length > 0}
      onOpenChange={setFocused} openOnInputClick>
      <AutocompleteInput ref={ref} surface="white" placeholder={t.search} aria-label={t.search}
        onFocus={() => setFocused(true)}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return e.preventBaseUIHandler()
          if (e.key === 'Escape') {
            e.preventBaseUIHandler()
            setFocused(false)
            ref.current?.blur()
          }
        }}>
        <InputGroupAddon align="inline-end">
          {input ? <AutocompleteClear aria-label={t.clearSearch} /> : <Kbd size="sm">/</Kbd>}
        </InputGroupAddon>
      </AutocompleteInput>
      <AutocompleteContent>
        <AutocompleteList>
          {(hit: typeof hits[number]) => <AutocompleteItem key={hit.url} value={hit}
            render={<Link to={hit.url} />} className="flex items-center gap-2"
            onClick={() => { setFocused(false); ref.current?.blur() }}>
            {hit.tag ? <TagSimpleIcon /> : <MagnifyingGlassIcon />}<span className="truncate">{hit.title}</span>
          </AutocompleteItem>}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  </form>
}

export function App() {
  const { locale, t } = useLanguage()
  const { pathname } = useLocation()
  const repos = useQuery({ queryKey: ['repos'], queryFn: ctx => listRepositories(ctx.signal) })
  const info = useQuery({ queryKey: ['registry'], queryFn: ctx => registryInfo(ctx.signal) })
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
  return <LocalPreferences.Provider value={local}>
    <ToastProvider position="bottom-center" timeout={2300} limit={1} closeLabel={t.dismissNotice}>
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
            {repos.error && <ErrorAlert error={repos.error} retry={() => repos.refetch()} />}
            <Routes>
              <Route path="/image/:name/tag/:tag" element={<ImagePage />} />
              <Route path="/image/:name" element={<RepoPage repos={data} loading={repos.isPending} />} />
              {['/', '/home', '/explore', '/user', '/login'].map(path => <Route key={path} path={path} element={
                repos.isPending ? <Pending /> : repos.data ? list : null
              } />)}
              <Route path="*" element={<Empty action={
                <Button nativeButton={false} render={<Link to="/" />} size="sm">{t.goHome}</Button>
              }>{t.missingPage}</Empty>} />
            </Routes>
          </>}
        </main>
        <footer className="site-footer">
          <a href="https://zotregistry.dev/" target="_blank" rel="noreferrer" className="link">Zot {info.data?.releaseTag}</a>
          {repos.dataUpdatedAt > 0 && <span>{t.refreshed(new Date(repos.dataUpdatedAt).toLocaleTimeString(locale))}</span>}
        </footer>
      </div>
    </ToastProvider>
  </LocalPreferences.Provider>
}
