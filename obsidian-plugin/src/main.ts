import { Plugin, Notice, PluginSettingTab, Setting, TFile, TFolder, requestUrl } from 'obsidian'
import { InkwellClient, ApiError, type VersionTimeline } from './api'
import {
  PLUGIN_VERSION,
  SYNC_PROTOCOL_VERSION,
  evaluateSyncCompatibility,
  type SyncCapabilities,
  type SyncCompatibility,
} from '../../shared/sync-protocol'
import { adaptivePollDelayMs } from './sync-policy'
import {
  normBody,
  hashText,
  isSha256Hash,
  legacyHashText,
  legacyMetaHashOf,
  stampInkwellId,
  pathKey,
  posixDirname,
  posixBasename,
  stripMd,
  normFolder,
  planNotePath,
  renderNoteFile,
  parseLocalNote,
  listMediaKeys,
  findAttachmentRefs,
  cleanAttachmentTarget,
  normPosixPath,
  rewriteMediaToLocal,
  rewriteMediaToRemote,
  merge3,
  metaHashOf,
  conflictCopyTitle,
  stableJson,
  type LocalNoteFile,
  type RemoteNote,
} from './core'
import { BLOCKED_EXTS, MAX_ATTACHMENT_BYTES, MAX_TELEGRAM_ATTACHMENT_BYTES, mimeFromExt } from '../../shared/files'
import { VersionHistoryModal, NamedVersionModal } from './version-modal'
import { PLUGIN_CSS } from './theme'
import { InkwellSyncView, VIEW_TYPE_INKWELL_SYNC } from './view'
import { InkwellTasksView, VIEW_TYPE_INKWELL_TASKS } from './task-view'

interface PluginSettings {
  serverUrl: string
  token: string
  deviceName: string
  autoSync: boolean
  intervalSec: number
  /** Upload local attachments referenced by notes before pushing a note */
  syncAttachments: boolean
  /** 'all' = images + documents, 'images' = only images */
  attachmentScope: 'all' | 'images'
  /** Max single attachment size in MB before it is skipped with a warning */
  attachmentMaxMb: number
  /** Keep all remote media as full https://… Markdown URLs in Obsidian (no download into assets/) */
  keepRemoteMedia: boolean
  /** Adaptive scheduling: stretch idle polling, backoff on failures, pause when hidden/offline */
  adaptiveSync: boolean
}

interface NoteMapping {
  path: string
  title: string
  folder: string
  version: number
  baseHash: string
  metaHash: string
  updatedAt: number
}

interface MediaMapping {
  path: string
  filename: string
  mime: string
  size: number
  /** Final remote URL written into note bodies (external image-host URL, /m/<key> or /gh/<key>). */
  url?: string
  /** Storage provider (local / github / telegram / s3 / …) when known. */
  provider?: string
  /** Local file mtime when uploaded from this device (cache validation). */
  mtime?: number
}

export interface RecentFileChange {
  path: string
  action: string
}

export interface SyncLogEntry {
  at: number
  trigger: string
  ok: boolean
  ms: number
  pulled: number
  pushed: number
  adopted?: number
  stamped?: number
  conflicts: number
  deleted: number
  error?: string
  files?: RecentFileChange[]
}

export interface SyncProgress {
  active: boolean
  phase: string
  done: number
  total: number
  detail: string
}

interface SyncState {
  /** Legacy millisecond `updated_at` boundary (pre-change-feed plugin). Kept for first-run migration only. */
  since: number
  /** Change-feed cursor (`changes.id`), the authoritative incremental sync position. */
  sinceSeq?: number
  notes: Record<string, NoteMapping>
  media: Record<string, MediaMapping>
  lastSyncAt: number
  lastError: string
  /** Schema version of local mappings: 0/1 = legacy FNV hashes without inkwell_id; 2 = SHA-256 + inkwell_id. */
  schemaVersion?: number
  /** One-time migration done: local attachment links rewritten to full remote URLs in keepRemoteMedia mode. */
  mediaLocalMigrated?: number
  /** Durable queue of note ids edited locally and waiting to be pushed (survives reload/update). */
  pendingPush?: string[]
  /** Durable queue of note ids deleted locally and waiting to be deleted remotely. */
  pendingDeletes?: string[]
  /** Last capability document fetched from the server (advertised protocol/features/limits). */
  serverCaps?: SyncCapabilities | null
  serverCapsAt?: number
  serverCapsFor?: string
  syncLog: SyncLogEntry[]
}

interface PluginData {
  settings: PluginSettings
  state: SyncState
}

interface SyncStats {
  pushed: number
  pulled: number
  adopted?: number
  stamped?: number
  uploaded?: number
  uploadedWarnings?: string[]
  conflicts: number
  deleted: number
  skipped: number
  /** Local changes that failed to push in this round; kept queued for automatic retry. */
  deferred?: number
  recent: RecentFileChange[]
}

interface PluginCompatibilityView extends SyncCompatibility {
  caps: SyncCapabilities | null
  legacy?: boolean
  checkedAt?: number
}

interface ReconcileResult {
  moved: { id: string; oldPath: string; newPath: string }[]
  stamped: number
  migratedHashes: number
  missing: string[]
  ambiguous: string[]
  stampFailed: number
}

const DEFAULT_SETTINGS: PluginSettings = {
  serverUrl: 'https://inkwell.ydxu.workers.dev',
  token: '',
  deviceName: 'Obsidian',
  autoSync: true,
  intervalSec: 60,
  syncAttachments: true,
  attachmentScope: 'all',
  attachmentMaxMb: 20,
  keepRemoteMedia: true,
  adaptiveSync: true,
}

function defaultState(): SyncState {
  return {
    since: 0,
    notes: {},
    media: {},
    lastSyncAt: 0,
    lastError: '',
    schemaVersion: 0,
    pendingPush: [],
    pendingDeletes: [],
    syncLog: [],
  }
}

function isHiddenPath(p: string): boolean {
  const segs = p.split('/')
  if (segs.some((s) => s.startsWith('.') || s === 'node_modules')) return true
  if (!/\.md$/i.test(p)) return true
  return false
}

function extFromName(name: string): string {
  const m = /\.([a-zA-Z0-9]{1,8})$/.exec(name || '')
  return m ? m[1].toLowerCase() : ''
}

function extFromMime(mime: string): string {
  const m = /^[^/]+\/([a-z0-9.+-]+)/i.exec(mime || '')
  if (!m) return 'bin'
  const sub = m[1].toLowerCase()
  const map: Record<string, string> = {
    jpeg: 'jpg',
    'svg+xml': 'svg',
    'x-icon': 'ico',
    'msword': 'doc',
    'plain': 'txt',
    'markdown': 'md',
    'pdf': 'pdf',
    'png': 'png',
    'gif': 'gif',
    'webp': 'webp',
    'avif': 'avif',
    'mp4': 'mp4',
    'mpeg': 'mp3',
    'zip': 'zip',
    'json': 'json',
  }
  return map[sub] || sub.replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin'
}

function mappingFromRemote(note: RemoteNote, path: string): NoteMapping {
  return {
    path,
    title: note.title,
    folder: normFolder(note.folder || ''),
    version: note.version,
    baseHash: hashText(normBody(note.body || '')),
    metaHash: metaHashOf({ title: note.title, folder: note.folder || '', tags: note.tags || [], aliases: note.aliases || [], extra: note.extra || {} }),
    updatedAt: note.updatedAt,
  }
}

function sameList(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

function recordChange(stats: SyncStats, path: string, action: string) {
  if (!path) return
  if (!stats.recent) stats.recent = []
  const i = stats.recent.findIndex((x) => x.path === path)
  if (i >= 0) stats.recent.splice(i, 1)
  stats.recent.push({ path, action })
  if (stats.recent.length > 60) stats.recent.shift()
}

function fmtTime(ts: number): string {
  if (!ts) return '—'
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/**
 * Yield to the event loop without using timers.
 * Chromium applies intensive background throttling to hidden/minimized windows: chained
 * setTimeout() calls are then only allowed ~once per minute. The reconcile loop used
 * setTimeout(0) every 25 notes (≈190 yields), so background syncs took 3+ hours and retry
 * backoffs stalled. MessageChannel tasks are not timer tasks and keep running normally.
 */
function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    const ch = new MessageChannel()
    ch.port1.onmessage = () => {
      ch.port1.close()
      ch.port2.close()
      resolve()
    }
    ch.port2.postMessage(null)
  })
}

/** Timeout for one HTTP request; large uploads get more room than reads. */
const REQUEST_TIMEOUT_MS_GET = 30_000
const REQUEST_TIMEOUT_MS_WRITE = 120_000

export default class InkwellSyncPlugin extends Plugin {
  /** Launch timestamp: the sync panel shows only log entries at/after this point. */
  readonly sessionStartedAt = Date.now()
  data: PluginData = { settings: { ...DEFAULT_SETTINGS }, state: defaultState() }
  private dirtyIds = new Set<string>()
  private pendingDeletes = new Set<string>()
  private syncingPromise: Promise<SyncStats | null> | null = null
  /** Single-flight guard for "上传本地未同步笔记" — prevents concurrent duplicates. */
  uploadingPromise: Promise<void> | null = null
  progress: SyncProgress = { active: false, phase: '空闲', done: 0, total: 0, detail: '' }
  lastActiveFile: TFile | null = null
  ribbonEl: HTMLElement | null = null
  private untrackedCache = { at: 0, count: 0 }
  private suppressEvents = 0
  private refreshTimer: number | null = null
  private refreshFullPending = false
  private syncStartedAt = 0
  private syncTrigger = 'manual'
  private statusBarEl: HTMLElement | null = null
  private settingsStatusEl: HTMLElement | null = null
  private debounceTimer: number | null = null
  private autoTimerId: number | null = null
  private disposed = false
  private capsLoading: Promise<SyncCompatibility> | null = null
  private timelineCache = new Map<string, { at: number; version: number; data: VersionTimeline }>()
  private consecutiveIdlePolls = 0
  private consecutiveSyncFailures = 0
  private wasHidden = false
  private mediaMeta = new Map<string, { key: string; url: string; filename: string; mime: string; size: number; provider: string }>()
  private mediaMetaLoadedAt = 0
  private mediaMetaLoading: Promise<void> | null = null
  private mediaPathsCache: Record<string, { path: string; url?: string }> = {}

  async onload() {
    await this.loadPluginData()
    this.addSettingTab(new InkwellSettingTab(this.app as any, this))
    this.registerView(VIEW_TYPE_INKWELL_SYNC, (leaf: any) => new InkwellSyncView(leaf, this))
    this.registerView(VIEW_TYPE_INKWELL_TASKS, (leaf: any) => new InkwellTasksView(leaf, this))
    this.statusBarEl = this.addStatusBarItem()
    this.statusBarEl.addClass('mod-clickable')
    try {
      this.statusBarEl.setAttribute?.('aria-label', '打开 Inkwell 同步面板')
    } catch {}
    this.registerDomEvent(this.statusBarEl, 'click', () => void this.activateView())
    this.updateStatusBar()

    this.injectSyncStyle()
    this.ribbonEl = this.addRibbonIcon('refresh-cw', 'Inkwell 同步面板', () => void this.activateView())
    this.addRibbonIcon('list-todo', 'Inkwell 任务', () => void this.activateTasksView())

    this.addCommand({ id: 'open-panel', name: '打开 Inkwell 同步面板', callback: () => void this.activateView() })
    this.addCommand({ id: 'open-tasks', name: '打开 Inkwell 任务面板', callback: () => void this.activateTasksView() })
    this.addCommand({ id: 'sync-now', name: '立即同步', callback: () => void this.sync(true, 'manual') })
    this.addCommand({ id: 'upload-local', name: '上传本地未同步笔记到 Inkwell', callback: () => void this.uploadUntrackedNotes() })
    this.addCommand({
      id: 'version-history',
      name: '查看当前笔记的 Inkwell 版本历史',
      checkCallback: (checking: boolean) => {
        if (!this.getActiveNoteId()) return false
        if (!checking) this.openVersionHistory()
        return true
      },
    })
    this.addCommand({
      id: 'save-named-version',
      name: '保存当前笔记为命名版本',
      checkCallback: (checking: boolean) => {
        if (!this.getActiveNoteId()) return false
        if (!checking) this.openNamedVersionDialog()
        return true
      },
    })

    this.registerEvent(
      this.app.vault.on('modify', (file: any) => {
        if (this.suppressEvents > 0 || !file || !file.path || !/\.md$/i.test(file.path)) return
        const id = this.noteIdByPath(file.path)
        if (!id) return
        this.dirtyIds.add(id)
        this.scheduleAutoSync()
      }),
    )
    this.registerEvent(
      this.app.vault.on('create', (file: any) => {
        if (this.suppressEvents > 0 || !file || !file.path || !/\.md$/i.test(file.path)) return
        // Untracked local files are never auto-uploaded (safety); they go through the explicit command.
      }),
    )
    this.registerEvent(
      this.app.vault.on('delete', (file: any) => {
        if (this.suppressEvents > 0 || !file || !file.path || !/\.md$/i.test(file.path)) return
        const id = this.noteIdByPath(file.path)
        if (!id) return
        this.pendingDeletes.add(id)
        this.dirtyIds.delete(id)
        this.syncQueuesToState()
        void this.savePluginData()
        this.scheduleAutoSync()
      }),
    )
    this.registerEvent(
      this.app.vault.on('rename', (file: any, oldPath: string) => {
        if (this.suppressEvents > 0 || !file || !file.path) return
        if (file instanceof TFolder || file.children) {
          this.handleLocalFolderRename(oldPath, file.path)
          return
        }
        if (!/\.md$/i.test(file.path)) return
        const id = this.noteIdByPath(oldPath)
        if (!id) return
        const m = this.data.state.notes[id]
        if (!m) return
        const newBase = stripMd(posixBasename(file.path))
        const oldBase = stripMd(posixBasename(oldPath))
        m.path = file.path
        m.folder = normFolder(posixDirname(file.path))
        if (newBase !== oldBase) m.title = newBase
        this.dirtyIds.add(id)
        this.scheduleAutoSync()
      }),
    )

    this.registerEvent(
      this.app.workspace.on('file-open', (file: any) => {
        if (file && file.extension === 'md') {
          this.lastActiveFile = file
          this.scheduleViewRefresh(true)
        }
      }),
    )

    this.registerEvent(
      this.app.workspace.on('active-leaf-change', () => {
        try {
          const active: any = this.app.workspace.getActiveFile()
          if (active && active.extension === 'md') {
            this.lastActiveFile = active
            this.scheduleViewRefresh(true)
          }
        } catch {}
      }),
    )

    this.registerEvent(
      (this.app.workspace as any).on('file-menu', (menu: any, file: any) => {
        if (!file || !/\.md$/i.test(file.path || '')) return
        const id = this.noteIdByPath(file.path)
        if (!id) return
        const title = stripMd(posixBasename(file.path))
        try {
          menu.addItem((item: any) => {
            item
              .setTitle('查看 Inkwell 版本历史')
              .setIcon('history')
              .onClick(() => this.openVersionHistoryFor(id, title))
            return item
          })
          menu.addItem((item: any) => {
            item
              .setTitle('保存为 Inkwell 命名版本')
              .setIcon('bookmark')
              .onClick(() => new NamedVersionModal(this, id, title).open())
            return item
          })
        } catch {}
      }),
    )

    try {
      this.registerDomEvent(document as any, 'visibilitychange', () => this.onVisibilityChange())
      this.registerDomEvent(window as any, 'online', () => this.onConnectivityChange(true))
      this.registerDomEvent(window as any, 'offline', () => this.onConnectivityChange(false))
    } catch {}

    this.app.workspace.onLayoutReady(() => {
      try {
        const active: any = this.app.workspace.getActiveFile()
        if (active && active.extension === 'md') this.lastActiveFile = active
      } catch {}
      this.restartAutoTimer()
      this.updateStatusBar()
      this.scheduleViewRefresh(true)
      if (this.data.settings.token && this.data.settings.autoSync) {
        window.setTimeout(() => {
          if (!this.disposed) void this.sync(false, 'startup')
        }, 2500)
      }
    })
  }

