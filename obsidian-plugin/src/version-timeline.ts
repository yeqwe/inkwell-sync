import type { VersionInfo, VersionDiffSummary } from './api'

export const VERSION_AUTHOR_LABEL: Record<string, string> = {
  manual: '网页 / 手动',
  obsidian: 'Obsidian',
  api: 'API',
  restore: '版本恢复',
  system: '系统',
  import: '导入',
}

export function versionAuthorLabel(author: string): string {
  return VERSION_AUTHOR_LABEL[author] || author || '未知来源'
}

export function fmtVersionTime(ts: number): string {
  if (!ts) return '—'
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function fmtSizeDelta(bytes: number): string {
  if (!bytes) return ''
  const abs = Math.abs(bytes)
  const sign = bytes > 0 ? '+' : '−'
  if (abs < 1024) return `${sign}${abs} B`
  return `${sign}${(abs / 1024).toFixed(1)} KB`
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text) node.textContent = text
  return node
}

function btn(text: string, cls = ''): HTMLButtonElement {
  const b = el('button', cls, text)
  b.type = 'button'
  return b
}

export interface VersionTimelineHandlers {
  compact?: boolean
  currentVersion?: number
  maxPreview?: number
  onDiff?: (v: VersionInfo, btn: HTMLButtonElement) => void | Promise<void>
  onPin?: (v: VersionInfo, btn: HTMLButtonElement) => void | Promise<void>
  onRestore?: (v: VersionInfo, btn: HTMLButtonElement) => void | Promise<void>
}

/**
 * Shared version-history timeline used by the sidebar panel (compact) and the full history modal.
 * Shows a vertical rail with nodes, one glossy card per version, metadata, and a change summary
 * (added/removed line counts + preview lines) computed by the server against the previous snapshot.
 */
