/* Lightweight /api/v1 client for Obsidian (uses injected requester; no Node APIs). */
import type { TaskDetail, TaskGroup, TaskItem, TaskList, TaskTag } from '../../shared/task-types'
import type { VersionDiffSummary, VersionTimeline } from '../../shared/types'
import type { SyncCapabilities } from '../../shared/sync-protocol'
export type { VersionDiffSummary, VersionTimeline, SyncCapabilities }

export interface RawResponse {
  status: number
  text: string
  arrayBuffer: ArrayBuffer
}

export type Requester = (opts: {
  url: string
  method: string
  headers?: Record<string, string>
  body?: string | ArrayBuffer
}) => Promise<RawResponse>

export class ApiError extends Error {
  status: number
  code: string
  details?: Record<string, unknown>
  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export interface RemoteNotePayload {
  id: string
  title: string
  folder: string
  tags: string[]
  aliases: string[]
  extra: Record<string, unknown>
  body: string
  version: number
  updatedAt: number
  createdAt: number
  deletedAt: number | null
}

export interface VersionInfo {
  id: string
  noteId: string
  version: number
  author: string
  size: number
  pinned: boolean
  message?: string
  createdAt: number
}

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE'

export interface TaskPayload {
  title?: string
  notes?: string
  status?: string
  priority?: number
  listId?: string | null
  noteId?: string | null
  parentId?: string | null
  dueDate?: string | null
  dueAt?: number | null
  startDate?: string | null
  remindAt?: number | null
  repeatMode?: string
  rrule?: string | null
  repeatFrom?: string
  seriesId?: string | null
  reviewStage?: number
  sortOrder?: number
  tagIds?: string[]
  tagNames?: string[]
}

export interface RemoteTasksBootstrap {
  tasks: TaskItem[]
  lists: TaskList[]
  groups: TaskGroup[]
  tags: TaskTag[]
}

export class InkwellClient {
  base: string
  token: string
  request: (o: Parameters<Requester>[0]) => Promise<RawResponse>
  origin: string

  constructor(serverUrl: string, token: string, requester: Requester) {
    let raw = String(serverUrl || '').trim().replace(/\/+$/, '')
    if (!raw) raw = 'https://inkwell.ydxu.workers.dev'
    if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`
    this.origin = raw.replace(/\/api\/v1$/i, '')
    this.base = `${this.origin}/api/v1`
    this.token = String(token || '').trim()
    this.request = requester
  }

  async call(
    method: HttpMethod,
    path: string,
    opts: { json?: unknown; rawBody?: string | ArrayBuffer; contentType?: string; binary?: boolean } = {},
  ): Promise<{ status: number; text: string; arrayBuffer: ArrayBuffer; data: any }> {
    const headers: Record<string, string> = {}
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`
    let body: string | ArrayBuffer | undefined
    if (opts.json !== undefined) {
      body = JSON.stringify(opts.json)
      headers['Content-Type'] = 'application/json'
    } else if (opts.rawBody !== undefined) {
      body = opts.rawBody
      if (opts.contentType) headers['Content-Type'] = opts.contentType
    }
    let res: RawResponse | null = null
    for (let attempt = 0; ; attempt++) {
      try {
        res = await this.request({ url: `${this.base}${path}`, method, headers, body })
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e)
        throw new ApiError(0, 'NETWORK_ERROR', `无法连接 Inkwell（${method} ${path.split('?')[0]}）：${msg}`)
      }
      // Server write limit is 60/min per token: wait out the window instead of failing the batch.
      // 429 is produced before the handler runs, so retrying non-idempotent POSTs is safe here.
      if (res.status !== 429 || attempt >= 5) break
      const waitMs = Math.min(45_000, 10_000 * (attempt + 1))
      await new Promise((resolve) => setTimeout(resolve, waitMs))
    }
    if (!res) throw new ApiError(0, 'NETWORK_ERROR', `无法连接 Inkwell（${method} ${path.split('?')[0]}）`)
    const text = res.text || ''
    let data: any = null
    if (text && !opts.binary) {
      try {
        data = JSON.parse(text)
      } catch {
        data = null
      }
    }
    if (res.status < 200 || res.status >= 300) {
      const err = data && typeof data === 'object' ? data.error || data : null
      const code = err && typeof err === 'object' && err.code ? String(err.code) : `HTTP_${res.status}`
      const message = err && typeof err === 'object' && err.message ? String(err.message) : text.slice(0, 200) || `HTTP ${res.status}`
      const details = err && typeof err === 'object' && err.details && typeof err.details === 'object' ? err.details : err && typeof err === 'object' ? err : undefined
      throw new ApiError(res.status, code, message, details as Record<string, unknown> | undefined)
    }
    return { status: res.status, text, arrayBuffer: res.arrayBuffer, data }
  }

