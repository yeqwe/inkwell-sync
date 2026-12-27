import { diffArrays } from 'diff'
import { buildFile, parseFile, asStringArray } from '../../shared/frontmatter'

export const MANAGED_KEYS = ['title', 'tags', 'aliases', 'folder', 'created', 'updated', 'inkwell_id']

export interface RemoteNote {
  id: string
  title: string
  folder: string
  tags: string[]
  aliases: string[]
  body?: string
  extra?: Record<string, unknown>
  version: number
  updatedAt: number
  createdAt: number
  deletedAt: number | null
}

export interface LocalNoteFile {
  title: string
  folder: string
  tags: string[]
  aliases: string[]
  extra: Record<string, unknown>
  body: string
  inkwellId: string | null
}

export function normBody(s: string | undefined | null): string {
  return String(s ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\s+$/, '')
}

/** Legacy 32-bit FNV fingerprint kept only to migrate old plugin state. */
export function legacyHashText(s: string): string {
  let h = 0x811c9dc5
  const str = String(s ?? '')
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0') + ':' + str.length.toString(16)
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

function rotr32(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n))
}

/** Synchronous SHA-256 over UTF-8 bytes (works in Obsidian desktop/mobile and Node tests). */
export function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(String(input ?? ''))
  const bitLen = bytes.length * 8
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64
  const buf = new Uint8Array(paddedLen)
  buf.set(bytes)
  buf[bytes.length] = 0x80
  const view = new DataView(buf.buffer)
  const highBits = Math.floor(bitLen / 0x100000000)
  const lowBits = bitLen >>> 0
  view.setUint32(paddedLen - 8, highBits, false)
  view.setUint32(paddedLen - 4, lowBits, false)
  let h0 = 0x6a09e667
  let h1 = 0xbb67ae85
  let h2 = 0x3c6ef372
  let h3 = 0xa54ff53a
  let h4 = 0x510e527f
  let h5 = 0x9b05688c
  let h6 = 0x1f83d9ab
  let h7 = 0x5be0cd19
  const w = new Uint32Array(64)
  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false)
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15]
      const y = w[i - 2]
      const s0 = rotr32(x, 7) ^ rotr32(x, 18) ^ (x >>> 3)
      const s1 = rotr32(y, 17) ^ rotr32(y, 19) ^ (y >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let a = h0
    let b = h1
    let c = h2
    let d = h3
    let e = h4
    let f = h5
    let g = h6
    let h = h7
    for (let i = 0; i < 64; i++) {
      const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25)
      const ch = (e & f) ^ (~e & g)
      const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0
      const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const t2 = (S0 + maj) >>> 0
      h = g
      g = f
      f = e
      e = (d + t1) >>> 0
      d = c
      c = b
      b = a
      a = (t1 + t2) >>> 0
    }
    h0 = (h0 + a) >>> 0
    h1 = (h1 + b) >>> 0
    h2 = (h2 + c) >>> 0
    h3 = (h3 + d) >>> 0
    h4 = (h4 + e) >>> 0
    h5 = (h5 + f) >>> 0
    h6 = (h6 + g) >>> 0
    h7 = (h7 + h) >>> 0
  }
  let out = ''
  for (const x of [h0, h1, h2, h3, h4, h5, h6, h7]) out += x.toString(16).padStart(8, '0')
  return out
}

/** Content fingerprint: `sha256:<64 hex>`. Collision-free for practical purposes; used for change detection and recovery fallback. */
export function hashText(s: string): string {
  return 'sha256:' + sha256Hex(String(s ?? ''))
}

export function isSha256Hash(h: string | null | undefined): boolean {
  return typeof h === 'string' && /^sha256:[0-9a-f]{64}$/.test(h)
}

/** Lowercase + NFC normalization used only for path comparison (pure case changes stay recoverable). */
export function pathKey(path: string): string {
  return String(path || '')
    .normalize('NFC')
    .toLowerCase()
}