export function buildVersionTimeline(
  versions: VersionInfo[],
  diffs: VersionDiffSummary[],
  handlers: VersionTimelineHandlers = {},
): HTMLElement {
  const compact = !!handlers.compact
  const maxPreview = handlers.maxPreview ?? (compact ? 2 : 6)
  const diffByVersion = new Map<number, VersionDiffSummary>()
  for (const d of diffs || []) diffByVersion.set(d.version, d)
  const latest = versions.length ? Math.max(...versions.map((v) => v.version)) : 0

  const root = el('div', 'inkwell-vtl' + (compact ? ' is-compact' : ''))

  for (const v of versions) {
    const d = diffByVersion.get(v.version)
    const pinned = !!v.pinned
    const isCurrent = typeof handlers.currentVersion === 'number' && v.version === handlers.currentVersion
    const isLatest = v.version === latest
    const item = el('div', 'inkwell-vtl-item' + (pinned ? ' is-pinned' : '') + (isCurrent ? ' is-current' : '') + (isLatest ? ' is-latest' : ''))

    // rail + node
    const rail = el('div', 'inkwell-vtl-rail')
    const node = el('span', 'inkwell-vtl-node')
    if (pinned) node.append(el('span', 'inkwell-vtl-node-star', '★'))
    rail.append(node)
    item.append(rail)

    // card
    const card = el('div', 'inkwell-vtl-card')

    const top = el('div', 'inkwell-vtl-top')
    const heading = el('div', 'inkwell-vtl-heading')
    const verChip = el('span', 'inkwell-vtl-version', `v${v.version}`)
    heading.append(verChip)
    const author = el('span', 'inkwell-vtl-author', versionAuthorLabel(v.author))
    heading.append(author)
    if (isCurrent) heading.append(el('span', 'inkwell-vtl-badge is-current', '当前'))
    if (isLatest && !isCurrent) heading.append(el('span', 'inkwell-vtl-badge is-latest', '最新'))
    if (pinned) heading.append(el('span', 'inkwell-vtl-badge is-pinned', '置顶'))
    if (v.author === 'manual') heading.append(el('span', 'inkwell-vtl-badge is-named', '命名'))
    top.append(heading)
    const time = el('time', 'inkwell-vtl-time', fmtVersionTime(v.createdAt))
    top.append(time)
    card.append(top)

    // message (what the snapshot is / why it was created)
    const msgText = (v.message || '').trim()
    if (msgText) {
      const isGeneric = /^(Obsidian 编辑|编辑)$/i.test(msgText)
      card.append(el('div', 'inkwell-vtl-message' + (isGeneric ? ' is-generic' : ''), msgText))
    }

    // change summary
    const change = el('div', 'inkwell-vtl-change')
    if (d) {
      if (d.initial || d.prevVersion == null) {
        change.append(el('span', 'inkwell-vtl-statchip is-initial', '初始版本'))
        change.append(el('span', 'inkwell-vtl-vs', `共 ${d.lines} 行`))
      } else if (!d.changed) {
        change.append(el('span', 'inkwell-vtl-statchip is-same', '内容与上一版相同'))
        change.append(el('span', 'inkwell-vtl-vs', `v${d.prevVersion} → v${v.version}`))
      } else {
        change.append(el('span', 'inkwell-vtl-delta is-add', `+${d.added}`))
        change.append(el('span', 'inkwell-vtl-delta is-del', `−${d.removed}`))
        change.append(el('span', 'inkwell-vtl-unit', '行'))
        if (d.sizeDelta) change.append(el('span', 'inkwell-vtl-size', fmtSizeDelta(d.sizeDelta)))
        change.append(el('span', 'inkwell-vtl-vs', `较 v${d.prevVersion}`))
      }
    } else {
      change.append(el('span', 'inkwell-vtl-vs', '暂无变更摘要'))
    }
    card.append(change)

    // preview lines (which lines changed)
    if (d && d.preview && d.preview.length) {
      const preview = el('div', 'inkwell-vtl-preview')
      let shown = 0
      for (const line of d.preview) {
        if (shown >= maxPreview) break
        const isAdd = line.kind === 'add'
        const row = el('div', 'inkwell-vtl-pv ' + (isAdd ? 'is-add' : 'is-del'))
        row.append(el('span', 'inkwell-vtl-pv-sign', isAdd ? '+' : '−'))
        row.append(el('span', 'inkwell-vtl-pv-text', line.text || '（空行）'))
        preview.append(row)
        shown++
      }
      const totalChanged = d.added + d.removed
      const moreCount = Math.max(0, totalChanged - d.preview.length)
      if (moreCount > 0 || d.preview.length > shown) {
        const rest = Math.max(moreCount, d.preview.length - shown)
        preview.append(el('div', 'inkwell-vtl-more', `还有 ${rest} 行变更…`))
      }
      if (handlers.onDiff) {
        preview.classList.add('is-clickable')
        preview.setAttribute('title', '点击对比此版本变更')
        preview.onclick = () => {
          new Promise<void>((resolve) => resolve(handlers.onDiff!(v, preview as any))).catch(() => {})
        }
      }
      card.append(preview)
    }

    // actions
    const actions = el('div', 'inkwell-vtl-actions')
    if (handlers.onPin) {
      const pinBtn = btn(pinned ? '取消置顶' : '置顶', 'inkwell-btn inkwell-btn-ghost inkwell-btn-xs inkwell-vtl-btn')
      pinBtn.title = pinned ? '取消置顶（之后可能被自动精简）' : '置顶（永久保留，不参与自动精简）'
      pinBtn.onclick = () => void handlers.onPin!(v, pinBtn)
      actions.append(pinBtn)
    }
    if (handlers.onDiff) {
      const diffBtn = btn(compact ? '对比' : '与当前对比', 'inkwell-btn inkwell-btn-soft inkwell-btn-xs inkwell-vtl-btn')
      diffBtn.onclick = () => void handlers.onDiff!(v, diffBtn)
      actions.append(diffBtn)
    }
    if (handlers.onRestore) {
      const restoreBtn = btn(compact ? '恢复' : '恢复此版本', 'inkwell-btn inkwell-btn-xs inkwell-vtl-btn')
      restoreBtn.onclick = () => void handlers.onRestore!(v, restoreBtn)
      actions.append(restoreBtn)
    }
    card.append(actions)

    item.append(card)
    root.append(item)
  }
  return root
}
