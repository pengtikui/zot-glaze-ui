import { useContext, useState, type ReactElement, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowClockwiseIcon, BookmarkSimpleIcon, CheckIcon, CopyIcon, CubeIcon, PackageIcon, StarIcon,
} from '@phosphor-icons/react'
import { Alert, AlertAction, AlertContent, AlertDescription, AlertIcon } from '@/components/ui/alert'
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button, type ButtonProps } from '@/components/ui/button'
import { CopyButton as GlazeCopyButton } from '@/components/ui/copy-button'
import { EmptyState, EmptyStateActions, EmptyStateIcon, EmptyStateTitle } from '@/components/ui/empty-state'
import { HueTag } from '@/components/ui/hue-tag'
import { ItemIcon } from '@/components/ui/item-icon'
import { KeyValueItem, KeyValueLabel, KeyValueValue } from '@/components/ui/key-value-list'
import { OverflowList, OverflowListCount } from '@/components/ui/overflow-list'
import {
  getPaginationRange, Pagination as GlazePagination, PaginationContent, PaginationEllipsis,
  PaginationItem, PaginationLink, PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SkeletonText } from '@/components/ui/skeleton'
import { StatusPill } from '@/components/ui/status-pill'
import { useToast } from '@/components/ui/toast'
import { Toggle } from '@/components/ui/toggle'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { errorText } from './errors'
import { useLanguage } from './i18n/Language'
import { relativeTime } from './i18n'
import { pageSize, togglePreference } from './api'
import { LocalPreferences, toggleLocal } from './preferences'
import { artifact, digestPreview, knownPlatforms, platformName, pullCommand, repoPath } from './model'
import { source, hasSources } from './sources'
import type { Manifest, Platform, Signature, Summary, Tag } from './types'

export const host = location.host

type Notice = 'copied' | 'savedLocally' | 'deleted' | Error

function NoticeText({ message }: { message: Notice }) {
  const { t } = useLanguage()
  return typeof message === 'string' ? t[message] : errorText(message, t)
}

export function useNotify() {
  const toast = useToast()
  return (message: Notice) => toast({
    id: 'registry-notice',
    title: <NoticeText message={message} />,
    status: typeof message !== 'string' ? 'error' : message === 'savedLocally' ? 'info' : 'normal',
  })
}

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
  const notify = useNotify()
  const name = label ?? t.copyDigest
  const button = <GlazeCopyButton value={value} timeout={1500} size={children ? 'sm' : 'icon'}
    variant={children ? 'primary' : 'ghost'} className={children ? undefined : 'size-8'}
    onCopied={() => notify('copied')} onCopyError={() => window.prompt(t.copyManually, value)}>
    {status => <>
      {status === 'copied' ? <CheckIcon size={16} weight="bold" /> : <CopyIcon size={16} />}
      <span className={children ? undefined : 'sr-only'}>{status === 'copied' ? t.copied : children ?? name}</span>
    </>}
  </GlazeCopyButton>
  return children ? button : <Hint label={name}>{button}</Hint>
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

export function Property({ label, children }: { label: string; children: ReactNode }) {
  return <KeyValueItem className="flex-wrap justify-start gap-x-1.5 gap-y-0.5">
    <KeyValueLabel>{label}</KeyValueLabel>
    <KeyValueValue>{children}</KeyValueValue>
  </KeyValueItem>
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
  return <IconButton label={t.refresh} onClick={refresh} loading={pending} variant="secondary" className="size-9">
    <ArrowClockwiseIcon size={17} />
  </IconButton>
}

export function Preferences({ summary }: { summary: Summary }) {
  const { t } = useLanguage()
  const client = useQueryClient()
  const notify = useNotify()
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
  const star = summary.IsStarred ? t.removeStar : t.addStar
  const bookmark = summary.IsBookmarked ? t.removeBookmark : t.addBookmark
  return <div className="flex items-center gap-0.5">
    <Hint label={star}>
      <Toggle aria-label={star} pressed={summary.IsStarred} disabled={isPending}
        onPressedChange={() => mutate('toggleStar')} size="sm"
        className="size-8 bg-transparent p-0 data-pressed:bg-glaze-peach-100 data-pressed:text-glaze-peach-700">
        <StarIcon size={17} weight={summary.IsStarred ? 'fill' : 'regular'} />
      </Toggle>
    </Hint>
    <Hint label={bookmark}>
      <Toggle aria-label={bookmark} pressed={summary.IsBookmarked} disabled={isPending}
        onPressedChange={() => mutate('toggleBookmark')} size="sm"
        className="size-8 bg-transparent p-0 data-pressed:bg-glaze-accent-100 data-pressed:text-glaze-accent-700">
        <BookmarkSimpleIcon size={17} weight={summary.IsBookmarked ? 'fill' : 'regular'} />
      </Toggle>
    </Hint>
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
  const Icon = provider.scope === 'local' ? PackageIcon : CubeIcon
  return <ItemIcon size="sm" hue={provider.hue} className="rounded-icon">
    <Icon size={19} weight="duotone" />
  </ItemIcon>
}