  onunload() {
    this.disposed = true
    this.clearAutoTimer()
    if (this.debounceTimer !== null) window.clearTimeout(this.debounceTimer)
    if (this.refreshTimer !== null) window.clearTimeout(this.refreshTimer)
    this.settingsStatusEl = null
  }

  async loadPluginData() {
    const raw = (await this.loadData()) as Partial<PluginData> | null
    this.data = {
      settings: { ...DEFAULT_SETTINGS, ...((raw && raw.settings) || {}) },
      state: { ...defaultState(), ...((raw && raw.state) || {}) },
    }
    this.data.state.notes = this.data.state.notes || {}
    this.data.state.media = this.data.state.media || {}
    if (!Array.isArray(this.data.state.syncLog)) this.data.state.syncLog = []
    this.dirtyIds = new Set(Array.isArray(this.data.state.pendingPush) ? this.data.state.pendingPush : [])
    this.pendingDeletes = new Set(Array.isArray(this.data.state.pendingDeletes) ? this.data.state.pendingDeletes : [])
    this.data.state.pendingPush = [...this.dirtyIds]
    this.data.state.pendingDeletes = [...this.pendingDeletes]
    this.mediaPathsCache = this.data.state.media
  }

  private syncQueuesToState() {
    this.data.state.pendingPush = [...this.dirtyIds]
    this.data.state.pendingDeletes = [...this.pendingDeletes]
  }

  private queueSignature(): string {
    return [...this.dirtyIds].sort().join(',') + '|' + [...this.pendingDeletes].sort().join(',')
  }

  async savePluginData() {
    this.syncQueuesToState()
    await this.saveData(this.data)
  }

  async saveSettings() {
    await this.savePluginData()
    this.restartAutoTimer()
    this.updateStatusBar()
    this.scheduleViewRefresh(true)
  }

  /* ---------------- adaptive sync scheduling ---------------- */

  private clearAutoTimer() {
    if (this.autoTimerId !== null) window.clearTimeout(this.autoTimerId)
    this.autoTimerId = null
  }

  private isHidden(): boolean {
    try {
      return typeof document !== 'undefined' && (document as any).visibilityState === 'hidden'
    } catch {
      return false
    }
  }

  private isOffline(): boolean {
    try {
      return typeof navigator !== 'undefined' && (navigator as any).onLine === false
    } catch {
      return false
    }
  }

  private autoPollAllowed(): boolean {
    return !this.disposed && !!this.data.settings.token && !!this.data.settings.serverUrl && !!this.data.settings.autoSync
  }

  /** Exposed for tests/diagnostics: delay policy for the next automatic poll (null = paused). */
  nextAutoPollDelayMs(): number | null {
    return adaptivePollDelayMs({
      baseIntervalSec: Number(this.data.settings.intervalSec) || 60,
      idleStreak: this.consecutiveIdlePolls,
      failures: this.consecutiveSyncFailures,
      adaptive: this.data.settings.adaptiveSync !== false,
      hidden: this.isHidden(),
      offline: this.isOffline(),
      hasPendingWork: this.dirtyIds.size > 0 || this.pendingDeletes.size > 0,
    })
  }

  scheduleNextAutoPoll(explicitDelayMs?: number) {
    this.clearAutoTimer()
    if (!this.autoPollAllowed()) return
    const delay = explicitDelayMs !== undefined ? explicitDelayMs : this.nextAutoPollDelayMs()
    if (delay === null) return
    this.autoTimerId = window.setTimeout(() => {
      this.autoTimerId = null
      void this.autoPollTick()
    }, Math.max(250, delay))
  }

  private async autoPollTick() {
    if (!this.autoPollAllowed() || this.isHidden() || this.isOffline()) return
    await this.sync(false, 'auto')
    // sync() normally reschedules in finally; keep polling if it bailed early (e.g. upload in progress).
    if (this.autoPollAllowed() && this.autoTimerId === null && !this.syncingPromise) this.scheduleNextAutoPoll()
  }

  restartAutoTimer() {
    this.clearAutoTimer()
    this.consecutiveIdlePolls = 0
    this.consecutiveSyncFailures = 0
    if (!this.autoPollAllowed()) return
    if (this.isHidden() || this.isOffline()) return
    this.scheduleNextAutoPoll()
  }

  private onVisibilityChange() {
    const hidden = this.isHidden()
    if (hidden) {
      this.wasHidden = true
      this.clearAutoTimer()
      return
    }
    if (!this.wasHidden) return
    this.wasHidden = false
    if (!this.autoPollAllowed() || this.syncingPromise) return
    // Return to the app: catch up promptly instead of waiting for the idle backoff.
    this.scheduleNextAutoPoll(1200)
  }

  private onConnectivityChange(online: boolean) {
    if (!online) {
      this.clearAutoTimer()
      return
    }
    if (!this.autoPollAllowed() || this.isHidden() || this.syncingPromise) return
    this.consecutiveSyncFailures = 0
    this.scheduleNextAutoPoll(1200)
  }

  private noteSyncOutcome(stats: SyncStats, trigger: string) {
    if ((stats.deferred || 0) > 0) {
      this.consecutiveSyncFailures++
      this.consecutiveIdlePolls = 0
      return
    }
    this.consecutiveSyncFailures = 0
    const activity =
      stats.pulled + stats.pushed + (stats.adopted || 0) + (stats.stamped || 0) + stats.conflicts + stats.deleted + (stats.uploaded || 0)
    if (activity > 0 || trigger === 'manual' || trigger === 'save') this.consecutiveIdlePolls = 0
    else this.consecutiveIdlePolls = Math.min(1000, this.consecutiveIdlePolls + 1)
  }

  /** Drop server-scoped caches when the server URL changes in settings. */
  onServerChanged() {
    const st = this.data.state
    st.serverCaps = undefined
    st.serverCapsAt = 0
    st.serverCapsFor = ''
    this.timelineCache.clear()
    this.consecutiveIdlePolls = 0
    this.consecutiveSyncFailures = 0
  }

  /* ---------------- capability negotiation ---------------- */

  compatibilityInfo(): PluginCompatibilityView {
    const st = this.data.state
    const serverUrl = String(this.data.settings.serverUrl || '').trim().replace(/\/+$/, '')
    const known = !!(st.serverCapsAt && st.serverCapsFor === serverUrl)
    const caps = known ? st.serverCaps || null : null
    const base = evaluateSyncCompatibility(PLUGIN_VERSION, SYNC_PROTOCOL_VERSION, caps)
    if (!known) {
      return { ...base, state: 'ok', updateNeeded: false, caps: null, message: `插件 v${PLUGIN_VERSION} · 尚未检查服务端兼容性` }
    }
    if (!st.serverCaps) {
      return {
        ...base,
        caps: null,
        legacy: true,
        checkedAt: st.serverCapsAt,
        message: `插件 v${PLUGIN_VERSION} · 服务端未提供能力描述，按兼容模式同步`,
      }
    }
    return { ...base, caps, checkedAt: st.serverCapsAt }
  }

  /** Fetch (and cache for 12h) the server capability document; failures never block syncing. */
  async ensureCapabilities(client: InkwellClient, force = false): Promise<SyncCompatibility> {
    const st = this.data.state
    const serverUrl = String(this.data.settings.serverUrl || '').trim().replace(/\/+$/, '')
    const known = !!(st.serverCapsAt && st.serverCapsFor === serverUrl)
    const freshMs = 12 * 60 * 60 * 1000
    if (!force && known && Date.now() - (st.serverCapsAt || 0) < freshMs) return this.compatibilityInfo()
    if (this.capsLoading) return this.capsLoading
    this.capsLoading = (async () => {
      try {
        const caps = await this.withRetry(() => client.getSyncCapabilities(PLUGIN_VERSION, SYNC_PROTOCOL_VERSION), 2)
        if (!caps || typeof caps.protocol !== 'number') throw new Error('服务端能力描述格式无效')
        st.serverCaps = caps
        st.serverCapsAt = Date.now()
        st.serverCapsFor = serverUrl
      } catch (e) {
        const status = e instanceof ApiError ? e.status : 0
        // Old server without the endpoint (or rejecting the params): remember and use legacy-compatible mode.
        if (status === 404 || status === 400) {
          st.serverCaps = null
          st.serverCapsAt = Date.now()
          st.serverCapsFor = serverUrl
        }
        console.warn('[inkwell-sync] capabilities unavailable', e)
      } finally {
        this.capsLoading = null
      }
      return this.compatibilityInfo()
    })()
    return this.capsLoading
  }

  async checkCompatibility(force = true): Promise<PluginCompatibilityView> {
    await this.ensureCapabilities(this.getClient(), force)
    await this.savePluginData()
    this.updateStatusBar()
    this.scheduleViewRefresh(true)
    return this.compatibilityInfo()
  }

  private supportsFeature(name: keyof SyncCapabilities['features']): boolean {
    const caps = this.data.state.serverCaps
    return !!(caps && caps.features && caps.features[name])
  }

  /* ---------------- version timeline cache ---------------- */

  async getVersionTimelineCached(noteId: string, limit = 12, force = false): Promise<VersionTimeline> {
    const key = `${noteId}:${limit}`
    const mappingVersion = this.data.state.notes[noteId]?.version
    const hit = this.timelineCache.get(key)
    if (!force && hit && hit.version === mappingVersion && Date.now() - hit.at < 10 * 60_000) return hit.data
    const data = await this.getClient().getVersionTimeline(noteId, limit)
    const version = typeof data.currentVersion === 'number' ? data.currentVersion : mappingVersion || 0
    this.timelineCache.set(key, { at: Date.now(), version, data })
    return data
  }

  invalidateTimeline(noteId?: string) {
    if (!noteId) {
      this.timelineCache.clear()
      return
    }
    for (const key of [...this.timelineCache.keys()]) {
      if (key.startsWith(noteId + ':')) this.timelineCache.delete(key)
    }
  }

  getClient(): InkwellClient {
    const requester = async (opts: { url: string; method: string; headers?: Record<string, string>; body?: string | ArrayBuffer }) => {
      // requestUrl has no timeout: a dead proxy / half-open connection can hang a sync for
      // hours (until the OS or the peer finally closes it). Bound every request instead.
      const timeoutMs = /^(GET|HEAD)$/i.test(opts.method || 'GET') ? REQUEST_TIMEOUT_MS_GET : REQUEST_TIMEOUT_MS_WRITE
      let timer: number | undefined
      try {
        const res = await Promise.race([
          requestUrl({
            url: opts.url,
            method: opts.method,
            headers: opts.headers,
            body: opts.body as any,
            throw: false,
          }),
          new Promise<never>((_, reject) => {
            timer = window.setTimeout(
              () => reject(new Error(`请求超时（${Math.round(timeoutMs / 1000)} 秒无响应）`)),
              timeoutMs,
            )
          }),
        ])
        return { status: res.status, text: res.text || '', arrayBuffer: res.arrayBuffer }
      } finally {
        if (timer !== undefined) window.clearTimeout(timer)
      }
    }
    return new InkwellClient(this.data.settings.serverUrl, this.data.settings.token, requester)
  }

  setSettingsStatusEl(el: HTMLElement | null) {
    this.settingsStatusEl = el
  }

  settingsStatusText(): string {
    const st = this.data.state
    const p = this.progress
    if (p && p.active) {
      return `同步中：${p.phase}${p.detail ? '（' + p.detail + '）' : ''}`
    }
    if (st.lastError) return `上次同步失败：${st.lastError}`
    if (st.lastSyncAt) return `上次同步：${new Date(st.lastSyncAt).toLocaleString()} · 已跟踪 ${Object.keys(st.notes || {}).length} 篇笔记`
    return '尚未同步'
  }

  updateStatusBar(text?: string) {
    if (!this.statusBarEl) return
    try {
      if (this.progress.active) this.ribbonEl?.classList?.add('inkwell-sync-spinning')
      else this.ribbonEl?.classList?.remove('inkwell-sync-spinning')
    } catch {}
    // Keep the settings-tab status line live while it is open.
    try {
      const el = this.settingsStatusEl
      if (el && el.isConnected) el.setText(this.settingsStatusText())
      else if (el) this.settingsStatusEl = null
    } catch {}
    if (text) {
      this.statusBarEl.setText(text)
      return
    }
    if (!this.data.settings.token || !this.data.settings.serverUrl) {
      this.statusBarEl.setText('Inkwell 未配置')
    } else if (this.progress.active) {
      const p = this.progress
      const cnt = p.total > 0 ? ` ${Math.min(p.done + 1, p.total)}/${p.total}` : p.done ? ` ${p.done}` : ''
      this.statusBarEl.setText(`Inkwell ${p.phase || '同步中'}…${cnt}`)
    } else if (this.syncingPromise) {
      this.statusBarEl.setText('Inkwell 同步中…')
    } else if (this.data.state.lastError) {
      this.statusBarEl.setText('Inkwell 同步失败')
    } else if (this.data.state.lastSyncAt) {
      this.statusBarEl.setText(`Inkwell 已同步 ${fmtTime(this.data.state.lastSyncAt).slice(11)}`)
    } else {
      this.statusBarEl.setText('Inkwell 待同步')
    }
  }

  setProgress(patch: Partial<SyncProgress>) {
    this.progress = { ...this.progress, ...patch }
    this.updateStatusBar()
    this.scheduleViewRefresh(!this.progress.active && this.progress.phase === '完成')
  }

  scheduleViewRefresh(full = false) {
    if (full) this.refreshFullPending = true
    if (this.refreshTimer !== null) return
    this.refreshTimer = window.setTimeout(() => {
      this.refreshTimer = null
      const f = this.refreshFullPending
      this.refreshFullPending = false
      this.refreshViews(f)
    }, 80)
  }

