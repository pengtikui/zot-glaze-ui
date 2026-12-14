import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowDown, ArrowUp, ArrowUpRight, BookmarkSimple, CaretRight, Check, DownloadSimple,
  FunnelSimple, HardDrives, ShieldCheck, Star, TagSimple, X } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tile } from '@/components/ui/tile'
import { useLanguage } from './i18n/Language'
import type { Messages } from './i18n'
import { pageSize } from './api'
import { findRepos, formatSize, knownPlatforms, matchingTags, repoPath, shortTag, tagPath } from './model'
import { activeScope, hasSources, source } from './sources'
import { Choice, Empty, Pagination, Platforms, Preferences, QuickPull, Refresh, RepoIcon, Source, Time } from './shared'
import type { Repository } from './types'

const sorts = (t: Messages) => [
  { value: 'UPDATE_TIME', label: t.recent },
  { value: 'DOWNLOADS', label: t.popular },
  { value: 'ALPHABETIC_ASC', label: t.nameAsc },
  { value: 'ALPHABETIC_DSC', label: t.nameDesc },
  { value: 'SIZE', label: t.largest },
  { value: 'TAGS', label: t.mostTags },
  { value: 'RELEVANCE', label: t.relevance },
]

const facets = (t: Messages) => [
  { value: 'HasToBeSigned', label: t.signed, Icon: ShieldCheck },
  { value: 'IsStarred', label: t.starred, Icon: Star },
  { value: 'IsBookmarked', label: t.bookmarked, Icon: BookmarkSimple },
]

function Filters({ repos }: { repos: Repository[] }) {
  const { t } = useLanguage()
  const [params, setParams] = useSearchParams()
  const platforms = knownPlatforms(repos.flatMap(r => r.Images.flatMap(t => t.Manifests)))
  const groups = [
    { key: 'os', title: t.os, choices: [...new Set(platforms.map(p => p.Os))] },
    { key: 'arch', title: t.architecture, choices: [...new Set(platforms.map(p => p.Arch))] },
  ]
  const selected = [...params].filter(([key]) => ['filter', 'os', 'arch'].includes(key))
  const toggle = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (next.has(key, value)) next.delete(key, value)
    else next.append(key, value)
    next.delete('page')
    setParams(next)
  }
  function clear() {
    const next = new URLSearchParams(params)
    for (const key of ['os', 'arch', 'filter', 'page']) next.delete(key)
    setParams(next)
  }
  return <Popover>
    <PopoverTrigger render={<Button className="h-9" size="sm" variant={selected.length ? 'soft' : 'secondary'} />}>
      <FunnelSimple size={16} weight="bold" />{t.filter}{selected.length ? ` · ${selected.length}` : ''}
    </PopoverTrigger>
    <PopoverContent align="end" className="w-76 max-w-[94vw]">
      <div className="flex items-center justify-between"><strong>{t.filterRepos}</strong>
        <button className="link text-xs" onClick={clear}>{t.clearFilters}</button></div>
      {groups.map(g => <div key={g.key}>
        <h3 className="mb-2 text-xs text-glaze-n600">{g.title}</h3>
        <div className="flex flex-wrap gap-1.5">{g.choices.map(v => v &&
          <Button key={v} size="sm" variant={params.has(g.key, v) ? 'primary' : 'secondary'}
            aria-pressed={params.has(g.key, v)} onClick={() => toggle(g.key, v)}>{v}</Button>)}</div>
      </div>)}
      <div className="border-t border-glaze-n100 pt-2">
        {facets(t).map(({ value, label, Icon }) =>
          <Button key={value} variant="ghost" size="sm" className="w-full justify-start"
            aria-pressed={params.has('filter', value)} onClick={() => toggle('filter', value)}>
            <Icon size={16} />{label}{params.has('filter', value) && <Check className="ml-auto" />}
          </Button>)}
      </div>
    </PopoverContent>
  </Popover>
}

