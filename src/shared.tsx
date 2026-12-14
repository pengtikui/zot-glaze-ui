import { createContext, useContext, useEffect, useState, type ReactElement, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowClockwise, BookmarkSimple, CaretLeft, CaretRight, Check, Copy, Cube, MagnifyingGlass,
  Package, ShieldCheck, Star, WarningCircle } from '@phosphor-icons/react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { HueTag } from '@/components/ui/hue-tag'
import { ItemIcon } from '@/components/ui/item-icon'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { errorText } from './errors'
import { useLanguage } from './i18n/Language'
import { relativeTime } from './i18n'
import { pageSize, togglePreference } from './api'
import { LocalPreferences, toggleLocal } from './preferences'
import { artifact, digestPreview, knownPlatforms, platformName, pullCommand, repoPath } from './model'
import { source, hasSources } from './sources'
import type { Manifest, Signature, Summary, Tag } from './types'

export type Notice = 'copied' | 'savedLocally' | 'deleted' | Error
export const Notify = createContext<(message: Notice) => void>(() => {})
export const host = location.host

export function Hint({ label, children }: { label: string; children: ReactElement }) {
  return <Tooltip><TooltipTrigger render={children} />
    <TooltipContent className="max-w-80 break-all">{label}</TooltipContent></Tooltip>
}

export function IconButton({ label, children, ...props }: ButtonProps & { label: string }) {
  return <Hint label={label}><Button aria-label={label} size="icon" variant="ghost" className="size-8" {...props}>
    {children}
  </Button></Hint>
}

export function CopyButton({ value, label, children }: {
  value: string; label?: string; children?: ReactNode
}) {
  const { t } = useLanguage()
  const notify = useContext(Notify)
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const id = setTimeout(() => setDone(false), 1500)
    return () => clearTimeout(id)
  }, [done])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setDone(true)
      notify('copied')
    } catch {
      window.prompt(t.copyManually, value)
    }
  }
  const icon = done ? <Check size={16} weight="bold" className="text-glaze-mint-700" /> : <Copy size={16} />
  return children ? <Button size="sm" onClick={copy}>{icon}{done ? t.copied : children}</Button> :
    <IconButton label={done ? t.copied : (label ?? t.copyDigest)} onClick={copy}>{icon}</IconButton>
}

export function QuickPull({ name, tag }: { name: string; tag: Tag }) {
  const { t } = useLanguage()
  const tool = artifact(tag.ArtifactType) ? 'ORAS' : 'Docker'
  return <CopyButton label={t.copyToolPull(tool)} value={pullCommand(tool, `${host}/${name}:${tag.Tag}`)} />
}

export function Digest({ value }: { value: string }) {
  return <span className="inline-flex min-w-0 items-center font-mono text-xs">
    <span className="truncate" title={value}>{digestPreview(value)}</span><CopyButton value={value} />
  </span>
}

export function Time({ value }: { value?: string | null }) {
  const { locale } = useLanguage()
  if (!value || Number.isNaN(Date.parse(value))) return <>—</>
  return <time dateTime={value} title={new Date(value).toLocaleString(locale)}
    className="whitespace-nowrap">{relativeTime(value, locale)}</time>
}

