import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { ArrowSquareOutIcon, CaretRightIcon, MagnifyingGlassIcon, TrashIcon } from '@phosphor-icons/react'
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { CountBadge } from '@/components/ui/count-badge'
import { Input, InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input'
import { KeyValueList } from '@/components/ui/key-value-list'
import { Tile } from '@/components/ui/tile'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useLanguage } from './i18n/Language'
import { deleteTag, pageSize } from './api'
import { pageTitle } from './brand'
import { formatSize, matchingTags, platformName, tagPath, tagTime } from './model'
import { Breadcrumbs, Choice, Digest, Empty, ErrorAlert, Pagination, Pending, Platforms,
  Preferences, Property, QuickPull, Refresh, RepoIcon, Signing, Source, Time, useNotify } from './shared'
import type { Metadata, Repository, Tag } from './types'

export function ExternalLink({ url, label }: { url?: string; label: string }) {
  if (!url || !/^https?:\/\//i.test(url)) return null
  return <a className="link inline-flex items-center gap-1" href={url} title={url} target="_blank" rel="noreferrer">
    {label}<ArrowSquareOutIcon size={14} /></a>
}

export function Description({ info }: { info?: (Metadata & { Vendor: string }) | null }) {
  const { t } = useLanguage()
  if (!info) return null
  return <>
    {(info.Title || info.Description) && <div className="description">
      {info.Title && <strong>{info.Title}</strong>} {info.Description !== info.Title && info.Description}
    </div>}
    <div className="metadata optional">
      {(info.Vendor || info.Licenses || info.Authors) && <KeyValueList layout="grid" className="properties">
        {info.Vendor && <Property label={t.vendor}>{info.Vendor}</Property>}
        {info.Licenses && <Property label={t.license}>{info.Licenses}</Property>}
        {info.Authors && <Property label={t.authors}>{info.Authors}</Property>}
      </KeyValueList>}
      <ExternalLink url={info.Source} label={t.sourceCode} />
      <ExternalLink url={info.Documentation} label={t.docs} />
    </div>
  </>
}

function DeleteTag({ name, tag }: { name: string; tag: Tag }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const notify = useNotify()
  const client = useQueryClient()
  const removal = useMutation({
    mutationFn: () => deleteTag(name, tag),
    onSuccess: async () => {
      setOpen(false)
      notify('deleted')
      await client.invalidateQueries()
    },
  })
  if (import.meta.env.DEV || !tag.IsDeletable) return null
  return <AlertDialog open={open} onOpenChange={next => {
    if (removal.isPending) return
    setOpen(next)
    setConfirmation('')
    removal.reset()
  }}>
    <AlertDialogTrigger render={<Button variant="ghost" size="icon" className="size-8 hover:text-glaze-coral-700" />}
      aria-label={`${t.deleteTag} ${tag.Tag}`} title={t.deleteTag}><TrashIcon size={16} /></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogTitle>{t.deleteTag}</AlertDialogTitle>
      <AlertDialogDescription className="mt-2 [overflow-wrap:anywhere]">
        {t.deleteFrom(name)}
        <b className="my-2 block font-mono">{tag.Tag}</b>
        {t.deleteWarning}
      </AlertDialogDescription>
      <Input className="mt-4 font-mono" aria-label={t.confirmTag} autoComplete="off"
        value={confirmation} onChange={e => setConfirmation(e.target.value)} />
      {removal.error && <div className="mt-3"><ErrorAlert error={removal.error} /></div>}
      <AlertDialogFooter>
        <AlertDialogCancel disabled={removal.isPending}>{t.cancel}</AlertDialogCancel>
        <Button disabled={confirmation !== tag.Tag} loading={removal.isPending} variant="danger" onClick={() => removal.mutate()}>
          {removal.isPending ? t.deleting : t.confirmDelete}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
}

function TagRow({ name, tag, related }: { name: string; tag: Tag; related: boolean }) {
  const { t } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  return <>
    <TableRow data-state={expanded ? 'selected' : undefined} className="tag-row">
      <TableCell className="tag-name">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="expand" disabled={!tag.Manifests.length}
            aria-label={expanded ? t.hidePlatforms(tag.Tag) : t.showPlatforms(tag.Tag)} aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}><CaretRightIcon weight="bold" size={13} /></Button>
          <Link className="link break-all font-mono font-semibold" to={tagPath(name, tag.Tag)}>
            {related && name + ':'}{tag.Tag}</Link>
        </div>
      </TableCell>
      <TableCell className="tag-digest"><Digest value={tag.Digest} /></TableCell>
      <TableCell className="arch-cell"><Platforms manifests={tag.Manifests} /></TableCell>
      <TableCell className="size-cell">{formatSize(tag.Size)}</TableCell>
      <TableCell className="pull-cell">{tag.DownloadCount}</TableCell>
      <TableCell className="date-cell"><Time value={tagTime(tag)} /></TableCell>
      <TableCell className="actions"><div className="flex justify-end gap-1">
        <QuickPull name={name} tag={tag} />{!related && <DeleteTag name={name} tag={tag} />}
      </div></TableCell>
    </TableRow>
    {expanded && <TableRow className="expanded-row"><TableCell colSpan={7}>
      {tag.Manifests.map(m => <div className="manifest-row" key={m.Digest}>
        <Link to={tagPath(name, tag.Tag, m.Digest)} className="link font-medium">{platformName(m.Platform) || t.unknownPlatform}</Link>
        <Digest value={m.Digest} /><span>{formatSize(m.Size)}</span>
      </div>)}
    </TableCell></TableRow>}
  </>
}