function RepoRow({ repo, term, max }: { repo: Repository; term: string; max: number }) {
  const { t } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  const { Summary: s, Images: tags } = repo
  const matches = term && !s.Name.includes(term) ? matchingTags(repo, term) : []
  const tag = matches[0] || tags.find(t => t.Tag === s.NewestImage?.Tag) || tags[0]
  const path = repoPath(s.Name)
  const tagLink = tag && <Link className="tag-link" title={tag.Tag}
    to={tagPath(s.Name, tag.Tag)}>{shortTag(tag.Tag)}</Link>
  const size = tags.length ? formatSize(s.Size) : '—'
  return <>
    <TableRow data-state={expanded ? 'selected' : undefined} className="repo-row">
      <TableCell className="repo-cell">
        <div className="flex min-w-0 items-center gap-2">
          <button className="expand" onClick={() => setExpanded(!expanded)} disabled={!tags.length}
            aria-expanded={expanded} aria-label={expanded ? t.hideTags(s.Name) : t.showTags(s.Name)}>
            <CaretRight weight="bold" size={13} /></button>
          <Link to={path} className="repo-name link" title={s.Name}>
            <RepoIcon name={s.Name} />
            <span className="truncate">{s.Name}</span>
          </Link>
          {s.NewestImage?.IsSigned && <ShieldCheck aria-label={t.signed} className="text-glaze-mint-700" />}
          {hasSources && <span className="mobile-only ml-auto"><Source name={s.Name} /></span>}
        </div>
      </TableCell>
      {hasSources && <TableCell className="source-cell"><Source name={s.Name} /></TableCell>}
      <TableCell className="tag-cell">{tagLink || <span className="muted">{t.noTags}</span>}</TableCell>
      <TableCell className="count-cell"><Link className="link" to={path}><span className="desktop-only">{tags.length}</span><span className="mobile-only">{t.tagTotal(tags.length)}</span></Link></TableCell>
      <TableCell className="arch-cell"><Platforms manifests={tags.flatMap(t => t.Manifests)} /></TableCell>
      <TableCell className="size-cell">
        <div className="size-display">
          <span>{size}</span>
          {Number(s.Size) > 0 && <span className="size-track">
            <span style={{ width: Math.max(3, Number(s.Size) / max * 100) + '%' }} /></span>}
        </div>
      </TableCell>
      <TableCell className="pull-cell"><span className="mobile-only"><DownloadSimple /></span>{s.DownloadCount}</TableCell>
      <TableCell className="date-cell"><Time value={s.LastUpdated} /></TableCell>
      <TableCell className="actions">
        <div className="flex items-center justify-end">
          {tag && <QuickPull name={s.Name} tag={tag} />}
          <Preferences summary={s} />
        </div>
      </TableCell>
    </TableRow>
    {expanded && <TableRow className="expanded-row"><TableCell colSpan={hasSources ? 9 : 8}>
      <div className="flex flex-wrap items-center gap-2">
        {(matches.length ? matches : tags).slice(0, 12).map(t =>
          <Link className="tag-link" to={tagPath(s.Name, t.Tag)} key={t.Tag} title={t.Tag}>{shortTag(t.Tag)}</Link>)}
        <Link to={path} className="link inline-flex items-center gap-1 text-xs">{t.allTags(tags.length)} <ArrowUpRight /></Link>
      </div>
    </TableCell></TableRow>}
  </>
}