/** Insert/update `inkwell_id` in a markdown file's frontmatter without touching body or other fields. */
export function stampInkwellId(raw: string, id: string): string {
  const cleanId = String(id || '').trim()
  if (!cleanId) return raw
  const src = String(raw ?? '')
  const bom = src.startsWith('\uFEFF') ? '\uFEFF' : ''
  const text = bom ? src.slice(1) : src
  // Always quote: note ids can look like YAML numbers/booleans/null (e.g. 6254e78199 -> null).
  const val = JSON.stringify(cleanId)
  const open = /^---(\r?\n)/.exec(text)
  if (open) {
    const nl = open[1]
    const rest = text.slice(open[0].length)
    const close = /^---[ \t]*(?:\r?\n|$)/m.exec(rest)
    if (close) {
      let fmText = rest.slice(0, close.index)
      if (fmText.endsWith('\r\n')) fmText = fmText.slice(0, -2)
      else if (fmText.endsWith('\n')) fmText = fmText.slice(0, -1)
      const tail = rest.slice(close.index + close[0].length)
      const re = /^inkwell_id[ \t]*:[^\r\n]*/m
      let nextFm: string
      if (re.test(fmText)) {
        nextFm = fmText.replace(re, `inkwell_id: ${val}`)
      } else {
        nextFm = fmText ? `${fmText}${nl}inkwell_id: ${val}` : `inkwell_id: ${val}`
      }
      if (nextFm === fmText) return src
      return `${bom}---${nl}${nextFm}${nextFm ? nl : ''}---${nl}${tail}`
    }
  }
  // No frontmatter yet: prepend a minimal block. Leading whitespace is trimmed so that
  // parseLocalNote(stamped).body stays identical to parseLocalNote(original).body
  // (the frontmatter parser drops only one newline, the plain parser used trimStart).
  return `${bom}---\ninkwell_id: ${val}\n---\n\n${text.replace(/^\s+/, '')}`
}