export function TagTable({ tags, name }: { tags: Tag[]; name?: string }) {
  const { t } = useLanguage()
  return <Table density="compact" className="tag-table" aria-label={t.imageTags}>
    <TableHeader><TableRow>
      <TableHead className="tag-name">{name ? t.tag : t.image}</TableHead>
      <TableHead className="tag-digest">{t.digest}</TableHead>
      <TableHead className="arch-cell">{t.architecture}</TableHead>
      <TableHead className="size-cell">{t.size}</TableHead>
      <TableHead className="pull-cell">{t.pulls}</TableHead>
      <TableHead className="date-cell">{t.tagged}</TableHead>
      <TableHead className="actions">{t.actions}</TableHead>
    </TableRow></TableHeader>
    <TableBody>{tags.map(t => <TagRow name={name || t.RepoName} related={!name}
      key={t.RepoName + ':' + t.Tag + t.Digest} tag={t} />)}</TableBody>
  </Table>
}

function Tags({ repo }: { repo: Repository }) {
  const { t } = useLanguage()
  const [term, setTerm] = useState('')
  const [sort, setSort] = useState('desc')
  const [index, setIndex] = useState(0)
  const results = matchingTags(repo, term).sort((a, b) => {
    const diff = (Date.parse(tagTime(b) || '') || 0) - (Date.parse(tagTime(a) || '') || 0)
    if (sort === 'asc') return -diff
    if (sort === 'name') return a.Tag.localeCompare(b.Tag)
    if (sort === 'reverse') return b.Tag.localeCompare(a.Tag)
    return diff
  })
  const page = Math.max(0, Math.min(index, Math.ceil(results.length / pageSize) - 1))
  return <Tile size="f" className="panel">
    <div className="toolbar">
      <h2>{t.tags} <CountBadge hue="accent" count={results.length} /></h2>
      <div className="controls">
        <InputGroup size="sm" className="max-w-72">
          <InputGroupAddon><MagnifyingGlassIcon size={16} /></InputGroupAddon>
          <InputGroupInput aria-label={t.searchTags} placeholder={t.searchTags} value={term}
            onChange={e => { setIndex(0); setTerm(e.target.value) }} />
        </InputGroup>
        <Choice value={sort} label={t.sortTags} onChange={v => { setIndex(0); setSort(v) }}
          options={[{ value: 'desc', label: t.newest }, { value: 'asc', label: t.oldest },
            { value: 'name', label: t.nameAsc }, { value: 'reverse', label: t.nameDesc }]} />
      </div>
    </div>
    {results.length ? <TagTable tags={results.slice(page * pageSize, (page + 1) * pageSize)} name={repo.Summary.Name} />
      : <Empty>{term ? t.noMatchingTags : t.emptyRepo}</Empty>}
    <Pagination page={page} setPage={setIndex} count={results.length} />
  </Tile>
}

export function RepoPage({ repos, loading }: { repos: Repository[]; loading: boolean }) {
  const { t } = useLanguage()
  const { name = '' } = useParams()
  const repo = repos.find(r => r.Summary.Name === name)
  useEffect(() => { document.title = pageTitle(name) }, [name])
  if (loading) return <Pending />
  if (!repo) return <><Breadcrumbs repo={name} /><Empty>{t.errors.missingRepo}</Empty></>
  const s = repo.Summary
  return <>
    <Breadcrumbs repo={name} />
    <Tile size="f" className="detail">
      <div className="detail-heading">
        <h1><RepoIcon name={name} />{name}</h1><Source name={name} />
        <div className="ml-auto flex items-center gap-2"><Preferences summary={s} /><Refresh /></div>
      </div>
      <div className="metadata">
        <KeyValueList layout="grid" className="properties">
          <Property label={t.size}>{repo.Images.length ? formatSize(s.Size) : '—'}</Property>
          <Property label={t.pulls}>{s.DownloadCount}</Property>
          <Property label={t.stars}>{s.StarCount}</Property>
          <Property label={t.updated}><Time value={s.LastUpdated} /></Property>
        </KeyValueList>
        {s.NewestImage && <Signing signed={s.NewestImage.IsSigned} signatures={s.NewestImage.SignatureInfo} />}
        {repo.Images.length > 0 && <Platforms manifests={repo.Images.flatMap(t => t.Manifests)} />}
      </div>
      <Description info={s.NewestImage} />
    </Tile>
    <Tags key={name} repo={repo} />
  </>
}
