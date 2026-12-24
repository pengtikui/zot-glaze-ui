import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router'
import { TerminalWindowIcon } from '@phosphor-icons/react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertContent, AlertDescription, AlertIcon } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { KeyValueList } from '@/components/ui/key-value-list'
import { Tile } from '@/components/ui/tile'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLanguage } from './i18n/Language'
import { imageDetail, relatedImages, vulnerabilities, type Relation } from './api'
import { pageTitle } from './brand'
import { artifact, digestPreview, formatSize, platformName, pullCommand, repoPath } from './model'
import { Breadcrumbs, Choice, CopyButton, Digest, Empty, ErrorAlert, host, Pagination, Pending, Property, Refresh,
  RepoIcon, Signing, Source, Time } from './shared'
import { Description, ExternalLink, TagTable } from './RepoPage'
import type { HistoryEntry, ImageDetail, ManifestDetail, Referrer } from './types'

function PullBar({ image, manifest, isArtifact }: { image: ImageDetail; manifest?: ManifestDetail; isArtifact: boolean }) {
  const { t } = useLanguage()
  const tools = isArtifact ? ['ORAS', 'Podman'] : ['Docker', 'Podman', 'Skopeo', 'ORAS']
  const [tool, setTool] = useState(tools[0])
  const [ref, setRef] = useState('tag')
  const references = [{ value: 'tag', label: t.byTag }, { value: 'index', label: t.byDigest }]
  if (manifest && manifest.Digest !== image.Digest) references.push({ value: 'manifest', label: t.byPlatform })
  const suffix = ref === 'tag' ? ':' + image.Tag : '@' + (ref === 'manifest' && manifest ? manifest.Digest : image.Digest)
  const command = pullCommand(tool, `${host}/${image.RepoName}${suffix}`, isArtifact)
  return <div className="pull-bar">
    <TerminalWindowIcon size={20} className="text-glaze-n600" />
    <Choice label={t.pullTool} value={tool} onChange={setTool} options={tools.map(value => ({ value, label: value }))} />
    <Choice label={t.pullBy} value={ref} onChange={setRef} options={references} />
    <code>{command}</code>
    <CopyButton value={command} label={t.copyPull}>{t.copyCommand}</CopyButton>
  </div>
}

function Layers({ manifest, isArtifact }: { manifest?: ManifestDetail; isArtifact: boolean }) {
  const { t, locale } = useLanguage()
  const history: HistoryEntry[] = manifest?.History || []
  const layers = manifest?.Layers || []
  const entries: HistoryEntry[] = !isArtifact && history.length ? history :
    layers.map(layer => ({ Layer: layer, HistoryDescription: null }))
  if (!entries.length) return <Empty>{t.noLayers}</Empty>
  return <Accordion multiple className="layers">
    {entries.map(({ Layer: layer, HistoryDescription: h }, index) => {
      const command = h?.CreatedBy || layer?.Digest || t.emptyLayer
      return <AccordionItem key={index}>
        <AccordionTrigger>
          <span className="muted">{String(index + 1).padStart(2, '0')}</span>
          <code className="truncate">{command}</code>
          <span className="layer-digest">{layer?.Digest && command !== layer.Digest ? digestPreview(layer.Digest) : ''}</span>
          <span className="text-right">{h?.EmptyLayer ? t.emptyLayer : formatSize(layer?.Size)}</span>
        </AccordionTrigger>
        <AccordionContent className="layer-body">
          <pre>{command}</pre>
          <div className="metadata">
            {layer?.Digest && <span>{t.digest} <Digest value={layer.Digest} /></span>}
            {h?.Created && <span>{new Date(h.Created).toLocaleString(locale)}</span>}
            {h?.Author && <span>{h.Author}</span>}{h?.Comment && <span>{h.Comment}</span>}
            <CopyButton label={h?.CreatedBy ? t.copyBuild : t.copyDigest} value={command} />
          </div>
        </AccordionContent>
      </AccordionItem>
    })}
  </Accordion>
}