export function safeName(title: string, fallback = '未命名笔记'): string {
  const s = String(title || '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
  return s || fallback
}

export function normFolder(folder: string): string {
  return String(folder || '')
    .split('/')
    .map((s) => s.trim())
    .filter((s) => s && s !== '.' && s !== '..')
    .join('/')
    .slice(0, 200)
}

export function posixDirname(p: string): string {
  const i = p.lastIndexOf('/')
  return i >= 0 ? p.slice(0, i) : ''
}

export function posixBasename(p: string): string {
  const i = p.lastIndexOf('/')
  return i >= 0 ? p.slice(i + 1) : p
}

export function stripMd(name: string): string {
  return name.replace(/\.md$/i, '')
}

/** Compute standard vault path for a note (matches server export naming). */
export function planNotePath(folder: string, title: string, noteId: string, isTaken: (p: string) => boolean): string {
  const f = normFolder(folder)
  const prefix = f ? `${f}/` : ''
  const base = `${prefix}${safeName(title)}.md`
  if (!isTaken(base)) return base
  let candidate = `${prefix}${safeName(title)}-${noteId.slice(-4)}.md`
  if (!isTaken(candidate)) return candidate
  let k = 2
  while (isTaken(candidate)) {
    candidate = `${prefix}${safeName(title)}-${noteId.slice(-4)}-${k++}.md`
    if (k > 500) break
  }
  return candidate
}

/** Relative path from one file to another inside the vault (posix, no leading ./). */
export function relativeVaultPath(fromFile: string, toPath: string): string {
  const fromDir = posixDirname(fromFile)
  const fromParts = fromDir ? fromDir.split('/') : []
  const toParts = toPath.split('/')
  let i = 0
  while (i < fromParts.length && i < toParts.length - 1 && fromParts[i] === toParts[i]) i++
  const ups = fromParts.length - i
  const rest = toParts.slice(i).join('/')
  return (ups ? '../'.repeat(ups) : '') + rest
}

export function extraFromFrontmatter(fm: Record<string, unknown> | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (!fm || typeof fm !== 'object') return out
  for (const [k, v] of Object.entries(fm)) {
    if (MANAGED_KEYS.includes(k) || v === undefined) continue
    out[k] = v
  }
  return out
}

/** Build Obsidian-facing markdown file text from a note (server note or local push payload). */
export function renderNoteFile(note: {
  id?: string
  title: string
  folder: string
  tags?: string[]
  aliases?: string[]
  extra?: Record<string, unknown>
  body?: string
  createdAt?: number
  updatedAt?: number
}): string {
  return buildFile(normBody(note.body), {
    title: note.title,
    inkwellId: note.id,
    tags: note.tags || [],
    aliases: note.aliases || [],
    folder: normFolder(note.folder || ''),
    created: note.createdAt ? new Date(note.createdAt).toISOString() : undefined,
    updated: note.updatedAt ? new Date(note.updatedAt).toISOString() : undefined,
    extra: note.extra || {},
  })
}

/** Parse an Obsidian markdown file; title/folder come from the path (authoritative for local edits). */
export function parseLocalNote(raw: string, path: string): LocalNoteFile {
  const { frontmatter: fm, body } = parseFile(raw)
  const rawId = (fm as Record<string, unknown>).inkwell_id
  return {
    title: stripMd(posixBasename(path)) || '未命名笔记',
    folder: normFolder(posixDirname(path)),
    tags: asStringArray(fm.tags),
    aliases: asStringArray(fm.aliases),
    extra: extraFromFrontmatter(fm as Record<string, unknown>),
    body: normBody(body),
    inkwellId:
      typeof rawId === 'string' && rawId.trim()
        ? rawId.trim()
        : typeof rawId === 'number' && Number.isFinite(rawId)
          ? String(rawId)
          : null,
  }
}

/* ---------------- media link rewriting ---------------- */

const MEDIA_RE = /(?:\/(?:m|gh)\/)([A-Za-z0-9_-]+)/g

export function listMediaKeys(body: string): string[] {
  const keys = new Set<string>()
  let m: RegExpExecArray | null
  MEDIA_RE.lastIndex = 0
  while ((m = MEDIA_RE.exec(body))) keys.add(m[1])
  return [...keys]
}

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif'])

export function isImageFile(nameOrPath: string, mime?: string): boolean {
  const m = (mime || '').toLowerCase()
  if (m.startsWith('image/')) return true
  const n = String(nameOrPath || '').toLowerCase()
  const i = n.lastIndexOf('.')
  return i >= 0 && IMAGE_EXTS.has(n.slice(i + 1))
}

/** Percent-encode only characters that would break a Markdown link destination. */
export function encodeMdPath(p: string): string {
  return String(p || '')
    .split('/')
    .map((seg) => seg.replace(/[ ()<>#?]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`))
    .join('/')
}

function decodeSafe(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/** Normalize a vault-relative POSIX path (resolves `.` / `..`, drops empty segments). */
export function normPosixPath(p: string): string {
  const out: string[] = []
  for (const seg of String(p || '').replace(/\\/g, '/').split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      if (out.length) out.pop()
      continue
    }
    out.push(seg)
  }
  return out.join('/')
}

/** Strip angle brackets / markdown titles / `#fragment` and decode percent-encoding for a local attachment target. */
export function cleanAttachmentTarget(target: string): string {
  let t = String(target || '').trim()
  if (!t) return ''
  if (t.startsWith('<') && /(^|[^\\])>$/.test(t)) t = t.slice(1, -1).trim()
  // Drop an optional markdown title: ![alt](path "title")
  const titleM = /^(\S+)\s+(?:"[^"]*"|'[^']*'|\([^)]*\))$/.exec(t)
  if (titleM) t = titleM[1]
  t = t.replace(/\\/g, '/')
  const hash = t.indexOf('#')
  if (hash >= 0) t = t.slice(0, hash)
  t = t.trim()
  if (!t) return ''
  return decodeSafe(t)
}

export interface AttachmentRef {
  start: number
  end: number
  form: 'wiki-embed' | 'wiki-link' | 'md-image' | 'md-link'
  /** Wiki: text before `|`; Markdown: destination (inside parentheses, title stripped). */
  target: string
  /** Wiki alias (after `|`); Markdown alt/label text. */
  alias: string
}

function fencedRanges(body: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = []
  let lineStart = 0
  let fence: { ch: string; len: number; start: number } | null = null
  while (lineStart <= body.length) {
    let nl = body.indexOf('\n', lineStart)
    if (nl < 0) nl = body.length
    const line = body.slice(lineStart, nl)
    const m = /^\s{0,3}(`{3,}|~{3,})/.exec(line)
    if (fence) {
      if (m && m[1][0] === fence.ch && m[1].length >= fence.len) {
        ranges.push([fence.start, nl])
        fence = null
      }
    } else if (m) {
      fence = { ch: m[1][0], len: m[1].length, start: lineStart }
    }
    if (nl === body.length) break
    lineStart = nl + 1
  }
  if (fence) ranges.push([fence.start, body.length])
  return ranges
}

/** Ranges of fenced code blocks and inline code spans (links inside them are not rendered). */
function codeRanges(body: string): Array<[number, number]> {
  const ranges = fencedRanges(body)
  const inFence = (i: number) => ranges.some(([a, b]) => i >= a && i < b)
  let i = 0
  while (i < body.length) {
    if (body[i] === '`' && !inFence(i)) {
      let j = i
      while (j < body.length && body[j] === '`' && !inFence(j)) j++
      const ticks = j - i
      // Inline code cannot span a blank line; search until the current line ends.
      let lineEnd = body.indexOf('\n', j)
      if (lineEnd < 0) lineEnd = body.length
      let k = j
      let closeStart = -1
      while (k < lineEnd) {
        if (body[k] === '`') {
          let e = k
          while (e < lineEnd && body[e] === '`') e++
          if (e - k === ticks) {
            closeStart = k
            break
          }
          k = e
          continue
        }
        k++
      }
      if (closeStart >= 0) {
        ranges.push([i, closeStart + ticks])
        i = closeStart + ticks
        continue
      }
      i = j
      continue
    }
    if (inFence(i)) {
      const r = ranges.find(([a, b]) => i >= a && i < b)
      i = r ? r[1] : i + 1
      continue
    }
    i++
  }
  return ranges
}

const ATTACH_RE = /!\[\[([^\]\n]+)\]\]|\[\[([^\]\n]+)\]\]|!\[([^\[\]\n]*)\]\(([^)\n]+)\)|\[([^[\]\n]*)\]\(([^)\n]+)\)/g