export function Platforms({ manifests }: { manifests: Manifest[] }) {
  const { t } = useLanguage()
  const platforms = knownPlatforms(manifests)
  if (!platforms.length) return <>—</>
  const linuxOnly = platforms.every(p => p.Os === 'linux' && p.Arch)
  const path = (p: Platform) => '/explore?' + new URLSearchParams({ os: p.Os || '', arch: p.Arch || '' })
  return <OverflowList items={platforms} itemToKey={platformName} className="platforms"
    renderOverflow={hidden => <Popover>
      <PopoverTrigger render={<OverflowListCount count={hidden.length} aria-label={t.morePlatforms(hidden.length)} />} />
      <PopoverContent align="end" aria-label={t.platform} className="max-h-(--available-height) w-auto max-w-64 gap-2 overflow-y-auto p-3">
        {hidden.map(p => <PopoverClose key={platformName(p)} nativeButton={false}
          render={<Link className="link break-all font-mono text-xs" to={path(p)} />}>{platformName(p)}</PopoverClose>)}
      </PopoverContent>
    </Popover>}>
    {p => <Link className="link block truncate" title={platformName(p)} to={path(p)}>
      {linuxOnly ? p.Arch : platformName(p)}
    </Link>}
  </OverflowList>
}

export function Signing({ signed, signatures }: { signed: boolean; signatures?: Signature[] | null }) {
  const { t } = useLanguage()
  return <>
    <StatusPill size="sm" status={signed ? 'normal' : 'disabled'}>{signed ? t.signed : t.unsigned}</StatusPill>
    {signed && signatures?.map((s, i) =>
      <span key={i}>{s.Tool} {s.Author} {s.IsTrusted ? t.trusted : t.unverified}</span>)}
  </>
}

export function Breadcrumbs({ repo, tag }: { repo: string; tag?: string }) {
  const { t } = useLanguage()
  return <Breadcrumb className="mx-1 mt-6 mb-4" aria-label={t.breadcrumbs}>
    <BreadcrumbList className="flex-nowrap">
      <BreadcrumbItem className="shrink-0">
        <BreadcrumbLink render={<Link to="/" />}>{t.repositories}</BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbSeparator />
      {tag && <>
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link to={repoPath(repo)} />} title={repo}>
            <span className="truncate">{repo}</span>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
      </>}
      <BreadcrumbItem><BreadcrumbPage title={tag || repo}>
        <span className="truncate">{tag || repo}</span>
      </BreadcrumbPage></BreadcrumbItem>
    </BreadcrumbList>
  </Breadcrumb>
}

export function Pagination({ page, count, setPage }: { page: number; count: number; setPage: (page: number) => void }) {
  const { t } = useLanguage()
  const pages = Math.ceil(count / pageSize)
  if (pages <= 1) return null
  const current = page + 1
  return <GlazePagination className="justify-end p-2" aria-label={t.pagination}>
    <PaginationContent>
      <PaginationItem>
        <PaginationPrevious aria-label={t.previous} disabled={page <= 0} onClick={() => setPage(page - 1)} />
      </PaginationItem>
      <PaginationItem className="px-2 text-xs tabular-nums sm:hidden">{current} / {pages}</PaginationItem>
      {getPaginationRange(current, pages).map((n, i) =>
        <PaginationItem key={n === 'ellipsis' ? 'gap-' + i : n} className="hidden sm:block">
          {n === 'ellipsis' ? <PaginationEllipsis /> :
            <PaginationLink active={n === current} onClick={() => setPage(n - 1)}>{n}</PaginationLink>}
        </PaginationItem>)}
      <PaginationItem>
        <PaginationNext aria-label={t.next} disabled={current >= pages} onClick={() => setPage(page + 1)} />
      </PaginationItem>
    </PaginationContent>
  </GlazePagination>
}

export function ErrorAlert({ error, retry }: { error: Error; retry?: () => void }) {
  const { t } = useLanguage()
  return <Alert status="error" className="items-center">
    <AlertIcon />
    <AlertContent><AlertDescription className="[overflow-wrap:anywhere]">{errorText(error, t)}</AlertDescription></AlertContent>
    {retry && <AlertAction><Button variant="secondary" size="sm" onClick={retry}>{t.retry}</Button></AlertAction>}
  </Alert>
}

export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <EmptyState role="status" size="sm">
    <EmptyStateIcon />
    <EmptyStateTitle>{children}</EmptyStateTitle>
    {action && <EmptyStateActions>{action}</EmptyStateActions>}
  </EmptyState>
}

export function Pending() {
  const { t } = useLanguage()
  return <div role="status" className="p-6">
    <span className="sr-only">{t.loading}</span>
    <SkeletonText lines={3} className="gap-4" />
  </div>
}