function Related({ field, image, digest }: { field: Relation; image: string; digest: string }) {
  const { t } = useLanguage()
  const [page, setPage] = useState(0)
  const result = useQuery({
    queryKey: ['related', field, image, digest, page],
    queryFn: ctx => relatedImages(field, image, digest, page, ctx.signal),
  })
  if (result.error) return <ErrorAlert error={result.error} retry={() => result.refetch()} />
  if (!result.data) return <Pending />
  return result.data.Results.length ? <>
    <TagTable tags={result.data.Results} />
    <Pagination count={result.data.Page.TotalCount} page={page} setPage={setPage} />
  </> : <Empty>{field === 'BaseImageList' ? t.noBase : t.noDerived}</Empty>
}

function References({ refs }: { refs: Referrer[] }) {
  const { t } = useLanguage()
  if (!refs.length) return <Empty>{t.noReferrers}</Empty>
  return refs.map(r => <div className="ref" key={r.Digest}>
    <div className="metadata">
      <b>{r.ArtifactType || r.MediaType}</b><Digest value={r.Digest} />{formatSize(r.Size)}
    </div>
    {!!r.Annotations?.length && <KeyValueList layout="grid" className="properties mt-2">
      {r.Annotations.map(a => <Property key={a.Key} label={a.Key}>{a.Value}</Property>)}
    </KeyValueList>}
  </div>)
}

function Vulnerabilities({ image }: { image: string }) {
  const { t } = useLanguage()
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [exclude, setExclude] = useState('')
  const [severity, setSeverity] = useState('')
  const result = useQuery({
    queryKey: ['vulnerabilities', image, search, exclude, severity, page],
    queryFn: ctx => vulnerabilities(image, search, exclude, severity, page, ctx.signal),
  })
  if (result.error) return <ErrorAlert error={result.error} retry={() => result.refetch()} />
  if (result.data === null) return <Empty>{t.scanDisabled}</Empty>
  const data = result.data
  return <div className="p-4">
    <div className="mb-3 flex flex-wrap gap-2">
      <Input aria-label={t.searchCve} size="sm" className="max-w-60" placeholder={t.searchCveHint}
        value={search} onChange={e => { setSearch(e.target.value); setPage(0) }} />
      <Input aria-label={t.excludeCve} size="sm" className="max-w-60" placeholder={t.excludeHint} value={exclude}
        onChange={e => { setExclude(e.target.value); setPage(0) }} />
      <Choice label={t.severity} value={severity} onChange={v => { setSeverity(v); setPage(0) }}
        options={Object.entries(t.levels).map(([key, label]) => ({ value: key === 'all' ? '' : key, label }))} />
    </div>
    {!data ? <Pending /> : <>
      <div className="metadata">{t.resultCount(data.Page.TotalCount)}
        {data.Summary && <span>{t.levels.CRITICAL} {data.Summary.CriticalCount} · {t.levels.HIGH} {data.Summary.HighCount} · {t.levels.MEDIUM} {data.Summary.MediumCount} · {t.levels.LOW} {data.Summary.LowCount}</span>}
      </div>
      <Accordion multiple className="mt-3 [overflow-wrap:anywhere]">
        {data.CVEList?.map(cve => <AccordionItem key={cve.Id} value={cve.Id}>
          <AccordionTrigger className="text-left">
            {t.levels[cve.Severity as keyof typeof t.levels] ?? cve.Severity} · {cve.Id} · {cve.Title}
          </AccordionTrigger>
          <AccordionContent className="space-y-2">
            <p>{cve.Description}</p><ExternalLink url={cve.Reference} label={t.reference} />
            {cve.PackageList?.map((pkg, i) => <p key={i}>{pkg.Name} {pkg.InstalledVersion} {pkg.PackagePath} · {t.fixedVersion} {pkg.FixedVersion || '—'}</p>)}
          </AccordionContent>
        </AccordionItem>)}
      </Accordion>
      <Pagination page={page} count={data.Page.TotalCount} setPage={setPage} />
    </>}
  </div>
}