/** Find Obsidian wiki embeds/links and Markdown image/attachment links that may point to local vault files. */
export function findAttachmentRefs(body: string): AttachmentRef[] {
  const src = String(body || '')
  if (!src) return []
  const codes = codeRanges(src)
  const inCode = (i: number) => codes.some(([a, b]) => i >= a && i < b)
  const out: AttachmentRef[] = []
  ATTACH_RE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = ATTACH_RE.exec(src))) {
    const start = m.index
    if (inCode(start)) continue
    const end = start + m[0].length
    if (m[1] !== undefined) {
      const inner = m[1]
      const pipe = inner.indexOf('|')
      const target = (pipe >= 0 ? inner.slice(0, pipe) : inner).trim()
      const alias = pipe >= 0 ? inner.slice(pipe + 1).trim() : ''
      if (target) out.push({ start, end, form: 'wiki-embed', target, alias })
    } else if (m[2] !== undefined) {
      const inner = m[2]
      const pipe = inner.indexOf('|')
      const target = (pipe >= 0 ? inner.slice(0, pipe) : inner).trim()
      const alias = pipe >= 0 ? inner.slice(pipe + 1).trim() : ''
      if (target) out.push({ start, end, form: 'wiki-link', target, alias })
    } else if (m[3] !== undefined) {
      const target = cleanAttachmentTarget(m[4] || '')
      if (target) out.push({ start, end, form: 'md-image', target, alias: m[3] || '' })
    } else if (m[5] !== undefined) {
      const target = cleanAttachmentTarget(m[6] || '')
      if (target) out.push({ start, end, form: 'md-link', target, alias: m[5] || '' })
    }
  }
  return out
}