  async getMe() {
    const r = await this.call('GET', '/me')
    return r.data
  }

  async getSyncCapabilities(clientVersion: string, protocol: number) {
    const q = new URLSearchParams({ clientVersion: String(clientVersion), clientProtocol: String(protocol) })
    const r = await this.call('GET', `/sync/capabilities?${q.toString()}`)
    return r.data as SyncCapabilities
  }

  async syncChanges(params: { since: number; cursor?: string; limit?: number; includeBody?: boolean }) {
    const q = new URLSearchParams()
    q.set('since', String(params.since || 0))
    if (params.cursor) q.set('cursor', params.cursor)
    q.set('limit', String(params.limit || 100))
    q.set('includeBody', params.includeBody === false ? '0' : '1')
    const r = await this.call('GET', `/sync/changes?${q.toString()}`)
    return r.data as {
      changes: RemoteNotePayload[]
      tombstones: { id: string; deletedAt: number }[]
      nextCursor: string | null
      nextSince: number
      serverTime: number
    }
  }

  async getNote(id: string) {
    const r = await this.call('GET', `/notes/${encodeURIComponent(id)}`)
    return r.data.note as RemoteNotePayload
  }

  async createNote(payload: {
    title: string
    body: string
    folder?: string
    tags?: string[]
    aliases?: string[]
    extra?: Record<string, unknown>
    author?: string
    message?: string
  }) {
    const r = await this.call('POST', '/notes', { json: payload })
    return r.data.note as RemoteNotePayload
  }

  async patchNote(
    id: string,
    payload: {
      title?: string
      body?: string
      folder?: string
      tags?: string[]
      aliases?: string[]
      extra?: Record<string, unknown>
      author?: string
      message?: string
      baseVersion?: number
    },
  ) {
    const r = await this.call('PATCH', `/notes/${encodeURIComponent(id)}`, {
      json: { ...payload, ...(payload.baseVersion !== undefined ? { baseVersion: payload.baseVersion } : {}) },
    })
    return r.data.note as RemoteNotePayload
  }

  async deleteNote(id: string) {
    await this.call('DELETE', `/notes/${encodeURIComponent(id)}`)
  }

  async restoreNote(id: string) {
    const r = await this.call('POST', `/notes/${encodeURIComponent(id)}/restore`, { json: {} })
    return r.data.note as RemoteNotePayload
  }

  async listVersions(noteId: string) {
    const r = await this.call('GET', `/notes/${encodeURIComponent(noteId)}/versions`)
    return (r.data.versions || []) as VersionInfo[]
  }

  async getVersionTimeline(noteId: string, limit = 15) {
    const r = await this.call('GET', `/notes/${encodeURIComponent(noteId)}/version-timeline?limit=${Math.max(1, Math.min(30, Math.floor(limit)))}`)
    return r.data as VersionTimeline
  }

  async getVersion(noteId: string, version: number) {
    const r = await this.call('GET', `/notes/${encodeURIComponent(noteId)}/versions/${version}`)
    return r.data as { version: number; body: string; frontmatter: Record<string, unknown> }
  }

  async createVersion(noteId: string, payload: { message?: string; pinned?: boolean }) {
    const r = await this.call('POST', `/notes/${encodeURIComponent(noteId)}/versions`, { json: payload })
    return r.data.version as VersionInfo
  }

  async pinVersion(noteId: string, version: number, pinned: boolean) {
    await this.call('POST', `/notes/${encodeURIComponent(noteId)}/versions/${version}/pin`, { json: { pinned } })
  }

  async restoreVersion(noteId: string, version: number) {
    const r = await this.call('POST', `/notes/${encodeURIComponent(noteId)}/versions/${version}/restore`, { json: {} })
    return r.data.note as RemoteNotePayload
  }