export function Catalog({ repos }: { repos: Repository[] }) {
  const { t } = useLanguage()
  const [params, setParams] = useSearchParams()
  const scope = activeScope(params.get('scope'))
  const term = params.get('search')?.trim().toLowerCase() || ''
  const sort = params.get('sortby') || (term ? 'RELEVANCE' : 'UPDATE_TIME')
  const results = findRepos(repos, params)
  const page = Math.max(0, Math.min(Math.ceil(results.length / pageSize) - 1, parseInt(params.get('page') || '0') || 0))
  const choices = hasSources ? [
    { value: 'local', label: t.sources.local, badge: repos.filter(r => source(r.Summary.Name).scope === 'local').length },
    { value: 'cache', label: t.sources.cache, badge: repos.filter(r => source(r.Summary.Name).scope === 'cache').length },
  ] : [
    { value: 'tagged', label: t.hasTags, badge: repos.filter(r => r.Images.length > 0).length },
    { value: 'untagged', label: t.untagged, badge: repos.filter(r => !r.Images.length).length },
  ]
  const tags = repos.reduce((sum, r) => sum + r.Images.length, 0)
  const size = repos.reduce((sum, r) => sum + Number(r.Summary.Size), 0)
  const downloads = repos.reduce((sum, r) => sum + r.Summary.DownloadCount, 0)
  const max = repos.reduce((max, r) => Math.max(max, Number(r.Summary.Size)), 1)
  const filters = [...params].filter(([k]) => ['os', 'arch', 'filter'].includes(k))
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    next.set(key, value)
    setParams(next)
  }
  function column(label: string, key: string) {
    const active = sort === key || (key === 'ALPHABETIC_ASC' && sort === 'ALPHABETIC_DSC')
    return <button className={active ? 'sort active' : 'sort'}
      onClick={() => update('sortby', sort === key && key === 'ALPHABETIC_ASC' ? 'ALPHABETIC_DSC' : key)}>
      {label}{active && (sort === 'ALPHABETIC_ASC' ? <ArrowUp /> : <ArrowDown />)}</button>
  }
  return <>
    <div className="title-row">
      <h1>{t.repositories} <span className="count">{repos.length}</span></h1>
      <div className="summary">
        <span><TagSimple size={16} />{t.tagTotal(tags)}</span>
        <span title={t.indexedSize}><HardDrives size={16} />{formatSize(size)}</span>
        <span><DownloadSimple size={16} />{t.pullTotal(downloads)}</span>
      </div>
    </div>
    <Tile size="f" className="panel">
      <div className="toolbar">
        <SegmentedControl size="sm" aria-label={hasSources ? t.repoSource : t.tagStatus}
          value={scope} onValueChange={v => update('scope', v)}
          options={[{ value: 'all', label: t.all }, ...choices]} />
        <div className="controls">
          <Filters repos={repos} />
          <Choice label={t.sortRepos} value={sort} options={sorts(t)} onChange={v => update('sortby', v)} />
          <Refresh />
        </div>
      </div>
      {(filters.length > 0 || term) && <div className="active-filters">
        <span>{t.resultCount(results.length)}</span>
        {filters.map(([key, v]) =>
          <Button key={key + v} size="sm" variant="soft" onClick={() => {
            const next = new URLSearchParams(params)
            next.delete(key, v)
            next.delete('page')
            setParams(next)
          }}>{facets(t).find(f => f.value === v)?.label || v}<X /></Button>)}
        <button className="link" onClick={() => setParams({})}>{t.reset}</button>
      </div>}
      <Table density="compact" className="catalog" aria-label={t.repositories}>
        <TableHeader><TableRow>
          <TableHead className="repo-cell">{column(t.repository, 'ALPHABETIC_ASC')}</TableHead>
          {hasSources && <TableHead className="source-cell">{t.source}</TableHead>}
          <TableHead className="tag-cell">{term ? t.matchingTag : t.latestTag}</TableHead>
          <TableHead className="count-cell">{column(t.tagCount, 'TAGS')}</TableHead>
          <TableHead className="arch-cell">{t.architecture}</TableHead>
          <TableHead className="size-cell">{column(t.size, 'SIZE')}</TableHead>
          <TableHead className="pull-cell">{column(t.pulls, 'DOWNLOADS')}</TableHead>
          <TableHead className="date-cell">{column(t.updated, 'UPDATE_TIME')}</TableHead>
          <TableHead className="actions">{t.actions}</TableHead>
        </TableRow></TableHeader>
        <TableBody>{results.slice(page * pageSize, (page + 1) * pageSize).map(r =>
          <RepoRow key={r.Summary.Name} repo={r} term={term} max={max} />)}</TableBody>
      </Table>
      {!results.length && <Empty>{repos.length ? <>{t.noMatchingRepos} <Button size="sm" variant="secondary" onClick={() => setParams({})}>{t.resetFilters}</Button></> : t.noRepos}</Empty>}
      <Pagination page={page} count={results.length} setPage={p => update('page', String(p))} />
    </Tile>
  </>
}