  refreshViews(full = false) {
    try {
      const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_INKWELL_SYNC) || []
      for (const leaf of leaves) {
        const v: any = (leaf as any).view
        if (v && typeof v.refresh === 'function') v.refresh(full)
      }
    } catch {}
  }

  async activateView() {
    const { workspace } = this.app as any
    let leaf = (workspace.getLeavesOfType(VIEW_TYPE_INKWELL_SYNC) || [])[0]
    if (!leaf) {
      leaf = workspace.getRightLeaf(false) || workspace.getLeaf(false)
      if (!leaf) return
      await leaf.setViewState({ type: VIEW_TYPE_INKWELL_SYNC, active: true })
    }
    await workspace.revealLeaf(leaf)
    this.refreshViews(true)
  }

  async activateTasksView() {
    const { workspace } = this.app as any
    let leaf = (workspace.getLeavesOfType(VIEW_TYPE_INKWELL_TASKS) || [])[0]
    if (!leaf) {
      leaf = workspace.getRightLeaf(false) || workspace.getLeaf(false)
      if (!leaf) return
      await leaf.setViewState({ type: VIEW_TYPE_INKWELL_TASKS, active: true })
    }
    await workspace.revealLeaf(leaf)
  }

  injectSyncStyle() {
    try {
      if (!document.head) return
      const existing = document.getElementById('inkwell-sync-style')
      if (existing) {
        existing.textContent = PLUGIN_CSS
        return
      }
      const style = document.createElement('style')
      style.id = 'inkwell-sync-style'
      style.textContent = PLUGIN_CSS
      document.head.appendChild(style)
    } catch {}
  }

  async openVaultPath(path: string): Promise<boolean> {
    try {
      const af: any = this.app.vault.getAbstractFileByPath(path)
      if (af && af instanceof TFile) {
        const leaf: any = this.app.workspace.getLeaf(false)
        await leaf.openFile(af, { active: true })
        return true
      }
    } catch {}
    new Notice(`文件不存在（可能已删除或尚未同步）：${path}`)
    return false
  }

  countUntrackedLocal(): number {
    if (Date.now() - this.untrackedCache.at < 2000) return this.untrackedCache.count
    try {
      const tracked = new Set(Object.values(this.data.state.notes || {}).map((m) => m.path))
      let n = 0
      for (const f of this.app.vault.getMarkdownFiles()) {
        const p = f.path
        if (p.split('/').some((seg) => seg.startsWith('.'))) continue
        if (!tracked.has(p)) n++
      }
      this.untrackedCache = { at: Date.now(), count: n }
      return n
    } catch {
      return 0
    }
  }

  getCurrentNoteFile(): TFile | null {
    const ws: any = this.app.workspace
    const isMd = (f: any) => !!(f && f.extension === 'md')
    const active: any = ws.getActiveFile?.()
    if (isMd(active)) {
      this.lastActiveFile = active
      return active as TFile
    }
    const editorFile: any = ws.activeEditor?.file
    if (isMd(editorFile)) {
      this.lastActiveFile = editorFile
      return editorFile as TFile
    }
    const last: any = this.lastActiveFile
    if (isMd(last)) {
      try {
        const cur = this.app.vault.getAbstractFileByPath(last.path)
        if (cur instanceof TFile) return cur
        if (cur === undefined) return last as TFile
      } catch {
        return last as TFile
      }
    }
    try {
      const leaves: any[] = ws.getLeavesOfType?.('markdown') || []
      for (let i = leaves.length - 1; i >= 0; i--) {
        const f = leaves[i]?.view?.file
        if (isMd(f)) {
          this.lastActiveFile = f
          return f as TFile
        }
      }
    } catch {}
    try {
      const recent: any = ws.getMostRecentLeaf?.()
      const f = recent?.view?.file
      if (isMd(f)) {
        this.lastActiveFile = f
        return f as TFile
      }
    } catch {}
    return null
  }

  pushSyncLog(entry: SyncLogEntry) {
    if (!Array.isArray(this.data.state.syncLog)) this.data.state.syncLog = []
    this.data.state.syncLog.push(entry)
    if (this.data.state.syncLog.length > 80) this.data.state.syncLog = this.data.state.syncLog.slice(-80)
  }

  notify(msg: string) {
    new Notice(msg)
  }

  scheduleAutoSync() {
    if (!this.data.settings.autoSync || !this.data.settings.token) return
    if (this.debounceTimer !== null) window.clearTimeout(this.debounceTimer)
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null
      void this.sync(false, 'save')
    }, 1500)
  }

  /* ---------------- path helpers ---------------- */

  noteIdByPath(path: string): string | null {
    const notes = this.data.state.notes
    if (notes) {
      for (const [id, m] of Object.entries(notes)) {
        if (m.path === path) return id
      }
    }
    const key = pathKey(path)
    for (const [id, m] of Object.entries(notes || {})) {
      if (pathKey(m.path) === key) return id
    }
    return null
  }

  isPathTaken(path: string): boolean {
    const key = pathKey(path)
    for (const m of Object.values(this.data.state.notes)) if (m.path === path || pathKey(m.path) === key) return true
    for (const m of Object.values(this.data.state.media)) if (m.path === path || pathKey(m.path) === key) return true
    return this.app.vault.adapter.existsSync ? this.app.vault.adapter.existsSync(path) : false
  }

  async pathExists(path: string): Promise<boolean> {
    try {
      return await this.app.vault.adapter.exists(path)
    } catch {
      return false
    }
  }

  async isPathTakenAsync(path: string, selfId?: string): Promise<boolean> {
    const key = pathKey(path)
    for (const [id, m] of Object.entries(this.data.state.notes)) {
      if (id !== selfId && (m.path === path || pathKey(m.path) === key)) return true
    }
    return this.pathExists(path)
  }

  async planPathFor(note: { id: string; title: string; folder: string }, selfId?: string, allowPath?: string): Promise<string> {
    const folder = normFolder(note.folder || '')
    const prefix = folder ? `${folder}/` : ''
    const safeTitle = note.title || '未命名笔记'
    const candidates: string[] = [`${prefix}${safeTitle.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 80) || '未命名笔记'}.md`]
    if (candidates[0] === allowPath) return candidates[0]
    // Case-only rename on case-insensitive filesystems (Windows/macOS): same file, just new casing.
    if (allowPath && pathKey(candidates[0]) === pathKey(allowPath)) return candidates[0]
    if (!(await this.isPathTakenAsync(candidates[0], selfId))) return candidates[0]
    const idSuffix = note.id.slice(-4)
    for (let k = 0; k < 200; k++) {
      const suffix = k === 0 ? `-${idSuffix}` : `-${idSuffix}-${k + 1}`
      const cand = `${prefix}${candidates[0].slice(prefix.length, -3)}${suffix}.md`
      if (cand === allowPath) return cand
      if (!(await this.isPathTakenAsync(cand, selfId))) return cand
    }
    return `${prefix}${note.id}.md`
  }

  async ensureFolder(filePath: string) {
    const dir = posixDirname(filePath)
    if (!dir) return
    const parts = dir.split('/')
    let cur = ''
    for (const part of parts) {
      cur = cur ? `${cur}/${part}` : part
      if (!(await this.pathExists(cur))) {
        try {
          await this.app.vault.adapter.mkdir(cur)
        } catch {}
      }
    }
  }

  async writeLocal(path: string, content: string) {
    await this.ensureFolder(path)
    await this.app.vault.adapter.write(path, content)
  }

  async moveLocal(oldPath: string, newPath: string) {
    if (oldPath === newPath) return
    await this.ensureFolder(newPath)
    if (await this.pathExists(newPath)) {
      // should not happen after planning; keep safe by overwriting via write
      await this.app.vault.adapter.remove(newPath).catch(() => {})
    }
    await this.app.vault.adapter.rename(oldPath, newPath)
  }

  async trashLocal(path: string) {
    this.suppressEvents++
    try {
      const af = this.app.vault.getAbstractFileByPath(path)
      if (af && af instanceof TFile) {
        await this.app.fileManager.trashFile(af)
      } else if (await this.pathExists(path)) {
        await this.app.vault.adapter.remove(path)
      }
    } catch {
      try {
        await this.app.vault.adapter.remove(path)
      } catch {}
    } finally {
      this.suppressEvents--
    }
  }

  mediaPathMap(): Map<string, { path: string; url?: string; provider?: string }> {
    const m = new Map<string, { path: string; url?: string; provider?: string }>()
    for (const [k, v] of Object.entries(this.data.state.media)) {
      if (v && v.path) m.set(k, { path: v.path, url: v.url, provider: v.provider })
    }
    return m
  }

  private githubMediaKeySet(): Set<string> {
    const keys = new Set<string>()
    for (const [k, v] of Object.entries(this.data.state.media)) {
      if (v && (v.provider === 'github' || (v.url || '').startsWith('/gh/'))) keys.add(k)
    }
    for (const [k, m] of this.mediaMeta) {
      if (m && m.provider === 'github') keys.add(k)
    }
    return keys
  }

  private mediaLocalizeOpts() {
    return {
      serverOrigin: String(this.data.settings.serverUrl || '').replace(/\/+$/, ''),
      keepRemoteMedia: this.data.settings.keepRemoteMedia !== false,
      keepGithubRemote: false,
      githubKeys: this.githubMediaKeySet(),
    }
  }

  private mediaRewriteLocal(body: string, notePath: string): string {
    return rewriteMediaToLocal(body, this.mediaPathMap(), notePath, this.mediaLocalizeOpts())
  }

  private handleLocalFolderRename(oldPrefix: string, newPrefix: string) {
    let changed = false
    for (const [id, m] of Object.entries(this.data.state.notes)) {
      if (m.path === oldPrefix || m.path.startsWith(`${oldPrefix}/`)) {
        m.path = newPrefix + m.path.slice(oldPrefix.length)
        m.folder = normFolder(posixDirname(m.path))
        this.dirtyIds.add(id)
        changed = true
      }
    }
    if (changed) this.scheduleAutoSync()
  }

  /* ---------------- media metadata & download ---------------- */

  async loadMediaMeta(client: InkwellClient, force = false) {
    if (!force && this.mediaMetaLoadedAt && Date.now() - this.mediaMetaLoadedAt < 60_000) return
    if (this.mediaMetaLoading) return this.mediaMetaLoading
    this.mediaMetaLoading = (async () => {
      try {
        const all = new Map<string, { key: string; url: string; filename: string; mime: string; size: number; provider: string }>()
        const limit = Math.min(200, Math.max(1, Number(this.data.state.serverCaps?.limits?.mediaPage) || 200))
        const keyset = this.supportsFeature('mediaKeyset')
        let offset = 0
        let cursor: string | undefined
        for (let i = 0; i < 100; i++) {
          if (this.disposed) break
          const res = keyset ? await client.listMedia(limit, { cursor }) : await client.listMedia(limit, offset)
          const items = res.items || []
          for (const it of items) all.set(it.key, it)
          // No total count from the server (COUNT(*) was a D1 scan). Prefer keyset pagination when
          // the server advertises it; fall back to short-page offset pagination for old servers.
          if (keyset) {
            cursor = res.nextCursor || undefined
            if (!res.hasMore || !cursor) break
          } else {
            offset += items.length
            if (items.length < limit) break
          }
        }
        this.mediaMeta = all
        this.mediaMetaLoadedAt = Date.now()
      } catch {
        // keep previous cache
      } finally {
        this.mediaMetaLoading = null
      }
    })()
    return this.mediaMetaLoading
  }

  async ensureMediaForBody(client: InkwellClient, body: string) {
    // Default: keep every uploaded image/attachment as its full https://… Markdown URL so Obsidian
    // (and Inkwell Web) both load it directly; no download into assets/ and no link rewriting.
    if (this.data.settings.keepRemoteMedia !== false) return
    const keySet = new Set(listMediaKeys(body))
    // External image-host URLs may appear directly in note bodies; map them back to media keys.
    if (/https?:\/\//i.test(body)) await this.loadMediaMeta(client)
    if (this.mediaMeta.size) {
      for (const [k, m] of this.mediaMeta) {
        if (m && m.url && /^https?:\/\//i.test(m.url) && !keySet.has(k) && body.includes(m.url)) keySet.add(k)
      }
    }
    if (!keySet.size) return
    await this.loadMediaMeta(client)
    const keepGhRemote = false
    const toDownload: string[] = []
    for (const key of keySet) {
      const meta = this.mediaMeta.get(key)
      const existing = this.data.state.media[key]
      const isGh = meta?.provider === 'github' || existing?.provider === 'github' || (existing?.url || '').startsWith('/gh/')
      if (existing && isGh) {
        // Refresh provider-aware remote URL so note bodies keep /gh/{key} after edits.
        existing.provider = 'github'
        existing.url = meta?.url || `/gh/${key}`
      }
      if (isGh && keepGhRemote) continue // stay remote as Markdown URL, no local download
      if (!existing) toDownload.push(key)
    }
    if (!toDownload.length) return
    for (const key of toDownload) {
      const meta = this.mediaMeta.get(key)
      const ext = extFromName(meta?.filename || '') || extFromMime(meta?.mime || '') || 'bin'
      const path = `assets/${key}.${ext}`
      try {
        await this.ensureFolder(path)
        const buf = await client.download(`/m/${key}`)
        await this.app.vault.adapter.writeBinary(path, buf)
        // Body URLs: images use the provider-aware URL (/gh/{key} or /m/{key}); non-image
        // attachments always use the short link so Web keeps its file card + preview.
        const mimeNow = meta?.mime || 'application/octet-stream'
        const imageLike = /^image\//i.test(mimeNow) || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif'].includes(ext)
        const provider = meta?.provider || 'local'
        const shortUrl = provider === 'github' ? `/gh/${key}` : `/m/${key}`
        const bodyUrl = imageLike ? meta?.url || shortUrl : shortUrl
        this.data.state.media[key] = {
          path,
          filename: meta?.filename || `${key}.${ext}`,
          mime: mimeNow,
          size: buf.byteLength,
          url: bodyUrl,
          provider,
        }
        this.mediaPathsCache = this.data.state.media
      } catch (e) {
        console.warn('[inkwell-sync] 下载附件失败', key, e)
      }
    }
  }

  /* ---------------- local attachment upload (Obsidian → Inkwell) ---------------- */

  private async readVaultBinary(path: string): Promise<ArrayBuffer> {
    const adapter: any = this.app.vault.adapter
    if (typeof adapter?.readBinary === 'function') {
      const ab = await adapter.readBinary(path)
      if (ab instanceof ArrayBuffer) return ab
      if (ab && ArrayBuffer.isView(ab)) return ab.buffer.slice(ab.byteOffset, ab.byteOffset + ab.byteLength) as ArrayBuffer
      return ab as ArrayBuffer
    }
    const text = await adapter.read(path)
    return new TextEncoder().encode(String(text)).buffer as ArrayBuffer
  }

  private async statVaultFile(path: string): Promise<{ size?: number; mtime?: number } | null> {
    try {
      const adapter: any = this.app.vault?.adapter
      if (typeof adapter?.stat === 'function') {
        const st = await adapter.stat(path)
        if (st) {
          return {
            size: typeof st.size === 'number' ? st.size : undefined,
            mtime: typeof st.mtime === 'number' ? st.mtime : undefined,
          }
        }
      }
    } catch {}
    try {
      const af: any = this.app.vault?.getAbstractFileByPath?.(path)
      if (af?.stat) {
        return {
          size: typeof af.stat.size === 'number' ? af.stat.size : undefined,
          mtime: typeof af.stat.mtime === 'number' ? af.stat.mtime : undefined,
        }
      }
    } catch {}
    return null
  }

  /** Resolve a link target from a note to an existing non-markdown file inside the vault. */
  private resolveLocalAttachmentPath(target: string, notePath: string): string | null {
    const clean = cleanAttachmentTarget(target)
    if (!clean) return null
    if (/^(https?:|data:|mailto:|file:|obsidian:|\/\/)/i.test(clean) || clean.startsWith('/m/') || clean.startsWith('/gh/')) return null
    try {
      const dest = (this.app as any).metadataCache?.getFirstLinkpathDest?.(clean, notePath)
      if (dest?.path && !/\.md$/i.test(dest.path)) return dest.path
    } catch {}
    const noteDir = posixDirname(notePath)
    const candidates: string[] = []
    if (clean.startsWith('./') || clean.startsWith('../')) {
      candidates.push(normPosixPath(noteDir ? `${noteDir}/${clean}` : clean))
    } else {
      candidates.push(normPosixPath(clean))
      if (noteDir) candidates.push(normPosixPath(`${noteDir}/${clean}`))
    }
    for (const c of candidates) {
      if (!c || /\.md$/i.test(c)) continue
      try {
        const af = (this.app as any).vault?.getAbstractFileByPath?.(c)
        if (af && !af.children) return af.path || c
      } catch {}
    }
    let all: any[] = []
    try {
      const files = (this.app as any).vault?.getFiles?.()
      if (Array.isArray(files)) all = files
    } catch {}
    if (!all.length) return null
    const tk = pathKey(clean)
    const suffix = '/' + tk
    const matches: string[] = []
    const byName: string[] = []
    const base = pathKey(posixBasename(clean))
    for (const f of all) {
      const p = f && f.path
      if (!p || /\.md$/i.test(p)) continue
      const pk = pathKey(p)
      if (pk === tk || pk.endsWith(suffix)) matches.push(p)
      if (clean.includes('/') === false && pathKey(f.name || posixBasename(p)) === base) byName.push(p)
    }
    if (matches.length) return matches[0]
    if (byName.length === 1) return byName[0]
    if (byName.length > 1) {
      const sibling = byName.find((p) => pathKey(posixDirname(p)) === pathKey(noteDir))
      if (sibling) return sibling
    }
    return null
  }

  /** Find an existing key→path mapping whose local file content is unchanged. */
  private async findUploadedMappingByPath(vaultPath: string): Promise<{ key: string; entry: MediaMapping } | null> {
    const pk = pathKey(vaultPath)
    const matches: { key: string; entry: MediaMapping }[] = []
    for (const [key, m] of Object.entries(this.data.state.media)) {
      if (!m || !m.path || pathKey(m.path) !== pk) continue
      matches.push({ key, entry: m })
    }
    if (!matches.length) return null
    const st = await this.statVaultFile(vaultPath)
    for (const hit of matches) {
      const e = hit.entry
      if (st && typeof e.mtime === 'number' && typeof st.mtime === 'number' && e.mtime !== st.mtime) continue
      if (st && typeof st.size === 'number' && typeof e.size === 'number' && st.size !== e.size) continue
      return hit
    }
    return null
  }

  /** True when the body references an uploadable local attachment that has no remote mapping yet. */
  private async hasUploadableUnmappedAttachment(body: string, notePath: string): Promise<boolean> {
    if (!this.data.settings.syncAttachments) return false
    const refs = findAttachmentRefs(body)
    if (!refs.length) return false
    const scope = this.data.settings.attachmentScope === 'images' ? 'images' : 'all'
    const maxMb = Math.max(1, Math.min(50, Number(this.data.settings.attachmentMaxMb) || 20))
    const capBytes = Math.min(maxMb * 1024 * 1024, Math.max(MAX_ATTACHMENT_BYTES, MAX_TELEGRAM_ATTACHMENT_BYTES))
    for (const ref of refs) {
      const vaultPath = this.resolveLocalAttachmentPath(ref.target, notePath)
      if (!vaultPath || /\.md$/i.test(vaultPath)) continue
      if (vaultPath.split('/').some((s) => s.startsWith('.') || s === 'node_modules')) continue
      const ext = extFromName(posixBasename(vaultPath))
      const isImage = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif'].includes(ext)
      if (scope === 'images' && !isImage) continue
      if (BLOCKED_EXTS.has(ext)) continue
      const pk = pathKey(vaultPath)
      let mapped = false
      for (const m of Object.values(this.data.state.media)) {
        if (m && m.path && pathKey(m.path) === pk) {
          mapped = true
          break
        }
      }
      if (mapped) continue
      const st = await this.statVaultFile(vaultPath)
      if (st && typeof st.size === 'number' && st.size > capBytes) continue
      return true
    }
    return false
  }

  /**
   * Upload local attachments referenced by a note body, recording key→path mappings in state.media.
   * Never throws for individual files: failures/skips become warnings and the note still syncs.
   */
  async uploadLocalAttachments(
    client: InkwellClient,
    body: string,
    notePath: string,
    stats?: SyncStats,
  ): Promise<string[]> {
    const warnings: string[] = []
    if (!this.data.settings.syncAttachments) return warnings
    const refs = findAttachmentRefs(body)
    if (!refs.length) return warnings
    const scope = this.data.settings.attachmentScope === 'images' ? 'images' : 'all'
    const configuredMb = Number(this.data.settings.attachmentMaxMb) || 20
    const maxMb = Math.max(1, Math.min(50, configuredMb))
    const maxBytes = maxMb * 1024 * 1024
    const seen = new Set<string>()
    let changed = false
    // Respect the strictest server-side byte ceiling for non-Telegram providers.
    const hardMax = Math.max(MAX_ATTACHMENT_BYTES, MAX_TELEGRAM_ATTACHMENT_BYTES)
    const warn = (vaultPath: string, msg: string) => {
      warnings.push(msg)
      console.warn('[inkwell-sync]', msg)
      if (stats) {
        stats.uploadedWarnings = stats.uploadedWarnings || []
        stats.uploadedWarnings.push(msg)
        recordChange(stats, vaultPath || notePath, msg)
      }
    }
    for (const ref of refs) {
      const vaultPath = this.resolveLocalAttachmentPath(ref.target, notePath)
      if (!vaultPath) continue
      if (/\.md$/i.test(vaultPath)) continue
      if (vaultPath.split('/').some((s) => s.startsWith('.') || s === 'node_modules')) continue
      const pk = pathKey(vaultPath)
      if (seen.has(pk)) continue
      const filename = posixBasename(vaultPath)
      const ext = extFromName(filename)
      const isImage = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif'].includes(ext)
      if (scope === 'images' && !isImage) continue
      if (BLOCKED_EXTS.has(ext)) {
        seen.add(pk)
        warn(vaultPath, `附件未上传（不支持的类型）：${filename}`)
        continue
      }
      seen.add(pk)
      const cached = await this.findUploadedMappingByPath(vaultPath)
      if (cached) {
        if (!cached.entry.url || !/^https?:\/\//i.test(cached.entry.url)) {
          const origin = String(this.data.settings.serverUrl || '').replace(/\/+$/, '')
          const route = cached.entry.provider === 'github' || (cached.entry.url || '').startsWith('/gh/') ? 'gh' : 'm'
          cached.entry.url = origin ? `${origin}/${route}/${cached.key}` : `/${route}/${cached.key}`
          changed = true
        }
        continue
      }
      let bytes: ArrayBuffer
      try {
        bytes = await this.readVaultBinary(vaultPath)
      } catch (e) {
        warn(vaultPath, `附件读取失败：${filename}（${e instanceof Error ? e.message : String(e)}）`)
        continue
      }
      if (bytes.byteLength > maxBytes) {
        const mb = (bytes.byteLength / 1024 / 1024).toFixed(1)
        warn(vaultPath, `附件过大未上传（${mb}MB > ${maxMb}MB）：${filename}`)
        continue
      }
      if (bytes.byteLength > hardMax) {
        warn(vaultPath, `附件过大未上传（超过服务端上限）：${filename}`)
        continue
      }
      const mime = ext ? mimeFromExt(ext).split(';')[0].trim() : 'application/octet-stream'
      try {
        const res = await client.uploadMedia(bytes, filename || 'file', mime)
        const media = res && res.media
        if (!media || !media.key || !media.url) throw new Error('服务端未返回附件链接')
        for (const [k, m] of Object.entries(this.data.state.media)) {
          if (k !== media.key && m && m.path && pathKey(m.path) === pk) delete this.data.state.media[k]
        }
        const st = await this.statVaultFile(vaultPath)
        const mapping: MediaMapping = {
          path: vaultPath,
          filename: media.filename || filename,
          mime: media.mime || mime,
          size: typeof media.size === 'number' ? media.size : bytes.byteLength,
          url: media.url,
          provider: media.provider || 'local',
        }
        if (st && typeof st.mtime === 'number') mapping.mtime = st.mtime
        this.data.state.media[media.key] = mapping
        changed = true
        if (stats) {
          stats.uploaded = (stats.uploaded || 0) + 1
          recordChange(stats, vaultPath, res.deduped ? '附件已存在，复用链接' : `上传附件（${media.provider || 'local'}）`)
        }
        if (res.warning) warn(vaultPath, `附件 ${filename}：${res.warning}`)
      } catch (e) {
        warn(vaultPath, `附件上传失败：${filename}（${e instanceof Error ? e.message : String(e)}）`)
      }
    }
    if (changed) this.mediaPathsCache = this.data.state.media
    return warnings
  }

  /* ---------------- reconcile local mappings (ID / offline moves / hash migration) ---------------- */

  async reconcileMappings(opts: { deep?: boolean } = {}): Promise<ReconcileResult> {
    const res: ReconcileResult = { moved: [], stamped: 0, migratedHashes: 0, missing: [], ambiguous: [], stampFailed: 0 }
    const notes = this.data.state.notes || {}
    const ids = Object.keys(notes)
    if (!ids.length) {
      if (this.data.state.schemaVersion !== 2) this.data.state.schemaVersion = 2
      return res
    }
    let files: any[] = []
    try {
      files = this.app.vault.getMarkdownFiles() || []
    } catch {
      files = []
    }
    const vaultPaths = new Set<string>()
    for (const f of files) {
      const p = f && f.path
      if (p && !isHiddenPath(p)) vaultPaths.add(p)
    }
    const byKey = new Map<string, string>()
    for (const p of vaultPaths) byKey.set(pathKey(p), p)

    // inkwell_id comes from Obsidian's in-memory frontmatter cache (no disk reads for stable state).
    const fileIds = new Map<string, string>()
    const idToPaths = new Map<string, string[]>()
    const cache = (this.app as any).metadataCache
    for (const p of vaultPaths) {
      let fm: any = null
      try {
        const af = this.app.vault.getAbstractFileByPath(p)
        fm = af ? cache?.getFileCache?.(af)?.frontmatter : null
      } catch {}
      const rid = fm && typeof fm.inkwell_id === 'string' ? fm.inkwell_id.trim() : ''
      if (rid) {
        fileIds.set(p, rid)
        const arr = idToPaths.get(rid) || []
        arr.push(p)
        idToPaths.set(rid, arr)
      }
    }

    // 1) Resolve target local path: inkwell_id (survives offline move/rename), then exact path, then case-insensitive path.
    const target = new Map<string, { path: string; via: 'id' | 'path' | 'path-ci' | 'hash' }>()
    const unresolved: string[] = []
    for (const id of ids) {
      const m = notes[id]
      if (!m) continue
      const idCands = idToPaths.get(id)
      if (idCands && idCands.length) {
        const chosen = idCands.includes(m.path) ? m.path : [...idCands].sort()[0]
        target.set(id, { path: chosen, via: 'id' })
        continue
      }
      if (vaultPaths.has(m.path)) {
        const existingId = fileIds.get(m.path)
        if (!existingId || existingId === id) target.set(id, { path: m.path, via: 'path' })
        else unresolved.push(id)
        continue
      }
      const ci = byKey.get(pathKey(m.path))
      if (ci) {
        const existingId = fileIds.get(ci)
        if (!existingId || existingId === id) target.set(id, { path: ci, via: 'path-ci' })
        else unresolved.push(id)
        continue
      }
      unresolved.push(id)
    }

    // 2) Content fallback for moved files that do not have an inkwell_id yet:
    //    require an exact unique match of SHA-256 body + meta baseline (never guess on duplicates).
    if (unresolved.length) {
      const claimed = new Set<string>()
      for (const t of target.values()) claimed.add(t.path)
      const untracked: string[] = []
      for (const p of vaultPaths) if (!claimed.has(p)) untracked.push(p)
      const locByPath = new Map<string, LocalNoteFile>()
      const bodySha = new Map<string, string>()
      const bodyLegacy = new Map<string, string>()
      for (const p of untracked.slice(0, 5000)) {
        try {
          const raw = await this.app.vault.adapter.read(p)
          const loc = parseLocalNote(raw, p)
          const rewritten = normBody(rewriteMediaToRemote(loc.body, this.data.state.media, p))
          locByPath.set(p, loc)
          bodySha.set(p, hashText(rewritten))
          bodyLegacy.set(p, legacyHashText(rewritten))
        } catch {}
      }
      const taken = new Set<string>()
      for (const id of unresolved) {
        const m = notes[id]
        if (!m) continue
        const wantSha = isSha256Hash(m.baseHash)
        const wantMetaSha = isSha256Hash(m.metaHash)
        const matches: string[] = []
        for (const p of locByPath.keys()) {
          if (taken.has(p)) continue
          const b = wantSha ? bodySha.get(p) : bodyLegacy.get(p)
          if (b !== m.baseHash) continue
          const loc = locByPath.get(p)!
          const meta = wantMetaSha
            ? metaHashOf({ title: m.title, folder: m.folder, tags: loc.tags, aliases: loc.aliases, extra: loc.extra })
            : legacyMetaHashOf({ title: m.title, folder: m.folder, tags: loc.tags, aliases: loc.aliases, extra: loc.extra })
          if (meta === m.metaHash) matches.push(p)
        }
        if (matches.length === 1) {
          taken.add(matches[0])
          target.set(id, { path: matches[0], via: 'hash' })
        } else if (matches.length > 1) {
          res.ambiguous.push(m.path || id)
        }
      }
    }
    for (const id of unresolved) if (!target.has(id)) res.missing.push(id)

    // 3) Per-note pass: migrate legacy FNV baselines to SHA-256, stamp inkwell_id, apply offline moves.
    const total = ids.length
    const deep = !!opts.deep
    this.setProgress({
      active: true,
      phase: '检查本地关联',
      done: 0,
      total,
      detail: deep ? '读取并校验本地文件内容…' : '校验 inkwell_id 与内容指纹…',
    })
    this.suppressEvents++
    try {
      for (let idx = 0; idx < total; idx++) {
        if (this.disposed) throw new Error('Inkwell 同步已停止（插件已卸载）')
        const id = ids[idx]
        const m = notes[id]
        const t = m ? target.get(id) : undefined
        if (m && t) {
          const localPath = t.path
          let raw: string | null = null
          let loc: LocalNoteFile | null = null
          const hasCurrentId = fileIds.get(localPath) === id
          const legacy = !isSha256Hash(m.baseHash) || !isSha256Hash(m.metaHash)
          const needsRead = legacy || !hasCurrentId || deep || t.via === 'hash'
          if (needsRead) {
            try {
              raw = await this.app.vault.adapter.read(localPath)
              loc = parseLocalNote(raw, localPath)
            } catch {
              raw = null
              loc = null
            }
          }

          let legacyClean = false
          if (raw !== null && loc) {
            const beforeStampRewritten = normBody(rewriteMediaToRemote(loc.body, this.data.state.media, localPath))
            if (legacy) {
              // Old FNV baseline: compare with legacy hash first so unchanged notes convert silently,
              // and only notes that really changed stay dirty (never cause a mass push).
              const oldBase = legacyHashText(beforeStampRewritten)
              const oldMeta = legacyMetaHashOf({
                title: m.title,
                folder: m.folder,
                tags: loc.tags,
                aliases: loc.aliases,
                extra: loc.extra,
              })
              legacyClean = oldBase === m.baseHash && oldMeta === m.metaHash
            }

            // Stamp persistent inkwell_id (one frontmatter line; body/other fields untouched).
            const existing = loc.inkwellId
            if (existing === null) {
              const stamped = stampInkwellId(raw, id)
              if (stamped !== raw) {
                try {
                  await this.app.vault.adapter.write(localPath, stamped)
                  fileIds.set(localPath, id)
                  res.stamped++
                  raw = stamped
                  loc = parseLocalNote(stamped, localPath)
                } catch (e) {
                  res.stampFailed++
                  console.warn('[inkwell-sync] stamp inkwell_id failed', localPath, e)
                }
              }
            }

            // Baselines are always computed from the final (post-stamp) file so reconciliation on
            // later runs compares like with like and never produces false "dirty" notes.
            const rewritten = normBody(rewriteMediaToRemote(loc.body, this.data.state.media, localPath))
            const newBase = hashText(rewritten)
            const newMeta = metaHashOf({
              title: m.title,
              folder: m.folder,
              tags: loc.tags,
              aliases: loc.aliases,
              extra: loc.extra,
            })
            if (legacy) {
              if (legacyClean) {
                m.baseHash = newBase
                m.metaHash = newMeta
                res.migratedHashes++
              } else {
                this.dirtyIds.add(id)
              }
            } else if (deep || t.via === 'hash') {
              // Startup/manual reconciliation: catch edits made while Obsidian was closed or offline.
              if (newBase !== m.baseHash || newMeta !== m.metaHash) this.dirtyIds.add(id)
            }
            // Existing notes that reference local attachments not yet uploaded (e.g. synced before
            // attachment upload existed, or pasted while offline): queue one push to upload + rewrite.
            if (deep && !this.dirtyIds.has(id) && (await this.hasUploadableUnmappedAttachment(loc.body, localPath))) {
              this.dirtyIds.add(id)
            }
          } else if (!hasCurrentId) {
            res.stampFailed++
          }

          // Offline move / rename / case-only change recovered from inkwell_id (or content fallback).
          if (localPath !== m.path) {
            const oldPath = m.path
            const prevTitle = m.title
            const prevFolder = m.folder
            const newBase = stripMd(posixBasename(localPath))
            const oldBaseName = stripMd(posixBasename(oldPath))
            if (newBase !== oldBaseName) m.title = newBase
            m.folder = normFolder(posixDirname(localPath))
            m.path = localPath
            res.moved.push({ id, oldPath, newPath: localPath })
            if (m.title !== prevTitle || m.folder !== prevFolder) this.dirtyIds.add(id)
          }
        }

        const done = idx + 1
        if (done % 25 === 0) {
          this.setProgress({
            phase: '检查本地关联',
            done,
            total,
            detail: `${deep ? '校验内容' : '检查关联'} ${done}/${total} 篇 · 写入关联 ID ${res.stamped}`,
          })
          await yieldToEventLoop()
        }
      }
    } finally {
      this.suppressEvents--
    }
    if (res.stampFailed === 0 && this.data.state.schemaVersion !== 2) this.data.state.schemaVersion = 2
    this.setProgress({
      active: true,
      phase: '检查本地关联',
      done: total,
      total,
      detail: `移动恢复 ${res.moved.length} · 写入关联 ID ${res.stamped}`,
    })
    return res
  }

  /* ---------------- sync orchestration ---------------- */

  async sync(manual = false, trigger?: string): Promise<SyncStats | null> {
    if (this.disposed) return null
    if (!this.data.settings.token || !this.data.settings.serverUrl) {
      if (manual) new Notice('请先在插件设置中填写 Inkwell 服务器地址与访问令牌（Inkwell 设置 → Obsidian 同步 里可生成）')
      return null
    }
    if (this.uploadingPromise) {
      if (manual) new Notice('Inkwell 正在上传本地笔记，请等待当前任务结束…')
      return null
    }
    if (this.syncingPromise) {
      if (manual) new Notice('Inkwell 正在同步中，请等待当前同步结束…')
      return this.syncingPromise
    }
    const trg = trigger || (manual ? 'manual' : 'auto')
    this.clearAutoTimer()
    this.syncStartedAt = Date.now()
    this.syncTrigger = trg
    this.progress = { active: true, phase: '准备同步', done: 0, total: 0, detail: '' }
    this.updateStatusBar()
    this.scheduleViewRefresh(false)
    this.syncingPromise = this.runSync(manual, trg)
      .then((stats) => {
        this.noteSyncOutcome(stats, trg)
        return stats
      })
      .catch((e) => {
        this.consecutiveSyncFailures++
        this.consecutiveIdlePolls = 0
        if (this.disposed) return null
        const msg = e instanceof Error ? e.message : String(e)
        this.data.state.lastError = msg
        const prevLog = this.data.state.syncLog[this.data.state.syncLog.length - 1]
        if (prevLog && !prevLog.ok && prevLog.error === msg && Date.now() - prevLog.at < 10 * 60 * 1000) {
          prevLog.at = Date.now()
          prevLog.ms = Date.now() - this.syncStartedAt
          prevLog.trigger = trg
        } else {
          this.pushSyncLog({
            at: Date.now(),
            trigger: trg,
            ok: false,
            ms: Date.now() - this.syncStartedAt,
            pulled: 0,
            pushed: 0,
            conflicts: 0,
            deleted: 0,
            error: msg,
          })
        }
        this.setProgress({ active: false, phase: '失败', done: 0, total: 0, detail: msg })
        void this.savePluginData()
        this.updateStatusBar()
        this.scheduleViewRefresh(true)
        if (manual) new Notice(`Inkwell 同步失败：${msg}`)
        console.error('[inkwell-sync]', e)
        return null
      })
      .finally(() => {
        this.syncingPromise = null
        if (this.disposed) return
        this.updateStatusBar()
        this.scheduleViewRefresh(true)
        this.scheduleNextAutoPoll()
      })
    return this.syncingPromise
  }

  async runSync(manual: boolean, trigger = 'manual'): Promise<SyncStats> {
    const client = this.getClient()
    const startedAt = Date.now()
    const stats: SyncStats = { pushed: 0, pulled: 0, adopted: 0, stamped: 0, conflicts: 0, deleted: 0, skipped: 0, recent: [] }
    const prevSince = this.data.state.since
    const prevSinceSeq = this.data.state.sinceSeq
    const prevLogLen = (this.data.state.syncLog || []).length
    const prevError = this.data.state.lastError || ''
    const prevSchema = this.data.state.schemaVersion || 0
    const prevLocalMigrated = !!this.data.state.mediaLocalMigrated
    const prevQueues = this.queueSignature()
    const prevCapsAt = this.data.state.serverCapsAt || 0
    const prevCapsFor = this.data.state.serverCapsFor || ''

    // Negotiate capabilities first (cached 12h): additive server features are adopted
    // automatically, and only a real protocol break pauses syncing.
    const compat = await this.ensureCapabilities(client)
    if (compat.state === 'update-required') throw new Error(compat.message)

    // 0) Local reconciliation first (works even when network is down): recover offline moves via
    // inkwell_id, stamp IDs once, migrate legacy FNV baselines to SHA-256, deep-check local edits.
    const rec = await this.reconcileMappings({ deep: manual || trigger === 'startup' })
    if (rec.stamped) stats.stamped = rec.stamped
    // Remote media metadata is only needed when links are localized into assets/. The default
    // keepRemoteMedia mode stores full https URLs and never fetches the media directory.
    if (this.data.settings.keepRemoteMedia === false) {
      this.setProgress({ active: true, phase: '读取附件目录', done: 0, total: 0, detail: '' })
      await this.loadMediaMeta(client, true)
      this.mediaPathsCache = this.data.state.media
    }
    // One-time: notes that still reference local assets/ paths (old downloads / pasted-and-uploaded images)
    // are switched to the same full https://… remote Markdown URLs as Web so Obsidian renders them online.
    const localLinksMigrated = await this.migrateMappedLocalMediaLinksToRemote()

    // 1) local deletes (failed ones stay queued and are persisted for retry/reload)
    let deleteFailures = 0
    const deletes = [...this.pendingDeletes]
    this.pendingDeletes.clear()
    for (let i = 0; i < deletes.length; i++) {
      if (this.disposed) throw new Error('Inkwell 同步已停止（插件已卸载）')
      const id = deletes[i]
      this.setProgress({ phase: '推送删除', done: i, total: deletes.length, detail: `第 ${i + 1}/${deletes.length} 篇` })
      try {
        await this.pushDelete(client, id, stats)
      } catch (e) {
        this.pendingDeletes.add(id)
        deleteFailures++
        console.warn('[inkwell-sync] delete failed', id, e)
      }
    }
    // 2) local edits
    let pushFailures = 0
    const dirty = [...this.dirtyIds]
    this.dirtyIds.clear()
    for (let i = 0; i < dirty.length; i++) {
      if (this.disposed) throw new Error('Inkwell 同步已停止（插件已卸载）')
      const id = dirty[i]
      this.setProgress({ phase: '推送修改', done: i, total: dirty.length, detail: `第 ${i + 1}/${dirty.length} 篇` })
      try {
        await this.pushModified(client, id, stats)
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) {
          // handled inside pushModified/resolveConflict
        } else {
          this.dirtyIds.add(id)
          pushFailures++
          console.warn('[inkwell-sync] push failed', id, e)
          if (manual) {
            // Do not lose the remaining snapshot when the manual run aborts early.
            for (let j = i + 1; j < dirty.length; j++) this.dirtyIds.add(dirty[j])
            throw e
          }
        }
      }
    }
    // 3) remote changes
    this.setProgress({ phase: '拉取远端变更', done: stats.pulled + (stats.adopted || 0), total: 0, detail: '读取变更列表…' })
    await this.pull(client, stats)

    const deferred = deleteFailures + pushFailures
    stats.deferred = deferred
    this.data.state.lastSyncAt = Date.now()
    const deferredMsg = deferred > 0 ? `有 ${deferred} 项本地变更未推送，将自动重试` : ''
    this.data.state.lastError = deferredMsg
    const changedCount = stats.pulled + stats.pushed + (stats.adopted || 0) + (stats.stamped || 0) + stats.conflicts + stats.deleted
    const hasChanges = changedCount > 0
    const parts: string[] = [`拉取 ${stats.pulled}`]
    if (stats.adopted) parts.push(`关联本地 ${stats.adopted}`)
    parts.push(`推送 ${stats.pushed}`)
    if (stats.uploaded) parts.push(`上传附件 ${stats.uploaded}`)
    if (stats.stamped) parts.push(`写入关联 ID ${stats.stamped}`)
    if (stats.conflicts) parts.push(`冲突 ${stats.conflicts}`)
    if (stats.deleted) parts.push(`删除 ${stats.deleted}`)
    const summary = parts.join(' · ')
    if (hasChanges || deferred > 0) {
      this.pushSyncLog({
        at: Date.now(),
        trigger,
        ok: deferred === 0,
        ms: Date.now() - startedAt,
        pulled: stats.pulled,
        pushed: stats.pushed,
        adopted: stats.adopted || 0,
        stamped: stats.stamped || 0,
        conflicts: stats.conflicts,
        deleted: stats.deleted,
        ...(deferred > 0 ? { error: deferredMsg } : {}),
        files: stats.recent.slice(0, 40),
      })
    }
    // Avoid rewriting the (large) plugin state file on idle no-op syncs.
    const recChanged = rec.stamped > 0 || rec.migratedHashes > 0 || rec.moved.length > 0
    const needSave =
      hasChanges ||
      deferred > 0 ||
      recChanged ||
      localLinksMigrated > 0 ||
      prevLocalMigrated !== !!this.data.state.mediaLocalMigrated ||
      prevSince !== this.data.state.since ||
      prevError !== '' ||
      prevSinceSeq !== this.data.state.sinceSeq ||
      prevQueues !== this.queueSignature() ||
      prevCapsAt !== (this.data.state.serverCapsAt || 0) ||
      prevCapsFor !== (this.data.state.serverCapsFor || '') ||
      prevSchema !== (this.data.state.schemaVersion || 0) ||
      prevLogLen !== (this.data.state.syncLog || []).length
    if (needSave) await this.savePluginData()
    const phase = deferred > 0 ? '部分完成' : hasChanges || recChanged ? '完成' : '无变更'
    this.setProgress({
      active: false,
      phase,
      done: 0,
      total: 0,
      detail: deferredMsg || (hasChanges ? summary : recChanged ? `关联检查完成：移动恢复 ${rec.moved.length} · 写入关联 ID ${rec.stamped}` : '没有需要同步的更新'),
    })
    this.updateStatusBar()
    this.scheduleViewRefresh(hasChanges || recChanged || deferred > 0)
    if (manual) {
      new Notice(
        deferred > 0
          ? `Inkwell 同步部分完成：${summary}；${deferredMsg}`
          : hasChanges
            ? `Inkwell 同步完成：${summary}`
            : recChanged
              ? `Inkwell 关联检查完成：移动恢复 ${rec.moved.length} · 写入关联 ID ${rec.stamped}`
              : 'Inkwell 已是最新，没有需要同步的变更',
      )
    }
    return stats
  }

  /* ---------------- push ---------------- */

  async pushDelete(client: InkwellClient, id: string, stats: SyncStats) {
    const mapping = this.data.state.notes[id]
    if (!mapping) return
    try {
      await client.deleteNote(id)
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 404)) throw e
    }
    delete this.data.state.notes[id]
    stats.pushed++
    stats.deleted++
    recordChange(stats, mapping.path, '删除（进回收站）')
  }

  async pushModified(client: InkwellClient, id: string, stats: SyncStats) {
    const mapping = this.data.state.notes[id]
    if (!mapping) return
    if (this.pendingDeletes.has(id)) return
    if (!(await this.pathExists(mapping.path))) return
    const raw = await this.app.vault.adapter.read(mapping.path)
    let local = parseLocalNote(raw, mapping.path)
    let remoteBody = rewriteMediaToRemote(local.body, this.data.state.media, mapping.path)
    const metaHash = metaHashOf({ title: mapping.title, folder: mapping.folder, tags: local.tags, aliases: local.aliases, extra: local.extra })
    if (hashText(normBody(remoteBody)) === mapping.baseHash && metaHash === mapping.metaHash) {
      // Text unchanged: only proceed when an unmapped local attachment still needs uploading (queued by deep reconcile).
      if (!(await this.hasUploadableUnmappedAttachment(local.body, mapping.path))) return
    }
    // Upload local attachments referenced by the edited note first, then recompute the remote form.
    await this.uploadLocalAttachments(client, local.body, mapping.path, stats)
    // keepRemoteMedia: after pasting an image in Obsidian, rewrite THIS local note too so it shows the
    // same full https://… remote Markdown link as Web/other devices (instead of staying a local attachment).
    if (this.data.settings.keepRemoteMedia !== false) {
      local = await this.rewriteLocalUploadsToRemote(id, mapping.path, local)
    }
    remoteBody = rewriteMediaToRemote(local.body, this.data.state.media, mapping.path)
    const baseHash = hashText(normBody(remoteBody))
    if (baseHash === mapping.baseHash && metaHash === mapping.metaHash) return

    try {
      const note = await client.patchNote(id, {
        title: mapping.title,
        folder: mapping.folder,
        body: normBody(remoteBody),
        tags: local.tags,
        aliases: local.aliases,
        extra: local.extra,
        baseVersion: mapping.version,
        author: 'obsidian',
        message: 'Obsidian 编辑',
      })
      this.adoptRemoteNote(id, note, mapping.path)
      stats.pushed++
      recordChange(stats, mapping.path, '本地修改已推送')
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        await this.resolveConflict(client, id, mapping, local, remoteBody, stats, null)
        return
      }
      throw e
    }
  }

  adoptRemoteNote(id: string, note: RemoteNote, keepPath: string) {
    const m = mappingFromRemote(note, keepPath)
    this.data.state.notes[id] = m
  }

  /**
   * keepRemoteMedia mode one-time migration: rewrite local note bodies that still point at mapped
   * local attachment files (assets/… or vault relative paths) into full https://… remote URLs.
   * Notes whose remote body already matches stay clean; mismatched ones are queued dirty so the
   * same sync pushes the full URL remotely too.
   */
  async migrateMappedLocalMediaLinksToRemote(): Promise<number> {
    if (this.data.settings.keepRemoteMedia === false || this.data.state.mediaLocalMigrated) return 0
    const origin = String(this.data.settings.serverUrl || '').replace(/\/+$/, '')
    for (const [key, m] of Object.entries(this.data.state.media)) {
      if (!m || !m.path) continue
      if (!m.url || !/^https?:\/\//i.test(m.url)) {
        const route = m.provider === 'github' || (m.url || '').startsWith('/gh/') ? 'gh' : 'm'
        m.url = origin ? `${origin}/${route}/${key}` : `/${route}/${key}`
      }
    }
    let migrated = 0
    for (const [id, m] of Object.entries(this.data.state.notes || {})) {
      if (!m || !m.path) continue
      if (!(await this.pathExists(m.path))) continue
      try {
        const raw = await this.app.vault.adapter.read(m.path)
        const local = parseLocalNote(raw, m.path)
        const nextBody = rewriteMediaToRemote(local.body, this.data.state.media, m.path)
        if (nextBody === local.body) continue
        const content = renderNoteFile({
          id: local.inkwellId || id,
          title: local.title,
          folder: local.folder,
          tags: local.tags,
          aliases: local.aliases,
          extra: local.extra,
          body: nextBody,
        })
        this.suppressEvents++
        try {
          await this.writeLocal(m.path, content)
        } finally {
          this.suppressEvents--
        }
        migrated++
        if (hashText(normBody(nextBody)) !== m.baseHash) this.dirtyIds.add(id)
      } catch (e) {
        console.warn('[inkwell-sync] local media link migration failed', m.path, e)
      }
    }
    this.data.state.mediaLocalMigrated = 1
    return migrated
  }

  /**
   * keepRemoteMedia mode: after uploadLocalAttachments records media mappings, rewrite the local
   * Obsidian note body so uploaded local refs (`![[pic.png]]` / `![](pic.png)`) point at the
   * full remote URL (https://…/m|gh/{key}) instead of a vault-local attachment path.
   */
  async rewriteLocalUploadsToRemote(
    noteId: string | null,
    notePath: string,
    local: LocalNoteFile,
  ): Promise<LocalNoteFile> {
    const nextBody = rewriteMediaToRemote(local.body, this.data.state.media, notePath)
    if (nextBody === local.body) return local
    try {
      const raw = await this.app.vault.adapter.read(notePath)
      const parsed = parseLocalNote(raw, notePath)
      const refreshed: LocalNoteFile = { ...parsed, body: nextBody }
      const content = renderNoteFile({
        id: parsed.inkwellId || noteId || undefined,
        title: parsed.title,
        folder: parsed.folder,
        tags: parsed.tags,
        aliases: parsed.aliases,
        extra: parsed.extra,
        body: nextBody,
      })
      this.suppressEvents++
      try {
        await this.writeLocal(notePath, content)
      } finally {
        this.suppressEvents--
      }
      return refreshed
    } catch {
      return { ...local, body: nextBody }
    }
  }

  /* ---------------- pull ---------------- */

  async withRetry<T>(fn: () => Promise<T>, attempts = 4): Promise<T> {
    let lastErr: unknown
    for (let i = 0; i < attempts; i++) {
      try {
        return await fn()
      } catch (e) {
        lastErr = e
        const status = e instanceof ApiError ? e.status : 0
        if (status >= 400 && status < 500) throw e
        if (i < attempts - 1) await new Promise((r) => window.setTimeout(r, 800 * (i + 1)))
      }
    }
    throw lastErr
  }

  async fetchFullNote(client: InkwellClient, id: string): Promise<RemoteNote> {
    return this.withRetry(() => client.getNote(id))
  }

  async pull(client: InkwellClient, stats: SyncStats) {
    let cursor: string | undefined = undefined
    // Resolve the starting position. Change-feed cursor ids are small sequence numbers; values
    // >= 1e11 are legacy millisecond boundaries (including builds that mistakenly stored a ms
    // timestamp in sinceSeq). The server maps the legacy value once; the reply's nextSince is a
    // real sequence id which replaces it — never combine the two spaces with Math.max().
    const st = this.data.state
    let since = 0
    if (typeof st.sinceSeq === 'number' && Number.isFinite(st.sinceSeq) && st.sinceSeq > 0) since = st.sinceSeq
    else if (typeof st.since === 'number' && Number.isFinite(st.since) && st.since > 0) since = st.since
    else since = 0
    for (let page = 0; page < 1200; page++) {
      if (this.disposed) throw new Error('Inkwell 同步已停止（插件已卸载）')
      const res = await this.withRetry(() => client.syncChanges({ since, cursor, limit: 200, includeBody: false }))
      const changes = res.changes || []
      this.setProgress({
        active: true,
        phase: '拉取远端变更',
        done: (stats.pulled || 0) + (stats.adopted || 0),
        total: 0,
        detail: `第 ${page + 1} 页 · 本页 ${changes.length} 条 · 已拉取 ${stats.pulled} · 关联 ${stats.adopted || 0}`,
      })
      const failed: string[] = []
      let idx = 0
      for (const ch of changes) {
        idx++
        try {
          await this.applyRemoteChange(client, ch, stats)
        } catch (e) {
          failed.push(ch && ch.id ? String(ch.id) : '?')
          console.warn('[inkwell-sync] apply remote failed', ch && ch.id, e)
        }
        if (idx % 10 === 0) {
          this.setProgress({
            phase: '拉取远端变更',
            done: (stats.pulled || 0) + (stats.adopted || 0),
            detail: `第 ${page + 1} 页 ${idx}/${changes.length} · 已拉取 ${stats.pulled} · 关联 ${stats.adopted || 0} · 冲突 ${stats.conflicts}`,
          })
        }
      }
      for (const t of res.tombstones || []) {
        try {
          await this.applyRemoteGone(client, t.id, stats, '永久删除')
        } catch (e) {
          failed.push(t && t.id ? String(t.id) : '?')
          console.warn('[inkwell-sync] tombstone failed', t && t.id, e)
        }
      }
      if (failed.length) {
        // Never advance the cursor past changes that failed to apply. Re-fetching this page
        // next round is safe: already-applied entries are skipped by mapping version checks.
        throw new Error(`远端变更处理失败（${failed.length} 条），已保留同步进度，稍后自动重试`)
      }
      // Page fully applied: commit this page's sequence id immediately so later page failures
      // keep earlier progress.
      if (typeof res.nextSince === 'number' && Number.isFinite(res.nextSince)) {
        st.sinceSeq = res.nextSince
        st.since = 0
      }
      cursor = res.nextCursor || undefined
      this.setProgress({
        phase: '拉取远端变更',
        done: (stats.pulled || 0) + (stats.adopted || 0),
        detail: `第 ${page + 1} 页完成 · 已拉取 ${stats.pulled} · 关联 ${stats.adopted || 0} · 冲突 ${stats.conflicts}`,
      })
      if (!cursor) break
    }
  }

  async applyRemoteChange(client: InkwellClient, meta: RemoteNote, stats: SyncStats) {
    if (!meta || !meta.id) return
    if (meta.deletedAt != null) {
      await this.handleSoftDeleted(client, meta, stats)
      return
    }
    const mapping = this.data.state.notes[meta.id]
    if (mapping && mapping.version === meta.version && mapping.title === meta.title && mapping.folder === normFolder(meta.folder || '')) {
      mapping.updatedAt = meta.updatedAt
      return
    }

    if (!mapping) {
      // Existing-vault adoption: when an untracked local file already occupies the natural
      // folder/title path, link it to this remote note WITHOUT overwriting it and without
      // downloading remote media/body. The mapping baseline is the local content, so nothing is
      // pushed until the user actually edits that note. This makes first sync into an
      // existing vault safe even when older imports differ in frontmatter/tags.
      const naturalPath = `${normFolder(meta.folder || '') ? normFolder(meta.folder || '') + '/' : ''}${(meta.title || '未命名笔记').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 80) || '未命名笔记'}.md`
      if (!this.noteIdByPath(naturalPath) && (await this.pathExists(naturalPath))) {
        try {
          const rawLocal = await this.app.vault.adapter.read(naturalPath)
          const loc = parseLocalNote(rawLocal, naturalPath)
          // Never steal a file that belongs to another note via its inkwell_id.
          if (!loc.inkwellId || loc.inkwellId === meta.id) {
            const locRemoteBody = normBody(rewriteMediaToRemote(loc.body, this.data.state.media, naturalPath))
            const m = mappingFromRemote(meta, naturalPath)
            m.baseHash = hashText(locRemoteBody)
            m.metaHash = metaHashOf({
              title: meta.title,
              folder: meta.folder || '',
              tags: loc.tags,
              aliases: loc.aliases,
              extra: loc.extra,
            })
            if (!loc.inkwellId) {
              const stamped = stampInkwellId(rawLocal, meta.id)
              if (stamped !== rawLocal) {
                this.suppressEvents++
                try {
                  await this.app.vault.adapter.write(naturalPath, stamped)
                } finally {
                  this.suppressEvents--
                }
              }
            }
            this.data.state.notes[meta.id] = m
            stats.adopted = (stats.adopted || 0) + 1
            return
          }
        } catch {
          /* fall through to normal path planning */
        }
      }
      const full = await this.fetchFullNote(client, meta.id)
      const body = full.body || ''
      await this.ensureMediaForBody(client, body)
      const path = await this.planPathFor({ id: full.id, title: full.title, folder: full.folder || '' })
      const localBody = this.mediaRewriteLocal(body, path)
      const content = renderNoteFile({ ...full, body: localBody })
      await this.writeLocal(path, content)
      this.data.state.notes[full.id] = mappingFromRemote(full, path)
      stats.pulled++
      recordChange(stats, path, '拉取新增')
      return
    }

    // existing mapping — inspect local state
    const exists = await this.pathExists(mapping.path)
    let local: LocalNoteFile | null = null
    let localDirty = false
    if (exists) {
      const raw = await this.app.vault.adapter.read(mapping.path)
      local = parseLocalNote(raw, mapping.path)
      const remoteForm = rewriteMediaToRemote(local.body, this.data.state.media, mapping.path)
      const localHash = hashText(normBody(remoteForm))
      const localMeta = metaHashOf({ title: mapping.title, folder: mapping.folder, tags: local.tags, aliases: local.aliases, extra: local.extra })
      localDirty = localHash !== mapping.baseHash || localMeta !== mapping.metaHash
    }

    if (localDirty && mapping.version !== meta.version) {
      await this.resolveConflict(client, meta.id, mapping, local!, null, stats, null)
      return
    }
    if (localDirty && mapping.version === meta.version) {
      // Local edits not yet pushed; keep them (will be pushed next pass) and don't overwrite.
      return
    }

    // Apply remote (local clean or missing): fetch this single note with body
    const note = await this.fetchFullNote(client, meta.id)
    const body = note.body || ''
    await this.ensureMediaForBody(client, body)
    let targetPath = mapping.path
    if (note.title !== mapping.title || normFolder(note.folder || '') !== mapping.folder) {
      targetPath = await this.planPathFor({ id: note.id, title: note.title, folder: note.folder || '' }, note.id, mapping.path)
    }
    const localBody = this.mediaRewriteLocal(body, targetPath)
    const content = renderNoteFile({ ...note, body: localBody })
    if (targetPath !== mapping.path) {
      if (await this.pathExists(mapping.path)) {
        this.suppressEvents++
        try {
          await this.moveLocal(mapping.path, targetPath)
        } finally {
          this.suppressEvents--
        }
      }
    }
    await this.writeLocal(targetPath, content)
    this.data.state.notes[note.id] = mappingFromRemote(note, targetPath)
    stats.pulled++
    recordChange(stats, targetPath, '拉取更新')
  }

  async handleSoftDeleted(client: InkwellClient, note: RemoteNote, stats: SyncStats) {
    const mapping = this.data.state.notes[note.id]
    if (!mapping) return
    if (await this.pathExists(mapping.path)) {
      const raw = await this.app.vault.adapter.read(mapping.path)
      const local = parseLocalNote(raw, mapping.path)
      if (local.inkwellId && local.inkwellId !== note.id) {
        // Stale duplicate mapping (several old mappings pointing at the same file): the file now
        // belongs to another note, so drop this mapping without touching the local file.
        delete this.data.state.notes[note.id]
        return
      }
      const remoteForm = rewriteMediaToRemote(local.body, this.data.state.media, mapping.path)
      const localHash = hashText(normBody(remoteForm))
      const localMeta = metaHashOf({ title: mapping.title, folder: mapping.folder, tags: local.tags, aliases: local.aliases, extra: local.extra })
      const dirty = localHash !== mapping.baseHash || localMeta !== mapping.metaHash
      if (dirty) {
        // Preserve local edits as a brand-new note; keep the local file mapped to it.
        try {
          await this.uploadLocalAttachments(client, local.body, mapping.path, stats)
          const remoteFormUp = rewriteMediaToRemote(local.body, this.data.state.media, mapping.path)
          const keptTitle = `${mapping.title} (已删除-本地保留)`.slice(0, 180)
          const created = await client.createNote({
            title: keptTitle,
            folder: mapping.folder,
            tags: local.tags,
            aliases: local.aliases,
            extra: local.extra,
            body: normBody(remoteFormUp),
            author: 'obsidian',
            message: '网页端已删除，保留本地修改',
          })
          const newPath = await this.planPathFor({ id: created.id, title: created.title, folder: created.folder }, created.id)
          this.suppressEvents++
          try {
            await this.moveLocal(mapping.path, newPath)
          } finally {
            this.suppressEvents--
          }
          const content = renderNoteFile({ ...created, body: this.mediaRewriteLocal(created.body || '', newPath) })
          await this.writeLocal(newPath, content)
          this.data.state.notes[created.id] = mappingFromRemote(created, newPath)
          delete this.data.state.notes[note.id]
          stats.pulled++
          stats.conflicts++
          recordChange(stats, newPath, '远端已删除·保留本地修改')
          new Notice(`Inkwell 中笔记已删除，本地修改已保留为《${created.title}》`)
          return
        } catch (e) {
          console.warn('[inkwell-sync] preserve deleted local failed', e)
          // Keep the mapping and fail this remote change so the cursor is not advanced past it.
          throw e
        }
      } else {
        await this.trashLocal(mapping.path)
      }
    }
    delete this.data.state.notes[note.id]
    stats.deleted++
    recordChange(stats, mapping.path, '远端删除→移入回收站')
  }

  async applyRemoteGone(client: InkwellClient, id: string, stats: SyncStats, reason: string) {
    const mapping = this.data.state.notes[id]
    if (!mapping) return
    const fake: RemoteNote = {
      id,
      title: mapping.title,
      folder: mapping.folder,
      tags: [],
      aliases: [],
      body: '',
      extra: {},
      version: mapping.version,
      updatedAt: Date.now(),
      createdAt: 0,
      deletedAt: Date.now(),
    }
    // Reuse soft-delete local preservation logic, then drop the old mapping (row is gone).
    await this.handleRemotePurged(client, mapping, id, stats, reason)
    void fake
  }

  async handleRemotePurged(client: InkwellClient, mapping: NoteMapping, id: string, stats: SyncStats, reason: string) {
    if (await this.pathExists(mapping.path)) {
      const raw = await this.app.vault.adapter.read(mapping.path)
      const local = parseLocalNote(raw, mapping.path)
      if (local.inkwellId && local.inkwellId !== id) {
        // Stale duplicate mapping; the file belongs to another active note.
        delete this.data.state.notes[id]
        return
      }
      const remoteForm = rewriteMediaToRemote(local.body, this.data.state.media, mapping.path)
      const localHash = hashText(normBody(remoteForm))
      const localMeta = metaHashOf({ title: mapping.title, folder: mapping.folder, tags: local.tags, aliases: local.aliases, extra: local.extra })
      const dirty = localHash !== mapping.baseHash || localMeta !== mapping.metaHash
      if (dirty) {
        try {
          await this.uploadLocalAttachments(client, local.body, mapping.path, stats)
          const remoteFormUp = rewriteMediaToRemote(local.body, this.data.state.media, mapping.path)
          const created = await client.createNote({
            title: `${mapping.title} (${reason}-本地保留)`.slice(0, 180),
            folder: mapping.folder,
            tags: local.tags,
            aliases: local.aliases,
            extra: local.extra,
            body: normBody(remoteFormUp),
            author: 'obsidian',
            message: `${reason}，保留本地修改`,
          })
          const newPath = await this.planPathFor({ id: created.id, title: created.title, folder: created.folder }, created.id)
          this.suppressEvents++
          try {
            await this.moveLocal(mapping.path, newPath)
          } finally {
            this.suppressEvents--
          }
          const content = renderNoteFile({ ...created, body: this.mediaRewriteLocal(created.body || '', newPath) })
          await this.writeLocal(newPath, content)
          this.data.state.notes[created.id] = mappingFromRemote(created, newPath)
          delete this.data.state.notes[id]
          stats.pulled++
          stats.conflicts++
          recordChange(stats, newPath, `远端${reason}·保留本地修改`)
          new Notice(`Inkwell 中笔记已${reason}，本地修改已保留为《${created.title}》`)
          return
        } catch (e) {
          console.warn('[inkwell-sync] preserve purged local failed', e)
          throw e
        }
      } else {
        await this.trashLocal(mapping.path)
      }
    }
    delete this.data.state.notes[id]
    stats.deleted++
    recordChange(stats, mapping.path, '远端永久删除→移入回收站')
  }

  /* ---------------- conflict resolution ---------------- */

  async resolveConflict(
    client: InkwellClient,
    id: string,
    mapping: NoteMapping,
    local: LocalNoteFile,
    localRemoteBody: string | null,
    stats: SyncStats,
    remoteNote: RemoteNote | null,
  ) {
    let remote: RemoteNote
    try {
      remote = remoteNote || (await client.getNote(id))
    } catch (e) {
      // Remote fetch failed (network/404): keep local dirty for next run.
      this.dirtyIds.add(id)
      throw e
    }
    if (remote.deletedAt != null) {
      // Remote is in trash; preserve local as new note
      let bodyRemote = localRemoteBody
      if (bodyRemote == null) {
        await this.uploadLocalAttachments(client, local.body, mapping.path, stats)
        bodyRemote = rewriteMediaToRemote(local.body, this.data.state.media, mapping.path)
      }
      try {
        const created = await client.createNote({
          title: `${mapping.title} (已删除-本地保留)`.slice(0, 180),
          folder: mapping.folder,
          tags: local.tags,
          aliases: local.aliases,
          extra: local.extra,
          body: normBody(bodyRemote),
          author: 'obsidian',
          message: '冲突：网页端已删除，保留本地修改',
        })
        const newPath = await this.planPathFor({ id: created.id, title: created.title, folder: created.folder }, created.id)
        this.suppressEvents++
        try {
          await this.moveLocal(mapping.path, newPath)
        } finally {
          this.suppressEvents--
        }
        await this.writeLocal(newPath, renderNoteFile({ ...created, body: this.mediaRewriteLocal(created.body || '', newPath) }))
        this.data.state.notes[created.id] = mappingFromRemote(created, newPath)
        delete this.data.state.notes[id]
        stats.conflicts++
        recordChange(stats, newPath, '冲突：远端已删除·保留本地修改')
        new Notice(`冲突：笔记已在网页删除，本地修改已保留为《${created.title}》`)
        return
      } catch (e) {
        this.dirtyIds.add(id)
        throw e
      }
    }

    let localBodyRemote: string
    if (localRemoteBody != null) {
      localBodyRemote = normBody(localRemoteBody)
    } else {
      await this.uploadLocalAttachments(client, local.body, mapping.path, stats)
      localBodyRemote = normBody(rewriteMediaToRemote(local.body, this.data.state.media, mapping.path))
    }

    // Fetch base snapshot (= mapping.version) from server history; zero local base storage.
    let baseBody: string | null = null
    let baseFm: Record<string, unknown> | null = null
    try {
      const base = await client.getVersion(id, mapping.version)
      baseBody = normBody(base.body)
      baseFm = base.frontmatter || {}
    } catch {
      baseBody = null
    }

    if (baseBody !== null) {
      const merged = merge3(baseBody, localBodyRemote, normBody(remote.body || ''))
      if (merged !== null) {
        try {
          await this.ensureMediaForBody(client, remote.body || '')
          const remoteTags = remote.tags || []
          const remoteAliases = remote.aliases || []
          const remoteExtra = remote.extra || {}
          const baseTags = Array.isArray((baseFm as any)?.tags) ? ((baseFm as any).tags as unknown[]).map(String) : String((baseFm as any)?.tags || '').split(/[,，]/).map((s) => s.trim()).filter(Boolean)
          const baseAliases = Array.isArray((baseFm as any)?.aliases) ? ((baseFm as any).aliases as unknown[]).map(String) : []
          const baseTitle = typeof (baseFm as any)?.title === 'string' ? String((baseFm as any).title) : mapping.title
          const baseFolder = typeof (baseFm as any)?.folder === 'string' ? normFolder(String((baseFm as any).folder)) : mapping.folder
          const baseExtra: Record<string, unknown> = {}
          if (baseFm) for (const [k, v] of Object.entries(baseFm)) if (!['title', 'tags', 'aliases', 'folder', 'created', 'updated'].includes(k)) baseExtra[k] = v

          const tags = !sameList(local.tags, baseTags) ? local.tags : remoteTags
          const aliases = !sameList(local.aliases, baseAliases) ? local.aliases : remoteAliases
          const extra = JSON.stringify(local.extra) !== JSON.stringify(baseExtra) ? local.extra : remoteExtra
          const title = mapping.title !== baseTitle ? mapping.title : remote.title
          const folder = mapping.folder !== baseFolder ? mapping.folder : remote.folder
          const updated = await client.patchNote(id, {
            title,
            folder,
            body: merged,
            tags,
            aliases,
            extra,
            baseVersion: remote.version,
            author: 'obsidian',
            message: '自动合并（Obsidian ↔ Inkwell）',
          })
          let path = mapping.path
          if (updated.title !== mapping.title || normFolder(updated.folder || '') !== mapping.folder) {
            path = await this.planPathFor({ id, title: updated.title, folder: updated.folder || '' }, id, mapping.path)
          }
          await this.ensureMediaForBody(client, updated.body || '')
          const localBody = this.mediaRewriteLocal(updated.body || '', path)
          this.suppressEvents++
          try {
            if (path !== mapping.path && (await this.pathExists(mapping.path))) {
              await this.moveLocal(mapping.path, path)
            }
            await this.writeLocal(path, renderNoteFile({ ...updated, body: localBody }))
          } finally {
            this.suppressEvents--
          }
          this.data.state.notes[id] = mappingFromRemote(updated, path)
          stats.conflicts++
          stats.pushed++
          recordChange(stats, path, '自动合并冲突')
          new Notice(`已自动合并《${updated.title}》的冲突修改`)
          return
        } catch (e) {
          if (!(e instanceof ApiError && e.status === 409)) {
            this.dirtyIds.add(id)
            throw e
          }
          // second conflict → fall back to conflict copy
        }
      }
    }

    // Fallback: save local edits as a new conflict-copy note, then adopt remote content locally.
    const copyTitle = conflictCopyTitle(mapping.title, this.data.settings.deviceName)
    let created: RemoteNote
    try {
      created = await client.createNote({
        title: copyTitle,
        folder: mapping.folder,
        tags: local.tags,
        aliases: local.aliases,
        extra: local.extra,
        body: localBodyRemote,
        author: 'obsidian',
        message: '冲突副本（本地修改）',
      })
    } catch (e) {
      this.dirtyIds.add(id)
      throw e
    }
    const copyPath = await this.planPathFor({ id: created.id, title: created.title, folder: created.folder }, created.id)
    await this.ensureMediaForBody(client, created.body || '')
    await this.writeLocal(copyPath, renderNoteFile({ ...created, body: this.mediaRewriteLocal(created.body || '', copyPath) }))
    this.data.state.notes[created.id] = mappingFromRemote(created, copyPath)

    // Adopt remote for original note
    let targetPath = mapping.path
    if (remote.title !== mapping.title || normFolder(remote.folder || '') !== mapping.folder) {
      targetPath = await this.planPathFor({ id, title: remote.title, folder: remote.folder || '' }, id, mapping.path)
    }
    if (targetPath !== mapping.path && (await this.pathExists(mapping.path))) {
      this.suppressEvents++
      try {
        await this.moveLocal(mapping.path, targetPath)
      } finally {
        this.suppressEvents--
      }
    }
    await this.ensureMediaForBody(client, remote.body || '')
    await this.writeLocal(
      targetPath,
      renderNoteFile({ ...remote, body: this.mediaRewriteLocal(remote.body || '', targetPath) }),
    )
    this.data.state.notes[id] = mappingFromRemote(remote, targetPath)
    stats.conflicts++
    stats.pulled++
    recordChange(stats, copyPath, '冲突副本（本地修改）')
    recordChange(stats, targetPath, '冲突（采用远端版本）')
    this.dirtyIds.delete(id)
    new Notice(`《${mapping.title}》同时被修改：本地修改已保存为《${created.title}》，当前文件已更新为 Inkwell 版本`)
  }

  /* ---------------- local upload & version dialogs ---------------- */

  getActiveNoteId(): string | null {
    const file = this.getCurrentNoteFile()
    if (!file) return null
    return this.noteIdByPath(file.path)
  }

  async uploadUntrackedNotes(): Promise<void> {
    if (!this.data.settings.token) {
      new Notice('请先在插件设置中填写访问令牌')
      return
    }
    if (this.uploadingPromise) {
      new Notice('Inkwell 正在上传本地未同步笔记，请等待当前任务结束…')
      return this.uploadingPromise
    }
    this.uploadingPromise = (async () => {
      // Serialize with an in-flight sync so pull/adopt cannot race note creation.
      if (this.syncingPromise) {
        try {
          await this.syncingPromise
        } catch {}
      }
      await this.runUploadUntrackedNotes()
    })().finally(() => {
      this.uploadingPromise = null
      this.updateStatusBar()
      this.scheduleViewRefresh(true)
    })
    return this.uploadingPromise
  }

  private async runUploadUntrackedNotes(): Promise<void> {
    const client = this.getClient()
    const files = this.app.vault.getMarkdownFiles()
    const isTrackedNow = (path: string) => {
      const id = this.noteIdByPath(path)
      if (id && this.data.state.notes[id]) return true
      const key = pathKey(path)
      for (const m of Object.values(this.data.state.notes)) {
        if (m && pathKey(m.path) === key) return true
      }
      return false
    }
    const untracked = files.filter((f: any) => !isHiddenPath(f.path) && !isTrackedNow(f.path))
    if (!untracked.length) {
      new Notice('没有未同步的本地 Markdown 笔记')
      return
    }
    let ok = 0
    let fail = 0
    let skipped = 0
    const uploadedFiles: RecentFileChange[] = []
    this.setProgress({ active: true, phase: '上传本地笔记', done: 0, total: untracked.length, detail: `共 ${untracked.length} 篇待上传` })
    this.updateStatusBar()
    this.scheduleViewRefresh(false)
    for (let idx = 0; idx < untracked.length; idx++) {
      if (this.disposed) throw new Error('Inkwell 上传已停止（插件已卸载）')
      const f: any = untracked[idx]
      this.setProgress({ phase: '上传本地笔记', done: idx, total: untracked.length, detail: `第 ${idx + 1}/${untracked.length} 篇 · ${f.basename || f.path}` })
      // Re-check live state: a concurrent/adopted mapping must never trigger another create.
      if (isTrackedNow(f.path)) {
        skipped++
        continue
      }
      try {
        const raw = await this.app.vault.adapter.read(f.path)
        const local = parseLocalNote(raw, f.path)
        await this.uploadLocalAttachments(client, local.body, f.path)
        const remoteBody = rewriteMediaToRemote(local.body, this.data.state.media, f.path)
        const created = await client.createNote({
          title: local.title,
          folder: local.folder,
          tags: local.tags,
          aliases: local.aliases,
          extra: local.extra,
          body: normBody(remoteBody),
          author: 'obsidian',
          message: '导入自 Obsidian',
        })
        // Stamp the new note id (overwrites any duplicated/old inkwell_id in this untracked copy).
        let nextRaw = raw
        if (local.inkwellId !== created.id) nextRaw = stampInkwellId(raw, created.id)
        if (this.data.settings.keepRemoteMedia !== false && remoteBody !== local.body) {
          // Uploaded pasted/local attachments → write the same full remote Markdown links into the local note too.
          const parsed = parseLocalNote(nextRaw, f.path)
          nextRaw = renderNoteFile({
            id: parsed.inkwellId || created.id,
            title: parsed.title,
            folder: parsed.folder,
            tags: parsed.tags,
            aliases: parsed.aliases,
            extra: parsed.extra,
            body: remoteBody,
          })
        }
        if (nextRaw !== raw) {
          this.suppressEvents++
          try {
            await this.app.vault.adapter.write(f.path, nextRaw)
          } finally {
            this.suppressEvents--
          }
        }
        this.data.state.notes[created.id] = {
          ...mappingFromRemote(created, f.path),
          title: f.basename,
        }
        // Persist after every note so an interruption or crash never loses the mapping.
        await this.savePluginData()
        ok++
        uploadedFiles.push({ path: f.path, action: '上传本地新笔记' })
      } catch (e) {
        fail++
        console.warn('[inkwell-sync] upload failed', f.path, e)
      }
    }
    if (ok > 0) {
      this.pushSyncLog({
        at: Date.now(),
        trigger: 'manual',
        ok: true,
        ms: 0,
        pulled: 0,
        pushed: ok,
        adopted: 0,
        conflicts: 0,
        deleted: 0,
        files: uploadedFiles.slice(0, 40),
      })
      this.data.state.lastError = ''
      this.data.state.lastSyncAt = Date.now()
    }
    await this.savePluginData()
    this.setProgress({
      active: false,
      phase: fail ? '部分完成' : '完成',
      done: untracked.length,
      total: untracked.length,
      detail: `上传 ${ok} 篇${skipped ? ` · 跳过已关联 ${skipped} 篇` : ''}${fail ? ` · 失败 ${fail} 篇` : ''}`,
    })
    this.updateStatusBar()
    this.scheduleViewRefresh(true)
    new Notice(`已上传 ${ok} 篇本地笔记${fail ? `，${fail} 篇失败（可稍后重试）` : ''}`)
  }

  openVersionHistoryFor(noteId: string, title?: string) {
    const mapping = this.data.state.notes[noteId]
    const file = this.getCurrentNoteFile()
    new VersionHistoryModal(this, noteId, title || mapping?.title || file?.basename || '笔记').open()
  }

  openVersionHistory() {
    const file = this.getCurrentNoteFile()
    const id = this.getActiveNoteId()
    if (!file || !id) {
      new Notice('当前没有打开可识别的 Inkwell 笔记：请在正文区打开一篇已同步笔记，或在文件列表右键选择「查看 Inkwell 版本历史」')
      return
    }
    const mapping = this.data.state.notes[id]
    new VersionHistoryModal(this, id, mapping?.title || file.basename).open()
  }

  openNamedVersionDialog() {
    const id = this.getActiveNoteId()
    if (!id) {
      new Notice('当前笔记尚未同步到 Inkwell')
      return
    }
    const mapping = this.data.state.notes[id]
    new NamedVersionModal(this, id, mapping?.title || '笔记').open()
  }
}