  async listMedia(limit = 200, cursorOrOffset: number | { offset?: number; cursor?: string } = 0) {
    const q = new URLSearchParams({ limit: String(limit) })
    if (typeof cursorOrOffset === 'number') {
      if (cursorOrOffset) q.set('offset', String(cursorOrOffset))
    } else if (cursorOrOffset && cursorOrOffset.cursor) {
      q.set('cursor', cursorOrOffset.cursor)
    } else if (cursorOrOffset && cursorOrOffset.offset) {
      q.set('offset', String(cursorOrOffset.offset))
    }
    const r = await this.call('GET', `/media?${q.toString()}`)
    return r.data as {
      items: { id: string; key: string; provider: string; url: string; filename: string; mime: string; size: number; hash: string; createdAt: number }[]
      hasMore: boolean
      nextCursor: string | null
    }
  }

  async download(relOrAbsUrl: string): Promise<ArrayBuffer> {
    const url = /^https?:\/\//i.test(relOrAbsUrl) ? relOrAbsUrl : `${this.origin}${relOrAbsUrl.startsWith('/') ? '' : '/'}${relOrAbsUrl}`
    const headers: Record<string, string> = {}
    if (url.startsWith(this.origin + '/api/')) headers['Authorization'] = `Bearer ${this.token}`
    const res = await this.request({ url, method: 'GET', headers })
    if (res.status < 200 || res.status >= 300) throw new ApiError(res.status, `HTTP_${res.status}`, `下载失败：${url}`)
    return res.arrayBuffer
  }

  async uploadMedia(bytes: ArrayBuffer, filename: string, mime: string) {
    const boundary = `----inkwell${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`
    const enc = new TextEncoder()
    const safeFn = filename.replace(/["\r\n]/g, '_')
    const head = enc.encode(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${safeFn}"\r\nContent-Type: ${mime || 'application/octet-stream'}\r\n\r\n`,
    )
    // mode=auto: server routes images via the user's default image provider and other files
    // via the attachment provider, returning the final URL used in note bodies.
    const tail = enc.encode(
      `\r\n--${boundary}\r\nContent-Disposition: form-data; name="mode"\r\n\r\nauto\r\n--${boundary}--\r\n`,
    )
    const bodyBytes = new Uint8Array(head.byteLength + bytes.byteLength + tail.byteLength)
    bodyBytes.set(head, 0)
    bodyBytes.set(new Uint8Array(bytes), head.byteLength)
    bodyBytes.set(tail, head.byteLength + bytes.byteLength)
    const r = await this.call('POST', '/media?mode=auto', {
      rawBody: bodyBytes.buffer,
      contentType: `multipart/form-data; boundary=${boundary}`,
    })
    return r.data as {
      media: { key: string; url: string; filename: string; mime: string; size: number; provider: string }
      deduped: boolean
      fallback?: boolean
      warning?: string
      kind?: string
      imageFallback?: boolean
      imageError?: string
    }
  }

  /* ---------------- remote tasks ---------------- */

  async getTasksBootstrap() {
    const r = await this.call('GET', '/tasks/bootstrap')
    return r.data as RemoteTasksBootstrap
  }

  async listTaskTrash() {
    const r = await this.call('GET', '/tasks/trash')
    return (r.data.tasks || []) as TaskItem[]
  }

  async createTask(payload: TaskPayload) {
    const r = await this.call('POST', '/tasks', { json: payload })
    return r.data.task as TaskDetail
  }

  async updateTask(id: string, payload: TaskPayload) {
    const r = await this.call('PATCH', `/tasks/${encodeURIComponent(id)}`, { json: payload })
    return r.data.task as TaskDetail
  }

  async deleteTask(id: string, purge = false) {
    await this.call('DELETE', `/tasks/${encodeURIComponent(id)}${purge ? '?purge=1' : ''}`)
  }

  async restoreTask(id: string) {
    const r = await this.call('POST', `/tasks/${encodeURIComponent(id)}/restore`, { json: {} })
    return r.data.task as TaskDetail
  }

  async completeTask(id: string, completed = true, today?: string) {
    const r = await this.call('POST', `/tasks/${encodeURIComponent(id)}/complete`, {
      json: { completed, ...(today ? { today } : {}) },
    })
    return r.data as { task: TaskDetail; next?: TaskDetail | null; removedNextId?: string | null }
  }

  async reviewTask(id: string, result: 'remember' | 'forgot', today?: string) {
    const r = await this.call('POST', `/tasks/${encodeURIComponent(id)}/review`, {
      json: { result, ...(today ? { today } : {}) },
    })
    return r.data.task as TaskDetail
  }
}
