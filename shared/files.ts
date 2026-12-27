import type { ImageHostProvider } from './types'

/** Coarse file categories used for icons, cards and choosing a previewer. */
export type FileKind =
  | 'image'
  | 'pdf'
  | 'docx'
  | 'doc'
  | 'xlsx'
  | 'xls'
  | 'csv'
  | 'pptx'
  | 'ppt'
  | 'text'
  | 'code'
  | 'audio'
  | 'video'
  | 'archive'
  | 'other'

export const FILE_KIND_LABELS: Record<FileKind, string> = {
  image: '图片',
  pdf: 'PDF 文档',
  docx: 'Word 文档',
  doc: 'Word 文档 · 旧版',
  xlsx: 'Excel 表格',
  xls: 'Excel 表格 · 旧版',
  csv: 'CSV 表格',
  pptx: 'PPT 演示文稿',
  ppt: 'PPT 演示文稿 · 旧版',
  text: '文本',
  code: '代码',
  audio: '音频',
  video: '视频',
  archive: '压缩包',
  other: '文件',
}

const KIND_EXT: Record<FileKind, string[]> = {
  image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'bmp', 'ico'],
  pdf: ['pdf'],
  docx: ['docx'],
  doc: ['doc'],
  xlsx: ['xlsx'],
  xls: ['xls'],
  csv: ['csv'],
  pptx: ['pptx'],
  ppt: ['ppt'],
  text: ['txt', 'md', 'markdown', 'log', 'rst', 'text'],
  code: [
    'json', 'yaml', 'yml', 'toml', 'ini', 'xml', 'html', 'htm', 'css', 'scss', 'less', 'js', 'mjs', 'cjs', 'jsx', 'ts',
    'tsx', 'py', 'rb', 'go', 'rs', 'java', 'kt', 'kts', 'c', 'h', 'cpp', 'cc', 'hpp', 'cs', 'php', 'sh', 'bash', 'zsh',
    'sql', 'swift', 'dart', 'vue', 'svelte', 'graphql', 'gql', 'proto', 'lua', 'r', 'pl', 'scala', 'gradle', 'tex', 'env',
  ],
  audio: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'weba', 'opus'],
  video: ['mp4', 'webm', 'mov', 'm4v', 'ogv', 'mkv'],
  archive: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz'],
  other: [],
}

const EXT_TO_KIND = new Map<string, FileKind>()
for (const [kind, exts] of Object.entries(KIND_EXT) as [FileKind, string[]][]) {
  for (const e of exts) EXT_TO_KIND.set(e, kind)
}

/** Safe MIME table for uploaded files. Active types (html/js/svg text) are served as plain text. */
const EXT_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  avif: 'image/avif',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  doc: 'application/msword',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xls: 'application/vnd.ms-excel',
  csv: 'text/csv',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ppt: 'application/vnd.ms-powerpoint',
  txt: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8',
  markdown: 'text/markdown; charset=utf-8',
  log: 'text/plain; charset=utf-8',
  json: 'application/json',
  xml: 'text/plain; charset=utf-8',
  html: 'text/plain; charset=utf-8',
  htm: 'text/plain; charset=utf-8',
  css: 'text/plain; charset=utf-8',
  js: 'text/plain; charset=utf-8',
  mjs: 'text/plain; charset=utf-8',
  ts: 'text/plain; charset=utf-8',
  tsx: 'text/plain; charset=utf-8',
  jsx: 'text/plain; charset=utf-8',
  py: 'text/plain; charset=utf-8',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  flac: 'audio/flac',
  aac: 'audio/aac',
  opus: 'audio/ogg',
  weba: 'audio/webm',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  m4v: 'video/x-m4v',
  ogv: 'video/ogg',
  mkv: 'video/x-matroska',
  zip: 'application/zip',
  rar: 'application/vnd.rar',
  '7z': 'application/x-7z-compressed',
  tar: 'application/x-tar',
  gz: 'application/gzip',
  tgz: 'application/gzip',
}

/** Executable / active-content extensions that are rejected for safety. */
export const BLOCKED_EXTS = new Set([
  'exe', 'bat', 'cmd', 'com', 'msi', 'msp', 'dll', 'scr', 'pif', 'cpl', 'hta', 'jar', 'apk', 'dmg', 'app', 'vbs', 'vbe',
  'ps1', 'psm1', 'wsf', 'wsh', 'reg', 'lnk', 'csh', 'sh', 'bash', 'zsh',
])

export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024
export const MAX_TELEGRAM_ATTACHMENT_BYTES = 50 * 1024 * 1024

/** Providers that can host non-image attachments (SM.MS / Imgur are image-only). */
export const ATTACHMENT_PROVIDERS: ImageHostProvider[] = ['local', 'github', 'telegram', 's3']

export function extOf(name: string): string {
  const m = /\.([a-z0-9]{1,12})$/i.exec((name || '').trim())
  return m ? m[1].toLowerCase() : ''
}

export function fileKindOf(name: string, mime = ''): FileKind {
  const ext = extOf(name)
  if (ext && EXT_TO_KIND.has(ext)) return EXT_TO_KIND.get(ext)!
  const m = (mime || '').toLowerCase()
  if (m.startsWith('image/')) return 'image'
  if (m.startsWith('audio/')) return 'audio'
  if (m.startsWith('video/')) return 'video'
  if (m === 'application/pdf') return 'pdf'
  if (m === 'text/csv') return 'csv'
  if (m.startsWith('text/')) return m.includes('markdown') ? 'text' : 'text'
  if (m === 'application/json' || m.includes('xml') || m.includes('javascript')) return 'code'
  if (m.includes('zip') || m.includes('compressed') || m.includes('rar') || m.includes('tar')) return 'archive'
  if (m.includes('wordprocessingml')) return 'docx'
  if (m.includes('spreadsheetml')) return 'xlsx'
  if (m.includes('presentationml')) return 'pptx'
  return 'other'
}

export function kindHasPreview(kind: FileKind): boolean {
  return kind !== 'doc' && kind !== 'xls' && kind !== 'ppt' && kind !== 'archive' && kind !== 'other'
}

export function mimeFromExt(ext: string): string {
  const e = (ext || '').toLowerCase().replace(/^\./, '')
  if (EXT_MIME[e]) return EXT_MIME[e]
  const kind = EXT_TO_KIND.get(e)
  if (kind === 'text' || kind === 'code') return 'text/plain; charset=utf-8'
  return 'application/octet-stream'
}

/** Is this URL an app short link to a stored media object? Supports /m/{key} and GitHub /gh/{key}. */
export function mediaKeyFromUrl(url: string): string | null {
  const m = /(?:^|\/)(?:m|gh)\/([a-z0-9]{6,40})(?:[?#]|$)/.exec(url || '')
  return m ? m[1] : null
}

/** Heuristic: does a markdown link label look like an attachment filename? */
export function looksLikeAttachmentName(text: string): boolean {
  const ext = extOf(text)
  if (!ext) return false
  const kind = EXT_TO_KIND.get(ext)
  return !!kind && kind !== 'image'
}
