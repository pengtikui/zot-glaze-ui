export interface Platform {
  Os: string | null
  Arch: string | null
}

export interface Layer {
  Size: string
  Digest: string
}

export interface HistoryEntry {
  Layer: Layer | null
  HistoryDescription: {
    Created: string | null
    CreatedBy: string | null
    Author: string | null
    Comment: string | null
    EmptyLayer: boolean | null
  } | null
}

export interface Referrer {
  Digest: string
  MediaType: string
  ArtifactType: string
  Size: number
  Annotations: { Key: string; Value: string }[]
}

export interface Manifest extends Layer {
  Platform: Platform | null
}

export interface Signature {
  Tool: string
  IsTrusted: boolean | null
  Author: string
}

export interface Tag extends Layer {
  Tag: string
  RepoName: string
  LastUpdated: string | null
  TaggedTimestamp: string | null
  IsDeletable: boolean | null
  IsSigned: boolean
  DownloadCount: number
  ArtifactType: string
  Vendor: string
  Manifests: Manifest[]
}

export interface Metadata {
  Labels: string
  Title: string
  Description: string
  Source: string
  Documentation: string
  Licenses: string
  Authors: string
  SignatureInfo: Signature[] | null
}

export interface ManifestDetail extends Manifest {
  ConfigDigest: string
  Layers: Layer[] | null
  History: HistoryEntry[] | null
  Referrers: Referrer[] | null
  IsSigned: boolean
  SignatureInfo: Signature[] | null
  LastUpdated: string | null
  DownloadCount: number
  ArtifactType: string
}

export interface ImageDetail extends Tag, Metadata {
  MediaType: string
  Referrers: Referrer[] | null
  Manifests: ManifestDetail[]
  PushTimestamp: string | null
  LastPullTimestamp: string | null
  PushedBy: string
}

export interface Summary {
  Name: string
  Size: string
  LastUpdated: string | null
  DownloadCount: number
  StarCount: number
  IsStarred: boolean
  IsBookmarked: boolean
  Platforms: Platform[] | null
  NewestImage: (Metadata & { Tag: string; Digest: string; IsSigned: boolean; Vendor: string }) | null
}

export interface Repository {
  Summary: Summary
  Images: Tag[]
}

export interface CVE {
  Id: string
  Title: string
  Description: string
  Severity: string
  Reference: string
  PackageList: { Name: string; InstalledVersion: string; FixedVersion: string; PackagePath: string }[] | null
}

export interface CVEPage {
  CVEList: CVE[]
  Page: { TotalCount: number }
  Summary: { Count: number; CriticalCount: number; HighCount: number; MediumCount: number; LowCount: number; UnknownCount: number }
}