export interface MediaRefEntry {
  path: string
  /** Final URL used in note bodies: external image-host URL or `/m/<key>` / `/gh/<key>`. Defaults to `/m/<key>`. */
  url?: string
  filename?: string
  mime?: string
  /** Storage provider (`local`, `github`, `telegram`, `s3`, …) when known. */
  provider?: string
}

interface IndexedMedia {
  key: string
  entry: MediaRefEntry
}

interface MediaIndex {
  entries: IndexedMedia[]
  byPath: Map<string, IndexedMedia>
  byBase: Map<string, IndexedMedia[]>
}

function buildMediaIndex(mediaByKey: Record<string, MediaRefEntry>): MediaIndex {
  const entries: IndexedMedia[] = []
  for (const [key, v] of Object.entries(mediaByKey || {})) {
    if (!v || !v.path) continue
    entries.push({ key, entry: v })
  }
  // Longest paths first so nested/similar names resolve deterministically.
  entries.sort((a, b) => b.entry.path.length - a.entry.path.length)
  const byPath = new Map<string, IndexedMedia>()
  const byBase = new Map<string, IndexedMedia[]>()
  for (const it of entries) {
    const pk = pathKey(it.entry.path)
    if (!byPath.has(pk)) byPath.set(pk, it)
    const base = pathKey(posixBasename(it.entry.path))
    const arr = byBase.get(base) || []
    arr.push(it)
    byBase.set(base, arr)
  }
  return { entries, byPath, byBase }
}

function isExternalTarget(t: string): boolean {
  return /^(https?:|data:|mailto:|file:|obsidian:|\/\/)/i.test(t) || t.startsWith('/m/') || t.startsWith('/gh/')
}

function resolveMediaRef(target: string, notePath: string, index: MediaIndex): IndexedMedia | null {
  const cleaned = cleanAttachmentTarget(target)
  if (!cleaned || isExternalTarget(cleaned)) return null
  const t = cleaned.replace(/^\/+/, '')
  if (!t) return null
  const noteDir = posixDirname(notePath)
  const cands: string[] = []
  if (t.startsWith('./') || t.startsWith('../')) {
    cands.push(normPosixPath(noteDir ? `${noteDir}/${t}` : t))
  } else {
    cands.push(normPosixPath(t))
    if (noteDir) cands.push(normPosixPath(`${noteDir}/${t}`))
  }
  for (const c of cands) {
    const hit = index.byPath.get(pathKey(c))
    if (hit) return hit
  }
  // Wiki-ish resolution: vault path suffix, then unique basename (prefer same folder).
  const tk = pathKey(t)
  const suffix = '/' + tk
  const bySuffix: IndexedMedia[] = []
  for (const it of index.entries) {
    const pk = pathKey(it.entry.path)
    if (pk === tk || pk.endsWith(suffix)) bySuffix.push(it)
  }
  if (bySuffix.length === 1) return bySuffix[0]
  if (bySuffix.length > 1) {
    const sibling = bySuffix.find((it) => pathKey(posixDirname(it.entry.path)) === pathKey(noteDir))
    if (sibling) return sibling
    return null
  }
  if (!t.includes('/')) {
    const arr = index.byBase.get(tk) || []
    if (arr.length === 1) return arr[0]
    const sibling = arr.find((it) => pathKey(posixDirname(it.entry.path)) === pathKey(noteDir))
    if (sibling) return sibling
  }
  return null
}