/* ---------------- settings tab ---------------- */

class InkwellSettingTab extends PluginSettingTab {
  plugin: InkwellSyncPlugin

  constructor(app: any, plugin: InkwellSyncPlugin) {
    super(app, plugin)
    this.plugin = plugin
  }

  display() {
    const { containerEl } = this
    containerEl.empty()
    containerEl.addClass('inkwell-settings-tab')

    const statusText = this.plugin.settingsStatusText()

    const hero = containerEl.createEl('div', { cls: 'inkwell-settings-hero' })
    const mark = hero.createEl('div', { cls: 'inkwell-brand-mark' })
    mark.createEl('span', { cls: 'inkwell-brand-drop' })
    const heroText = hero.createEl('div', { cls: 'inkwell-brand-text' })
    heroText.createEl('div', { cls: 'inkwell-eyebrow', text: 'INKWELL SYNC' })
    heroText.createEl('div', { cls: 'inkwell-title', text: 'Obsidian 同步' })
    const statusEl = heroText.createEl('div', { cls: 'inkwell-status-line', text: statusText })
    this.plugin.setSettingsStatusEl(statusEl)

    const compat = this.plugin.compatibilityInfo()
    new Setting(containerEl)
      .setName(`版本与兼容性 · 插件 v${PLUGIN_VERSION}`)
      .setDesc(compat.message)
      .addButton((b: any) =>
        b.setButtonText('检查兼容性').onClick(async () => {
          b.setDisabled?.(true)
          try {
            const info = await this.plugin.checkCompatibility(true)
            new Notice(info.message)
          } finally {
            this.display()
          }
        }),
      )

    new Setting(containerEl)
      .setName('同步操作')
      .setDesc('立即同步、上传本地独有笔记，或打开侧栏同步面板查看进度与历史')
      .addButton((b: any) =>
        b
          .setButtonText('立即同步')
          .setCta()
          .onClick(async () => {
            await this.plugin.sync(true, 'manual')
            this.display()
          }),
      )
      .addButton((b: any) =>
        b.setButtonText('上传本地未同步笔记').onClick(async () => {
          b.setDisabled(true)
          b.setButtonText('上传中…')
          try {
            await this.plugin.uploadUntrackedNotes()
          } finally {
            this.display()
          }
        }),
      )
      .addButton((b: any) =>
        b.setButtonText('打开同步面板').onClick(() => {
          void this.plugin.activateView()
        }),
      )

    new Setting(containerEl)
      .setName('服务器地址')
      .setDesc('Inkwell 站点地址，例如 https://inkwell.ydxu.workers.dev')
      .addText((t: any) =>
        t
          .setPlaceholder('https://inkwell.ydxu.workers.dev')
          .setValue(this.plugin.data.settings.serverUrl)
          .onChange(async (v: string) => {
            const next = v.trim().replace(/\/+$/, '')
            if (next !== this.plugin.data.settings.serverUrl) this.plugin.onServerChanged()
            this.plugin.data.settings.serverUrl = next
            await this.plugin.saveSettings()
          }),
      )

    new Setting(containerEl)
      .setName('访问令牌')
      .setDesc('在 Inkwell 设置 → Obsidian 同步 生成（ink_pat_ 开头，需 notes:read/write/delete + media:write）')
      .addText((t: any) => {
        t.inputEl.type = 'password'
        t.inputEl.style.width = '320px'
        t
          .setPlaceholder('ink_pat_...')
          .setValue(this.plugin.data.settings.token)
          .onChange(async (v: string) => {
            this.plugin.data.settings.token = v.trim()
            await this.plugin.saveSettings()
          })
      })

    new Setting(containerEl)
      .setName('设备名称')
      .setDesc('用于命名冲突副本（如 Desktop / iPhone）')
      .addText((t: any) =>
        t
          .setPlaceholder('Obsidian')
          .setValue(this.plugin.data.settings.deviceName)
          .onChange(async (v: string) => {
            this.plugin.data.settings.deviceName = v.trim() || 'Obsidian'
            await this.plugin.saveSettings()
          }),
      )

    new Setting(containerEl)
      .setName('自动同步')
      .setDesc('Obsidian 打开期间自动拉取远端变更；本地保存后 1.5 秒防抖推送')
      .addToggle((t: any) =>
        t.setValue(!!this.plugin.data.settings.autoSync).onChange(async (v: boolean) => {
          this.plugin.data.settings.autoSync = v
          await this.plugin.saveSettings()
        }),
      )

    new Setting(containerEl)
      .setName('基础同步间隔（秒）')
      .setDesc('最小 15 秒。开启自适应同步时，连续无变更、失败、切换到后台或断网会自动延长或暂停轮询')
      .addText((t: any) => {
        t.inputEl.type = 'number'
        t
          .setValue(String(this.plugin.data.settings.intervalSec))
          .onChange(async (v: string) => {
            const n = Math.max(15, Math.min(3600, Number(v) || 60))
            this.plugin.data.settings.intervalSec = n
            await this.plugin.saveSettings()
          })
      })

    new Setting(containerEl)
      .setName('自适应同步')
      .setDesc('开启时：连续空闲自动拉长到最多 5 分钟；编辑、回到前台或恢复网络后恢复及时同步；失败自动退避。关闭后始终按基础间隔轮询')
      .addToggle((t: any) =>
        t.setValue(this.plugin.data.settings.adaptiveSync !== false).onChange(async (v: boolean) => {
          this.plugin.data.settings.adaptiveSync = v
          await this.plugin.saveSettings()
        }),
      )

    new Setting(containerEl)
      .setName('同步本地附件')
      .setDesc('推送笔记前自动上传笔记引用的本地图片/附件；按 Inkwell 网页「图床」设置决定传到 GitHub 等外部图床还是本地 R2（令牌需含 media:write）')
      .addToggle((t: any) =>
        t.setValue(this.plugin.data.settings.syncAttachments !== false).onChange(async (v: boolean) => {
          this.plugin.data.settings.syncAttachments = v
          await this.plugin.saveSettings()
        }),
      )

    new Setting(containerEl)
      .setName('附件上传范围')
      .setDesc('「仅图片」时只上传图片，其他文件保留本地链接（云端不可见）')
      .addDropdown((d: any) =>
        d
          .addOption('all', '图片 + 其他附件')
          .addOption('images', '仅图片')
          .setValue(this.plugin.data.settings.attachmentScope === 'images' ? 'images' : 'all')
          .onChange(async (v: string) => {
            this.plugin.data.settings.attachmentScope = v === 'images' ? 'images' : 'all'
            await this.plugin.saveSettings()
          }),
      )

    new Setting(containerEl)
      .setName('单个附件上限（MB）')
      .setDesc('超过上限的本地附件跳过上传并在同步记录里提示；服务端硬上限：图片 10MB、附件 20MB（Telegram 渠道 50MB）')
      .addText((t: any) => {
        t.inputEl.type = 'number'
        t
          .setValue(String(this.plugin.data.settings.attachmentMaxMb ?? 20))
          .onChange(async (v: string) => {
            const n = Math.max(1, Math.min(50, Math.round(Number(v) || 20)))
            this.plugin.data.settings.attachmentMaxMb = n
            await this.plugin.saveSettings()
          })
      })

    new Setting(containerEl)
      .setName('附件保留远程完整链接')
      .setDesc('开启（默认）：所有上传的图片/附件在 Obsidian 中保持为完整 https://…/m/{key} 或 https://…/gh/{key} 的 Markdown 链接，直接在线查看，不下载到 assets/。关闭则与旧版一致，下载到本地 assets/ 并用相对路径引用。')
      .addToggle((t: any) =>
        t.setValue(this.plugin.data.settings.keepRemoteMedia !== false).onChange(async (v: boolean) => {
          this.plugin.data.settings.keepRemoteMedia = v
          await this.plugin.saveSettings()
        }),
      )

    new Setting(containerEl)
      .setName('连接测试')
      .setDesc('验证地址与令牌，并显示当前账号与令牌权限')
      .addButton((b: any) =>
        b.setButtonText('测试连接').onClick(async () => {
          try {
            const me = await this.plugin.getClient().getMe()
            new Notice(`连接成功：${me.user?.email || me.user?.id}（${(me.token?.scopes || []).join(', ')}）`)
          } catch (e) {
            new Notice(`连接失败：${e instanceof Error ? e.message : String(e)}`)
          }
        }),
      )

    const info = containerEl.createEl('div', { cls: 'inkwell-settings-note' })
    info.setText(
      '关联规则：每篇已关联笔记的 frontmatter 会写入稳定 `inkwell_id`（Obsidian 移动文件/文件夹、改名都会保留），变更校验使用 SHA-256 内容指纹。启动/手动同步时会对账：按 inkwell_id 找回离线移动/改名的文件并同步新路径，不产生副本；没有 ID 的旧文件按「文件夹/标题.md」兜底，并用唯一 SHA-256 指纹尝试找回。' +
        '首次接入已有 vault 时，同路径未关联文件会直接关联并补写 ID，以本地内容为基线、不覆盖、不批量回写；本地独有笔记用「上传本地未同步笔记到 Inkwell」。' +
        '同一 vault 不要同时启用两套同步工具。冲突优先自动合并；无法合并会生成「冲突副本」并保留 Inkwell 版本，绝不丢数据。' +
        '自适应同步：空闲时自动延长轮询至最多 5 分钟，默认模式下不拉取附件目录、版本历史仅当前笔记版本变化后刷新。',
    )
  }

  hide() {
    this.plugin.setSettingsStatusEl(null)
  }
}