function ImageView({ image }: { image: ImageDetail }) {
  const { t } = useLanguage()
  const [params, setParams] = useSearchParams()
  const { RepoName: name, Tag: tag, Manifests: manifests } = image
  const requested = params.get('digest')
  const manifest = manifests.find(m => m.Digest === requested) || manifests.find(m => m.Platform?.Os && m.Platform.Os !== 'unknown') || manifests[0]
  const digest = manifest?.Digest || image.Digest
  const ref = name + ':' + tag
  const refs = [...new Map([...(image.Referrers || []), ...(manifest?.Referrers || [])].map(r => [r.Digest, r])).values()]
  const media = manifest?.ArtifactType || image.ArtifactType
  const isArtifact = artifact(media)
  const sections = [
    ['layers', isArtifact ? t.files : t.layers],
    ['uses', t.baseImages],
    ['used-by', t.derivedImages],
    ['vulnerabilities', t.vulnerabilities],
    ['referrers', t.referrers],
  ]
  const current = sections.find(([key]) => key === params.get('tab'))?.[0] || 'layers'
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    next.set(key, value)
    setParams(next, { replace: true })
  }
  return <>
    <Tile size="f" className="detail">
      <div className="detail-heading">
        <h1><RepoIcon name={name} /><span><Link className="link" to={repoPath(name)}>{name}</Link><span className="muted">:</span>{tag}</span></h1>
        <Source name={name} />
        <div className="ml-auto flex items-center gap-2">
          {!!manifest && <Choice label={t.platform} value={digest} onChange={v => change('digest', v)}
            options={manifests.map(m => ({
              value: m.Digest,
              label: (platformName(m.Platform) || t.unknownPlatform) + (manifests.some(other => other !== m &&
                platformName(m.Platform) === platformName(other.Platform)) ? ' · ' + digestPreview(m.Digest) : ''),
            }))} />}
          <Refresh />
        </div>
      </div>
      {requested && requested !== digest && <Alert status="warning" className="mt-3">
        <AlertIcon /><AlertContent>
          <AlertDescription>{t.missingPlatform(platformName(manifest?.Platform) || t.unknownPlatform)}</AlertDescription>
        </AlertContent>
      </Alert>}
      <div className="metadata">
        <KeyValueList layout="grid" className="properties">
          <Property label={t.size}>{formatSize(manifest?.Size || image.Size)}</Property>
          <Property label={t.pulls}>{image.DownloadCount}</Property>
          <Property label={t.built}><Time value={manifest?.LastUpdated || image.LastUpdated} /></Property>
          <Property label={t.tagged}><Time value={image.TaggedTimestamp} /></Property>
        </KeyValueList>
        <Signing signed={manifest?.IsSigned || image.IsSigned} signatures={manifest?.IsSigned ? manifest.SignatureInfo : image.SignatureInfo} />
        {isArtifact && <b>{media}</b>}
      </div>
      <KeyValueList layout="grid" className="properties digests">
        <Property label={t.platformDigest}><Digest value={digest} /></Property>
        {image.Digest !== digest && <Property label={t.indexDigest}><Digest value={image.Digest} /></Property>}
        {manifest?.ConfigDigest && <Property label={t.configDigest}><Digest value={manifest.ConfigDigest} /></Property>}
      </KeyValueList>
      <Description info={image} />
      <PullBar key={digest} image={image} manifest={manifest} isArtifact={isArtifact} />
    </Tile>
    <Tile size="f" className="panel">
      <Tabs key={digest} value={current} onValueChange={v => change('tab', String(v))} className="gap-0">
        <div className="tab-scroll">
          <TabsList aria-label={t.imageInfo}>
            {sections.map(([value, label]) => <TabsTrigger key={value} value={value}>{label}</TabsTrigger>)}
          </TabsList>
        </div>
        <TabsContent value="layers"><Layers manifest={manifest} isArtifact={isArtifact} /></TabsContent>
        <TabsContent value="uses"><Related field="BaseImageList" image={ref} digest={digest} /></TabsContent>
        <TabsContent value="used-by"><Related field="DerivedImageList" image={ref} digest={digest} /></TabsContent>
        <TabsContent value="vulnerabilities"><Vulnerabilities image={name + '@' + digest} /></TabsContent>
        <TabsContent value="referrers"><References refs={refs} /></TabsContent>
      </Tabs>
    </Tile>
  </>
}

export function ImagePage() {
  const { name = '', tag = '' } = useParams()
  const ref = name + ':' + tag
  const data = useQuery({ queryKey: ['image', ref], queryFn: ctx => imageDetail(ref, ctx.signal) })
  useEffect(() => { document.title = pageTitle(ref) }, [ref])
  return <>
    <Breadcrumbs repo={name} tag={tag} />
    {data.error ? <ErrorAlert error={data.error} retry={() => data.refetch()} /> :
      data.data ? <ImageView key={ref} image={data.data} /> : <Pending />}
  </>
}