function stripMdLabel(s: string): string {
  return String(s || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function remoteUrlOf(hit: IndexedMedia): string {
  if (hit.entry.url) return hit.entry.url
  return hit.entry.provider === 'github' ? `/gh/${hit.key}` : `/m/${hit.key}`
}

function formatRemoteRef(ref: AttachmentRef, hit: IndexedMedia): string {
  const entry = hit.entry
  const url = remoteUrlOf(hit)
  const name = entry.filename || posixBasename(entry.path)
  const image = isImageFile(name, entry.mime)
  const alias = (ref.alias || '').trim()
  const aliasIsWidth = /^\d+(?:x\d+)?$/i.test(alias)
  if (ref.form === 'md-link') {
    const label = stripMdLabel(alias) || stripMdLabel(name)
    return `[${label}](${url})`
  }
  if (ref.form === 'md-image') {
    const alt = stripMdLabel(alias)
    if (image) return `![${alt}](${url})`
    return `[${alt || stripMdLabel(name)}](${url})`
  }
  if (ref.form === 'wiki-embed') {
    if (image) {
      const alt = alias && !aliasIsWidth ? stripMdLabel(alias) : stripMdLabel(name.replace(/\.[^.]+$/, ''))
      return `![${alt}](${url})`
    }
    const label = alias && !aliasIsWidth ? stripMdLabel(alias) : stripMdLabel(name)
    return `[${label}](${url})`
  }
  const label = alias && !aliasIsWidth ? stripMdLabel(alias) : stripMdLabel(name)
  return `[${label}](${url})`
}

/**
 * Rewrite local attachment references (`![[x.png]]`, `![[x.png|300]]`, `![alt](rel/path.png)`,
 * `[name](rel/report.pdf)`) into canonical Markdown pointing at the remote URL (full `https://…`
 * media URL, `/m/<key>` or `/gh/<key>`). References that already are remote URLs are left untouched.
 * Matching is by resolved vault path (relative to note, vault-relative, suffix, unique basename).
 */
export function rewriteMediaToRemote(
  body: string,
  mediaPathByKey: Record<string, MediaRefEntry>,
  notePath: string,
): string {
  const src = String(body || '')
  const refs = findAttachmentRefs(src)
  if (!refs.length) return src
  const index = buildMediaIndex(mediaPathByKey)
  if (!index.entries.length) return src
  const pieces: string[] = []
  let last = 0
  for (const ref of refs) {
    const hit = resolveMediaRef(ref.target, notePath, index)
    if (!hit) continue
    pieces.push(src.slice(last, ref.start), formatRemoteRef(ref, hit))
    last = ref.end
  }
  if (!pieces.length) return src
  pieces.push(src.slice(last))
  return pieces.join('')
}

export interface MediaLocalizeOpts {
  /** Public origin of the Inkwell server (e.g. https://inkwell.ydxu.workers.dev) */
  serverOrigin?: string
  /** Keep ALL remote media as full-origin Markdown links (default for both Web and Obsidian viewing) */
  keepRemoteMedia?: boolean
  /** Legacy: keep only GitHub media remote (still used when keepRemoteMedia is false) */
  keepGithubRemote?: boolean
  /** Keys known to live on GitHub (from state.media or media metadata) */
  githubKeys?: Iterable<string>
}

function replaceRelativeShortTokens(body: string, replacer: (path: string, key: string) => string): string {
  return body.replace(
    /(^|[^A-Za-z0-9_.:/-])(\/(?:m|gh)\/)([A-Za-z0-9_-]{6,40})(?![A-Za-z0-9_-])/g,
    (whole, pre: string, prefix: string, key: string) => {
      const out = replacer(`${prefix}${key}`, key)
      return out === `${prefix}${key}` ? whole : `${pre}${out}`
    },
  )
}

/**
 * Rewrite remote media links for an Obsidian note file.
 * - `keepRemoteMedia` (default): no downloads/local paths; relative `/m/<key>` `/gh/<key>` are expanded
 *   to full `https://origin/...` Markdown URLs so Obsidian can load them online, while full URLs stay as-is.
 * - otherwise legacy: rewrite to relative local vault paths (with boundary-safe token matching so
 *   full `https://host/m/<key>` links are not corrupted).
 */
export function rewriteMediaToLocal(
  body: string,
  mediaPaths: Map<string, string | { path: string; url?: string; provider?: string }>,
  notePath: string,
  opts?: MediaLocalizeOpts,
): string {
  let out = String(body || '')
  const origin = String(opts?.serverOrigin || '').replace(/\/+$/, '')
  if (opts?.keepRemoteMedia && origin) {
    // Expand every relative short link to a full remote URL; full URLs already work untouched.
    return replaceRelativeShortTokens(out, (path) => `${origin}${path}`)
  }
  const keepGhRemote = !!opts?.keepGithubRemote && !!origin
  const ghKeys = new Set<string>()
  if (keepGhRemote) {
    for (const k of opts?.githubKeys || []) ghKeys.add(String(k))
    for (const [key, v] of mediaPaths) {
      if (typeof v !== 'string' && v && (v.provider === 'github' || (v.url || '').startsWith('/gh/'))) ghKeys.add(key)
    }
  }
  const exactPairs: { token: string; rel: string }[] = []
  const shortPairs = new Map<string, string>()
  for (const [key, v] of mediaPaths) {
    if (keepGhRemote && ghKeys.has(key)) continue
    const path = typeof v === 'string' ? v : v && v.path
    if (!path) continue
    const rel = encodeMdPath(relativeVaultPath(notePath, path))
    shortPairs.set(key, rel)
    if (typeof v !== 'string' && v.url && /^https?:\/\//i.test(v.url)) {
      exactPairs.push({ token: v.url, rel })
    }
    if (origin) {
      const ghOrM = typeof v !== 'string' && v.provider === 'github' ? 'gh' : 'm'
      exactPairs.push({ token: `${origin}/${ghOrM}/${key}`, rel })
    }
  }
  // exact full URLs first (longest first), then relative short tokens with boundary checks
  exactPairs.sort((a, b) => b.token.length - a.token.length)
  for (const p of exactPairs) {
    if (p.token) out = out.split(p.token).join(p.rel)
  }
  out = replaceRelativeShortTokens(out, (path, key) => {
    if (keepGhRemote && ghKeys.has(key)) return path
    return shortPairs.get(key) || path
  })
  if (keepGhRemote) {
    for (const key of ghKeys) {
      const legacy = `/m/${key}`
      if (out.includes(legacy)) out = out.split(legacy).join(`${origin}/gh/${key}`)
    }
    out = out.replace(/(^|[^A-Za-z0-9_.:/-])\/gh\/([A-Za-z0-9_-]{6,40})/g, (_m, pre, key) => `${pre}${origin}/gh/${key}`)
  }
  return out
}

/* ---------------- 3-way line merge ---------------- */

interface Hunk {
  start: number
  end: number
  lines: string[]
}

function hunksBetween(base: string[], variant: string[]): Hunk[] {
  const parts = diffArrays(base, variant)
  const hunks: Hunk[] = []
  let bi = 0
  let cur: Hunk | null = null
  for (const comp of parts as { value: string[]; count: number; added?: boolean; removed?: boolean }[]) {
    if (comp.removed) {
      if (!cur) cur = { start: bi, end: bi, lines: [] }
      bi += comp.count
      cur.end = bi
    } else if (comp.added) {
      if (!cur) cur = { start: bi, end: bi, lines: [] }
      cur.lines.push(...comp.value)
    } else {
      if (cur) {
        hunks.push(cur)
        cur = null
      }
      bi += comp.count
    }
  }
  if (cur) hunks.push(cur)
  return hunks
}

function hunksOverlap(a: Hunk, b: Hunk): boolean {
  const aIns = a.start === a.end
  const bIns = b.start === b.end
  if (aIns && bIns) return a.start === b.start
  if (aIns) return b.start < a.start && a.start < b.end
  if (bIns) return a.start < b.start && b.start < a.end
  return a.start < b.end && b.start < a.end
}

/** Line-based 3-way merge. Returns merged text, or null when changes conflict. */
export function merge3(baseText: string, localText: string, remoteText: string): string | null {
  const base = normBody(baseText).split('\n')
  const local = normBody(localText).split('\n')
  const remote = normBody(remoteText).split('\n')
  if (local.join('\n') === remote.join('\n')) return normBody(localText)
  if (base.join('\n') === local.join('\n')) return normBody(remoteText)
  if (base.join('\n') === remote.join('\n')) return normBody(localText)
  const hl = hunksBetween(base, local)
  const hr = hunksBetween(base, remote)
  for (const a of hl) for (const b of hr) if (hunksOverlap(a, b)) return null
  const all = [...hl.map((h) => ({ ...h, order: 0 })), ...hr.map((h) => ({ ...h, order: 1 }))]
  all.sort((x, y) => x.start - y.start || x.end - y.end || x.order - y.order)
  const out: string[] = []
  let pos = 0
  for (const h of all) {
    if (h.start < pos) return null
    for (let i = pos; i < h.start; i++) out.push(base[i])
    out.push(...h.lines)
    pos = h.end
  }
  for (let i = pos; i < base.length; i++) out.push(base[i])
  return out.join('\n').replace(/\s+$/, '')
}

export function stampText(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}${p(d.getMinutes())}`
}

export function stableJson(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v ?? null)
  if (Array.isArray(v)) return `[${v.map((x) => stableJson(x)).join(',')}]`
  const obj = v as Record<string, unknown>
  return `{${Object.keys(obj)
    .sort()
    .filter((k) => obj[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${stableJson(obj[k])}`)
    .join(',')}}`
}

function metaJson(meta: { title: string; folder: string; tags?: string[]; aliases?: string[]; extra?: Record<string, unknown> }): string {
  return stableJson({
    title: meta.title,
    folder: normFolder(meta.folder || ''),
    tags: [...(meta.tags || [])].sort(),
    aliases: [...(meta.aliases || [])].sort(),
    extra: meta.extra || {},
  })
}

export function metaHashOf(meta: { title: string; folder: string; tags?: string[]; aliases?: string[]; extra?: Record<string, unknown> }): string {
  return hashText(metaJson(meta))
}

/** Legacy FNV meta fingerprint for migrating old mappings without triggering mass pushes. */
export function legacyMetaHashOf(meta: { title: string; folder: string; tags?: string[]; aliases?: string[]; extra?: Record<string, unknown> }): string {
  return legacyHashText(metaJson(meta))
}

export function conflictCopyTitle(title: string, device: string, date = new Date()): string {
  const d = stampText(date)
  const base = `${title} (冲突副本 ${device || '设备'} ${d})`.trim()
  return base.slice(0, 180)
}

export interface DiffRow {
  kind: 'same' | 'add' | 'del'
  text: string
}

/** Line-level unified diff for the Obsidian version comparison modal. */
export function diffLines(before: string, after: string): { rows: DiffRow[]; added: number; removed: number } {
  const a = normBody(before).split('\n')
  const b = normBody(after).split('\n')
  const parts = diffArrays(a, b) as { value: string[]; count: number; added?: boolean; removed?: boolean }[]
  const rows: DiffRow[] = []
  let added = 0
  let removed = 0
  for (const p of parts) {
    if (p.removed) {
      for (const line of p.value) {
        rows.push({ kind: 'del', text: line })
        removed++
      }
    } else if (p.added) {
      for (const line of p.value) {
        rows.push({ kind: 'add', text: line })
        added++
      }
    } else {
      for (const line of p.value) rows.push({ kind: 'same', text: line })
    }
  }
  return { rows, added, removed }
}