export function Choice({ value, onChange, options, label }: {
  value: string; options: { value: string; label: string }[]; label: string; onChange: (value: string) => void
}) {
  return <Select items={options} value={value} onValueChange={v => { if (v !== null) onChange(v) }}>
    <SelectTrigger size="sm" aria-label={label} className="w-auto max-w-full shrink-0">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>{options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
  </Select>
}

export function Refresh() {
  const { t } = useLanguage()
  const client = useQueryClient()
  const [pending, setPending] = useState(false)
  const refresh = async () => {
    setPending(true)
    try { await client.invalidateQueries() } finally { setPending(false) }
  }
  return <IconButton label={t.refresh} onClick={refresh} disabled={pending} variant="secondary" className="size-9">
    <ArrowClockwise size={17} className={pending ? 'animate-spin' : ''} />
  </IconButton>
}

export function Preferences({ summary }: { summary: Summary }) {
  const { t } = useLanguage()
  const client = useQueryClient()
  const notify = useContext(Notify)
  const local = useContext(LocalPreferences)
  const { mutate, isPending } = useMutation({
    mutationFn: async (action: 'toggleStar' | 'toggleBookmark') => local
      ? toggleLocal(summary.Name, action) : togglePreference(summary.Name, action),
    onSuccess: async () => {
      if (local) notify('savedLocally')
      else await client.invalidateQueries({ queryKey: ['repos'] })
    },
    onError: error => notify(error),
  })
  return <div className="flex items-center">
    <IconButton label={summary.IsStarred ? t.removeStar : t.addStar} aria-pressed={summary.IsStarred}
      disabled={isPending} onClick={() => mutate('toggleStar')}>
      <Star size={17} weight={summary.IsStarred ? 'fill' : 'regular'} className={summary.IsStarred ? 'text-glaze-peach-500' : ''} />
    </IconButton>
    <IconButton label={summary.IsBookmarked ? t.removeBookmark : t.addBookmark} aria-pressed={summary.IsBookmarked}
      disabled={isPending} onClick={() => mutate('toggleBookmark')}>
      <BookmarkSimple size={17} weight={summary.IsBookmarked ? 'fill' : 'regular'} className={summary.IsBookmarked ? 'text-glaze-periwinkle-700' : ''} />
    </IconButton>
  </div>
}

export function Source({ name }: { name: string }) {
  const { t } = useLanguage()
  const provider = source(name)
  if (!hasSources) return null
  return <HueTag hue={provider.hue} size="sm">{provider.label || t.sources[provider.scope]}</HueTag>
}

export function RepoIcon({ name }: { name: string }) {
  const provider = source(name)
  const Icon = provider.scope === 'local' ? Package : Cube
  return <ItemIcon size="sm" hue={provider.hue} className="rounded-icon">
    <Icon size={19} weight="duotone" />
  </ItemIcon>
}

export function Platforms({ manifests }: { manifests: Manifest[] }) {
  const platforms = knownPlatforms(manifests)
  if (!platforms.length) return <>—</>
  const names = platforms.map(platformName)
  const sameOS = new Set(platforms.map(p => p.Os)).size === 1
  return <span className="platforms" title={names.join(', ')}>
    {platforms.slice(0, 2).map((p, i) => <Link key={names[i]} className="link"
      to={`/explore?os=${encodeURIComponent(p.Os || '')}&arch=${encodeURIComponent(p.Arch || '')}`}>
      {sameOS && p.Os === 'linux' ? p.Arch : names[i]}
    </Link>)}
    {names.length > 2 && <span>+{names.length - 2}</span>}
  </span>
}

export function Signing({ signed, signatures }: { signed: boolean; signatures?: Signature[] | null }) {
  const { t } = useLanguage()
  return signed ? <span className="inline-flex items-center gap-1 text-glaze-mint-700">
    <ShieldCheck size={15} />{t.signed} {signatures?.map((s, i) =>
      <span key={i}>{s.Tool} {s.Author} {s.IsTrusted ? t.trusted : t.unverified}</span>)}
  </span> : <>{t.unsigned}</>
}

export function Breadcrumbs({ repo, tag }: { repo: string; tag?: string }) {
  const { t } = useLanguage()
  return <nav className="crumbs" aria-label={t.breadcrumbs}>
    <Link className="link shrink-0" to="/">{t.repositories}</Link><CaretRight size={12} />
    {tag ? <><Link className="link truncate" to={repoPath(repo)}>{repo}</Link>
      <CaretRight size={12} /><span className="truncate">{tag}</span></> : <span className="truncate">{repo}</span>}
  </nav>
}

export function Pagination({ page, count, setPage }: { page: number; count: number; setPage: (page: number) => void }) {
  const { t } = useLanguage()
  const pages = Math.ceil(count / pageSize)
  return pages > 1 ? <div className="flex items-center justify-end gap-2 p-2 text-xs">
    <IconButton label={t.previous} disabled={page <= 0} onClick={() => setPage(page - 1)}><CaretLeft /></IconButton>
    {page + 1} / {pages}
    <IconButton label={t.next} disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}><CaretRight /></IconButton>
  </div> : null
}

export function Empty({ children, error, retry }: { children?: ReactNode; error?: Error | null; retry?: () => void }) {
  const { t } = useLanguage()
  return <div role={error ? 'alert' : 'status'} className="empty">
    {error ? <WarningCircle size={22} /> : <MagnifyingGlass size={20} />}
    {error ? errorText(error, t) : children}
    {retry && <Button variant="secondary" size="sm" onClick={retry}>{t.retry}</Button>}
  </div>
}

export function Pending() {
  const { t } = useLanguage()
  return <div role="status" className="empty"><ArrowClockwise size={19} className="animate-spin" />{t.loading}</div>
}
