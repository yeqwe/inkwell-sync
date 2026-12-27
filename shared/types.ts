export type Visibility = 'private' | 'public'

export interface NoteSummary {
  id: string
  title: string
  folder: string
  starred: boolean
  excerpt: string
  wordCount: number
  version: number
  visibility: Visibility
  slug: string | null
  publishedAt: number | null
  publicExcerpt: string | null
  tags: string[]
  aliases: string[]
  createdAt: number
  updatedAt: number
  deletedAt: number | null
}

export interface NoteDetail extends NoteSummary {
  body: string
  /** Unknown YAML frontmatter keys preserved verbatim (Obsidian custom properties) */
  extra?: Record<string, unknown>
}

export interface TagInfo {
  id: string
  name: string
  count: number
}

export interface VersionMeta {
  id: string
  noteId: string
  version: number
  author: string
  size: number
  pinned: boolean
  message?: string
  createdAt: number
}

export interface VersionDiffPreviewLine {
  kind: 'add' | 'del'
  text: string
}

/** Change summary for one version compared with its preceding snapshot (same note). */
export interface VersionDiffSummary {
  version: number
  prevVersion: number | null
  added: number
  removed: number
  changed: boolean
  initial: boolean
  lines: number
  sizeDelta: number
  preview: VersionDiffPreviewLine[]
}

export interface VersionTimeline {
  versions: VersionMeta[]
  diffs: VersionDiffSummary[]
  total: number
  currentVersion: number
}

export interface BacklinkItem {
  sourceId: string
  sourceTitle: string
  context: string
  isEmbed: boolean
}

export interface UnlinkedMention {
  sourceId: string
  sourceTitle: string
  context: string
}

export type ImageHostProvider = 'local' | 'github' | 'telegram' | 's3' | 'smms' | 'imgur'

export const IMAGE_HOST_PROVIDERS: ImageHostProvider[] = ['local', 'github', 'telegram', 's3', 'smms', 'imgur']

export const IMAGE_HOST_LABELS: Record<ImageHostProvider, string> = {
  local: '本地图床（R2）',
  github: 'GitHub 仓库',
  telegram: 'Telegram Bot',
  s3: 'S3 兼容存储',
  smms: 'SM.MS',
  imgur: 'Imgur',
}

export interface ImageProviderStatus {
  id: ImageHostProvider
  label: string
  enabled: boolean
  configured: boolean
  /** enabled && configured && secret present (local is always ready) */
  ready: boolean
  secretSet: boolean
  masked: string
  fields: Record<string, string>
}

export interface ImageHostPublic {
  defaultProvider: ImageHostProvider
  /** default provider for attachments (documents, audio, video…) */
  attachmentProvider: ImageHostProvider
  fallbackToLocal: boolean
  providers: ImageProviderStatus[]
  mediaCount: number
  mediaBytes: number
  /** GitHub media still storing legacy absolute CDN URLs in notes (need relink to /m/{key}) */
  legacyGithubMedia?: number
}

export interface AttachmentProviderOption {
  id: ImageHostProvider
  label: string
  enabled: boolean
  ready: boolean
}

export interface FileUploadConfig {
  defaultProvider: ImageHostProvider
  fallbackToLocal: boolean
  maxBytes: number
  telegramMaxBytes: number
  providers: AttachmentProviderOption[]
}

export interface FileMeta {
  key: string
  filename: string
  mime: string
  size: number
  provider: string
  url: string
  createdAt: number
}

export interface MediaItem {
  id: string
  key: string
  provider: string
  url: string
  filename: string
  mime: string
  size: number
  hash: string
  createdAt: number
}

export interface MigrateItem {
  mediaId: string
  key: string
  filename: string
  mime: string
  size: number
  refCount: number
  notes: { id: string; title: string }[]
}

export interface MigratePreview {
  provider: ImageHostProvider
  ready: boolean
  items: MigrateItem[]
  totalFiles: number
  totalSize: number
  notesAffected: number
}

export interface GithubRelinkItem {
  mediaId: string
  key: string
  filename: string
  mime: string
  size: number
  oldUrl: string
  refCount: number
  notes: { id: string; title: string }[]
}

export interface GithubRelinkPreview {
  items: GithubRelinkItem[]
  totalFiles: number
  notesAffected: number
  linksAffected: number
  /** Keyset cursor for the next batch of notes; null when the scan is complete. */
  nextCursor?: string | null
  /** Notes scanned in this batch. */
  scanned?: number
}

export interface GithubRelinkResult {
  ok: true
  mediaUpdated: number
  notesUpdated: number
  linksRewritten: number
  failedNotes: number
  remainingLegacy: number
  /** Keyset cursor for the next batch; null/absent when complete. */
  nextCursor?: string | null
  done?: boolean
  scanned?: number
}

export interface BackupItem {
  id: string
  kind: string
  size: number
  noteCount: number
  assetCount: number
  note: string
  status: string
  createdAt: number
}

/* ---------- API access tokens ---------- */

export const API_SCOPES = ['notes:read', 'notes:write', 'notes:delete', 'tasks:read', 'tasks:write', 'media:write', 'publish:write'] as const
export type ApiScope = (typeof API_SCOPES)[number]

export const API_TOKEN_PRESETS: Record<'read' | 'readwrite' | 'full', ApiScope[]> = {
  read: ['notes:read'],
  readwrite: ['notes:read', 'notes:write'],
  full: ['notes:read', 'notes:write', 'notes:delete', 'media:write', 'tasks:read', 'tasks:write'],
}

export interface ApiTokenInfo {
  id: string
  name: string
  prefix: string
  scopes: string[]
  createdAt: number
  expiresAt: number | null
  lastUsedAt: number | null
  lastUsedIp: string | null
  revokedAt: number | null
}

export interface ApiTokenCreated {
  token: ApiTokenInfo
  secret: string
}

export interface ActivityItem {
  id: string
  action: string
  targetType: string
  targetId: string
  meta: Record<string, unknown>
  createdAt: number
}
