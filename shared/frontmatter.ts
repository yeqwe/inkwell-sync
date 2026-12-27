import { parse as parseYaml, stringify as stringifyYaml } from 'yaml'

export interface NoteFrontmatter {
  title?: string
  tags?: string[]
  aliases?: string[]
  folder?: string
  created?: string
  updated?: string
  [key: string]: unknown
}

export interface ParsedFile {
  frontmatter: NoteFrontmatter
  body: string
}

/** Parse a markdown file with optional YAML frontmatter */
export function parseFile(file: string): ParsedFile {
  const src = file.replace(/^\uFEFF/, '')
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/)
  if (!m) return { frontmatter: {}, body: src.trimStart() }
  let fm: Record<string, unknown> = {}
  try {
    const parsed = parseYaml(m[1])
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) fm = parsed as Record<string, unknown>
  } catch {
    fm = {}
  }
  const body = src.slice(m[0].length).replace(/^\r?\n/, '')
  return { frontmatter: fm as NoteFrontmatter, body }
}

export interface FileMetaInput {
  title: string
  inkwellId?: string
  tags?: string[]
  aliases?: string[]
  folder?: string
  created?: string
  updated?: string
  extra?: Record<string, unknown>
}

/** Build a markdown file with YAML frontmatter in a stable key order */
export function buildFile(body: string, meta: FileMetaInput): string {
  const fm: Record<string, unknown> = {}
  fm.title = meta.title
  if (meta.inkwellId) fm.inkwell_id = meta.inkwellId
  fm.tags = meta.tags || []
  if (meta.aliases && meta.aliases.length) fm.aliases = meta.aliases
  fm.folder = meta.folder || ''
  if (meta.created) fm.created = meta.created
  if (meta.updated) fm.updated = meta.updated
  if (meta.extra) {
    for (const [k, v] of Object.entries(meta.extra)) {
      if (!(k in fm) && v !== undefined) fm[k] = v
    }
  }
  const yaml = stringifyYaml(fm, { lineWidth: 0 }).trimEnd()
  const cleanBody = body.replace(/^\r?\n+/, '').replace(/\s+$/, '')
  return `---\n${yaml}\n---\n\n${cleanBody}\n`
}

export function asStringArray(v: unknown): string[] {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean)
  if (typeof v === 'string') {
    return v
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean)
  }
  return []
}
