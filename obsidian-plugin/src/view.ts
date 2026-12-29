import { ItemView, Notice } from 'obsidian'
import type { VersionInfo } from './api'
import { VersionDiffModal } from './version-modal'
import { buildVersionTimeline } from './version-timeline'

export const VIEW_TYPE_INKWELL_SYNC = 'inkwell-sync-view'

function fmtTime(ts: number, withDate = true): string {
  if (!ts) return '—'
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  const t = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
  if (!withDate) return t
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

const TRIGGER_LABEL: Record<string, string> = {
  manual: '手动',
  auto: '自动',
  startup: '启动',
  save: '保存触发',
  restore: '版本恢复',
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

export class InkwellSyncView extends ItemView {
  plugin: any
  private els: Record<string, any> = {}
  private versionSeq = 0

  constructor(leaf: any, plugin: any) {
    super(leaf)
    this.plugin = plugin
  }

  getViewType(): string {
    return VIEW_TYPE_INKWELL_SYNC
  }

  getDisplayText(): string {
    return 'Inkwell 同步'
  }

  getIcon(): string {
    return 'refresh-cw'
  }

  async onOpen() {
    this.build()
    this.refresh(true)
  }

  async onClose() {
    this.contentEl.empty()
  }

  private build() {
    const root = this.contentEl
    root.empty()
    root.addClass('inkwell-sync-view')

    const brandMark = el('div', 'inkwell-brand-mark is-sm')
    brandMark.append(el('span', 'inkwell-brand-drop'))

    // ---------- hero / status card ----------
    const card = el('div', 'inkwell-card inkwell-hero')
    const head = el('div', 'inkwell-brand-row')
    const brandText = el('div', 'inkwell-brand-text')
    const eyebrow = el('div', 'inkwell-eyebrow', 'INKWELL SYNC')
    const title = el('div', 'inkwell-title', 'Inkwell 同步')
    brandText.append(eyebrow, title)
    const pill = el('div', 'inkwell-status-pill')
    const dot = el('span', 'inkwell-dot')
    const pillText = el('span', '', '待同步')
    pill.append(dot, pillText)
    head.append(brandMark, brandText, pill)
    const statusLine = el('div', 'inkwell-status-line')
    const meta = el('div', 'inkwell-meta')
    const metaStats = el('div', 'inkwell-meta-stats')
    const mkStat = (cls: string, label: string) => {
      const tile = el('div', 'inkwell-stat' + (cls ? ' ' + cls : ''))
      const val = el('span', 'inkwell-stat-value', '0')
      const lab = el('span', 'inkwell-stat-label', label)
      tile.append(val, lab)
      metaStats.append(tile)
      return { tile, val }
    }
    const statTracked = mkStat('is-accent', '已跟踪笔记')
    const statUntracked = mkStat('is-warn', '未关联本地')
    const statMedia = mkStat('', '附件')
    const metaNote = el('div', 'inkwell-meta-note')
    meta.append(metaStats, metaNote)
    card.append(head, statusLine)

    // progress
    const progressWrap = el('div', 'inkwell-progress')
    progressWrap.style.display = 'none'
    const progressLabel = el('div', 'inkwell-progress-label')
    const track = el('div', 'inkwell-progress-track')
    const bar = el('div', 'inkwell-progress-bar')
    track.append(bar)
    progressWrap.append(progressLabel, track)
    card.append(progressWrap, meta)

    // buttons
    const actions = el('div', 'inkwell-actions')
    const btnSync = btn('立即同步', 'inkwell-btn inkwell-btn-primary inkwell-sync-glyph')
    const btnUpload = btn('上传本地未同步笔记', 'inkwell-btn')
    const btnTasks = btn('查看任务', 'inkwell-btn inkwell-btn-soft')
    actions.append(btnSync, btnUpload, btnTasks)

    // ---------- recently changed files ----------
    const recentCard = el('div', 'inkwell-card')
    const recentHead = el('div', 'inkwell-section-head')
    const recentTitle = el('div', 'inkwell-section-title', '最近变更的文件')
    const recentHint = el('div', 'inkwell-section-hint', '点击打开')
    recentHead.append(recentTitle, recentHint)
    const recentBox = el('div', 'inkwell-recent-list')
    recentCard.append(recentHead, recentBox)

    // ---------- version history ----------
    const verCard = el('div', 'inkwell-card')
    const verHead = el('div', 'inkwell-section-head')
    const verTitle = el('div', 'inkwell-section-title', '版本历史')
    const verActions = el('div', 'inkwell-section-actions')
    const verRefresh = btn('刷新', 'inkwell-btn inkwell-btn-ghost inkwell-btn-xs')
    const verNamed = btn('保存命名版本', 'inkwell-btn inkwell-btn-soft inkwell-btn-xs')
    verActions.append(verRefresh, verNamed)
    verHead.append(verTitle, verActions)
    const verBox = el('div', 'inkwell-version-list')
    verCard.append(verHead, verBox)

    // ---------- sync log (current launch only) ----------
    const logCard = el('div', 'inkwell-card')
    const logHead = el('div', 'inkwell-section-head')
    const logTitle = el('div', 'inkwell-section-title', '同步记录')
    const logHint = el('div', 'inkwell-section-hint', '本次启动')
    logHead.append(logTitle, logHint)
    const logBox = el('div', 'inkwell-log-list')
    logCard.append(logHead, logBox)

    root.append(card, actions, recentCard, verCard, logCard)

    this.els = {
      root,
      card,
      dot,
      pillText,
      title,
      statusLine,
      meta,
      progressWrap,
      progressLabel,
      bar,
      btnSync,
      btnUpload,
      btnTasks,
      recentTitle,
      recentHint,
      recentBox,
      verTitle,
      verRefresh,
      verNamed,
      verBox,
      logHint,
      logBox,
      statTrackedVal: statTracked.val,
      statUntrackedVal: statUntracked.val,
      statUntrackedTile: statUntracked.tile,
      statMediaVal: statMedia.val,
      metaNote,
    }

    btnSync.onclick = () => void this.runSyncFromView()
    btnUpload.onclick = () => void this.runUploadFromView()
    btnTasks.onclick = () => void this.plugin.activateTasksView()
    verRefresh.onclick = () => void this.refreshVersions(true)
    verNamed.onclick = () => {
      if (!this.plugin.getActiveNoteId()) {
        new Notice('当前没有打开可识别的 Inkwell 笔记')
        return
      }
      this.plugin.openNamedVersionDialog()
    }
  }

  private async runSyncFromView() {
    await this.plugin.sync(true, 'manual')
    this.refresh(true)
  }

  private async runUploadFromView() {
    await this.plugin.uploadUntrackedNotes()
    this.refresh(true)
  }

  refresh(full = false) {
    if (!this.els.root) return
    this.refreshStatus()
    if (full) {
      this.refreshLogs()
      this.refreshRecent()
      void this.refreshVersions()
    }
  }

  refreshStatus() {
    const e = this.els
    if (!e || !e.root) return
    const state = this.plugin.data.state
    const settings = this.plugin.data.settings
    const p = this.plugin.progress || { active: false, phase: '', done: 0, total: 0, detail: '' }
    const uploading = !!this.plugin.uploadingPromise
    const syncing = !!this.plugin.syncingPromise || !!p.active
    const configured = !!(settings.serverUrl && settings.token)
    const setCardState = (s: '' | 'is-ok' | 'is-error' | 'is-syncing' | 'is-idle') => {
      if (!e.card) return
      e.card.classList.remove('is-ok', 'is-error', 'is-syncing', 'is-idle')
      if (s) e.card.classList.add(s)
    }

    // status
    if (p.active) {
      setCardState('is-syncing')
      e.dot.className = 'inkwell-dot inkwell-sync-pulse is-syncing'
      e.dot.style.background = 'var(--interactive-accent, #6366f1)'
      e.title.textContent = `Inkwell 同步中 · ${p.phase || '处理中'}`
      if (e.pillText) e.pillText.textContent = '同步中'
      e.statusLine.style.color = 'var(--text-normal)'
      e.statusLine.textContent = p.detail || '正在同步，请稍候…'
    } else if (state.lastError) {
      setCardState('is-error')
      e.dot.className = 'inkwell-dot is-error'
      e.dot.style.background = 'var(--text-error, #e5484d)'
      e.title.textContent = 'Inkwell 同步失败'
      if (e.pillText) e.pillText.textContent = '异常'
      e.statusLine.style.color = 'var(--text-error, #e5484d)'
      e.statusLine.textContent = state.lastError
    } else if (state.lastSyncAt) {
      setCardState('is-ok')
      e.dot.className = 'inkwell-dot is-ok'
      e.dot.style.background = 'var(--text-success, #3fb950)'
      e.title.textContent = 'Inkwell 已同步'
      if (e.pillText) e.pillText.textContent = '已连接'
      e.statusLine.style.color = 'var(--text-muted)'
      e.statusLine.textContent = `上次同步：${fmtTime(state.lastSyncAt)}${settings.autoSync ? (settings.adaptiveSync !== false ? ' · 自适应轮询' : ` · 自动每 ${Math.max(15, Number(settings.intervalSec) || 60)} 秒`) : ' · 自动同步已关闭'}`
    } else if (!configured) {
      setCardState('is-idle')
      e.dot.className = 'inkwell-dot is-idle'
      e.dot.style.background = 'var(--text-faint)'
      e.title.textContent = 'Inkwell 未配置'
      if (e.pillText) e.pillText.textContent = '未配置'
      e.statusLine.textContent = '请在本插件设置中填写服务器地址与访问令牌'
    } else {
      setCardState('is-idle')
      e.dot.className = 'inkwell-dot is-idle'
      e.dot.style.background = 'var(--text-faint)'
      e.title.textContent = 'Inkwell 等待首次同步'
      if (e.pillText) e.pillText.textContent = '待同步'
      e.statusLine.textContent = '点击下方「立即同步」。首次同步会把 Inkwell 笔记拉取到当前 vault；同名本地文件会保留并自动关联，不会被覆盖。'
    }

    const tracked = Object.keys(state.notes || {}).length
    const mediaCount = Object.keys(state.media || {}).length
    const untracked = typeof this.plugin.countUntrackedLocal === 'function' ? this.plugin.countUntrackedLocal() : 0
    if (e.statTrackedVal) e.statTrackedVal.textContent = String(tracked)
    if (e.statUntrackedVal) e.statUntrackedVal.textContent = String(untracked)
    if (e.statUntrackedTile) e.statUntrackedTile.classList.toggle('is-warn', untracked > 0)
    if (e.statMediaVal) e.statMediaVal.textContent = String(mediaCount)
    const host = String(settings.serverUrl || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '') || '未填写'
    if (e.metaNote) {
      e.metaNote.textContent = [
        `设备 ${settings.deviceName || 'Obsidian'} · 服务器 ${host}`,
        '校验：frontmatter 写入稳定 inkwell_id + SHA-256 内容指纹；离线移动/改名后连网按 ID 自动找回，不产生副本。',
        typeof this.plugin.compatibilityInfo === 'function' ? this.plugin.compatibilityInfo().message : '',
      ]
        .filter(Boolean)
        .join('\n')
    }

    // progress bar
    if (p.active) {
      e.progressWrap.style.display = 'block'
      const total = Number(p.total) || 0
      const done = Math.max(0, Number(p.done) || 0)
      const pct = total > 0 ? Math.max(4, Math.min(100, Math.round((done / total) * 100))) : 100
      e.bar.style.width = `${pct}%`
      e.bar.style.opacity = total > 0 ? '1' : '.45'
      const countText = total > 0 ? `${done}/${total}` : done ? `已处理 ${done}` : ''
      e.progressLabel.textContent = ''
      e.progressLabel.append(el('span', 'inkwell-progress-phase', `${p.phase || '同步中'}${countText ? ' · ' + countText : ''}`))
      e.progressLabel.append(el('span', 'inkwell-progress-pct', `${pct}%`))
      if (p.detail) {
        const d = el('span', 'inkwell-progress-detail', p.detail)
        e.progressLabel.append(d)
      }
    } else {
      e.progressWrap.style.display = 'none'
    }

    // buttons
    e.btnSync.disabled = syncing || uploading
    e.btnSync.textContent = syncing && !uploading ? '同步中…' : '立即同步'
    e.btnUpload.disabled = syncing || uploading
    e.btnUpload.textContent = uploading ? '上传中…' : '上传本地未同步笔记'
    e.verRefresh.disabled = false
  }

  refreshLogs() {
    const e = this.els
    if (!e || !e.logBox) return
    e.logBox.empty()
    const allLogs = Array.isArray(this.plugin.data.state.syncLog) ? this.plugin.data.state.syncLog : []
    // Only display records produced since this app launch (the persisted syncLog is kept as a
    // rolling archive, but historical sessions should not clutter the panel).
    const sessionStart = Number(this.plugin.sessionStartedAt) || 0
    const logs = allLogs.filter(
      (x) =>
        (x.at || 0) >= sessionStart &&
        !(x.ok && !(x.pulled || x.pushed || x.adopted || x.stamped || x.conflicts || x.deleted || (x.files && x.files.length))),
    )
    if (e.logHint) e.logHint.textContent = logs.length ? `本次启动 · ${logs.length} 条` : '本次启动'
    if (!logs.length) {
      e.logBox.append(el('div', 'inkwell-empty', '本次启动后暂无同步记录'))
      return
    }
    for (const item of logs.slice(-30).reverse()) {
      const row = el('div', 'inkwell-log-row' + (item.ok === false ? ' is-fail' : ' is-ok'))
      const head = el('div', 'inkwell-log-head')
      const icon = el('span', 'inkwell-log-icon', item.ok === false ? '!' : '✓')
      const time = el('span', 'inkwell-log-time', fmtTime(item.at))
      const trg = el('span', 'inkwell-log-trigger', TRIGGER_LABEL[item.trigger] || item.trigger || '同步')
      head.append(icon, time, trg)
      if (item.ok === false) {
        head.append(el('span', 'inkwell-log-fail', '失败'))
      } else {
        const parts: string[] = []
        if (item.pulled) parts.push(`拉取 ${item.pulled}`)
        if (item.pushed) parts.push(`推送 ${item.pushed}`)
        if (item.adopted) parts.push(`关联 ${item.adopted}`)
        if (item.stamped) parts.push(`写入 ID ${item.stamped}`)
        if (item.conflicts) parts.push(`冲突 ${item.conflicts}`)
        if (item.deleted) parts.push(`删除 ${item.deleted}`)
        if (!parts.length) parts.push('无变更')
        head.append(el('span', 'inkwell-log-parts', parts.join(' · ')))
      }
      if (typeof item.ms === 'number' && item.ms > 0) {
        head.append(el('span', 'inkwell-log-ms', item.ms >= 1000 ? `${(item.ms / 1000).toFixed(1)}s` : `${item.ms}ms`))
      }
      row.append(head)
      if (item.error) row.append(el('div', 'inkwell-log-error', String(item.error)))
      e.logBox.append(row)
    }
  }

  refreshRecent() {
    const e = this.els
    if (!e || !e.recentBox) return
    e.recentBox.empty()
    const logs = Array.isArray(this.plugin.data.state.syncLog) ? this.plugin.data.state.syncLog : []
    const seen = new Set<string>()
    const items: { path: string; action: string; at: number }[] = []
    for (const entry of logs.slice().reverse()) {
      const files = Array.isArray(entry.files) ? entry.files.slice().reverse() : []
      for (const f of files) {
        if (!f || !f.path || seen.has(f.path)) continue
        seen.add(f.path)
        items.push({ path: f.path, action: f.action || '变更', at: entry.at || 0 })
        if (items.length >= 15) break
      }
      if (items.length >= 15) break
    }
    e.recentHint.textContent = items.length ? '点击打开' : ''
    if (!items.length) {
      e.recentBox.append(el('div', 'inkwell-empty', '暂无最近变更（拉取新笔记、自动合并、推送本地修改后会出现）'))
      return
    }
    for (const it of items) {
      const row = btn('', 'inkwell-recent-file')
      row.title = it.path
      const badge = el('span', 'inkwell-recent-badge' + this.recentBadgeKind(it.action), it.action)
      const pathEl = el('span', 'inkwell-recent-path', it.path)
      const timeEl = el('span', 'inkwell-recent-time', fmtTime(it.at, false))
      row.append(badge, pathEl, timeEl)
      row.onclick = () => void this.plugin.openVaultPath(it.path)
      e.recentBox.append(row)
    }
  }

  private recentBadgeKind(action: string): string {
    if (/合并/.test(action)) return ' inkwell-badge-merge'
    if (/冲突/.test(action)) return ' inkwell-badge-conflict'
    if (/(删除|回收站)/.test(action)) return ' inkwell-badge-del'
    if (/(新增|上传|导入)/.test(action)) return ' inkwell-badge-add'
    if (/(更新|推送|修改)/.test(action)) return ' inkwell-badge-update'
    return ''
  }

  async refreshVersions(force = false) {
    const e = this.els
    if (!e || !e.verBox) return
    const seq = ++this.versionSeq
    const box = e.verBox
    const wasRendered = !!box.children.length

    const file = this.plugin.getCurrentNoteFile()
    const id = file ? this.plugin.noteIdByPath(file.path) : null
    e.verTitle.textContent = id && file ? `版本历史 · ${file.basename}` : '版本历史'
    e.verNamed.disabled = !id

    if (!file) {
      box.empty()
      box.append(el('div', 'inkwell-empty', '在正文区打开一篇已同步笔记，这里会显示它的 Inkwell 版本历史；也可以在文件列表右键选择「查看 Inkwell 版本历史」。'))
      return
    }
    if (!id) {
      box.empty()
      box.append(el('div', 'inkwell-empty', `《${file.basename}》尚未同步到 Inkwell（未关联任何笔记）。`))
      return
    }

    // Keep the existing timeline on screen during background/sync refreshes; only show the
    // loading placeholder on first load, forced refresh, or when switching notes.
    if (!wasRendered || force) {
      box.empty()
      box.append(el('div', 'inkwell-empty inkwell-empty-loading', '读取版本历史…'))
    }

    let timeline: { versions: VersionInfo[]; diffs: any[]; total: number; currentVersion: number }
    try {
      timeline = await this.plugin.getVersionTimelineCached(id, 12, !!force)
    } catch (err) {
      if (seq !== this.versionSeq) return
      box.empty()
      const msg = el('div', 'inkwell-empty', `读取失败：${err instanceof Error ? err.message : String(err)}`)
      msg.style.color = 'var(--text-error, #e5484d)'
      box.append(msg)
      return
    }
    if (seq !== this.versionSeq) return
    box.empty()
    const versions: VersionInfo[] = timeline.versions || []
    if (!versions.length) {
      box.append(el('div', 'inkwell-empty', '暂无历史版本'))
      return
    }
    const diffModal = (v: VersionInfo) => {
      const title = this.plugin.data.state.notes[id]?.title || file?.basename || '笔记'
      new VersionDiffModal(this.plugin, id, title, v.version, 'current').open()
    }
    const timelineEl = buildVersionTimeline(versions, timeline.diffs || [], {
      compact: true,
      currentVersion: timeline.currentVersion,
      maxPreview: 2,
      onDiff: (v) => diffModal(v),
      onPin: async (v, b) => {
        b.disabled = true
        try {
          await this.plugin.getClient().pinVersion(id, v.version, !v.pinned)
          new Notice(v.pinned ? `已取消置顶 v${v.version}` : `已置顶 v${v.version}`)
          await this.refreshVersions(true)
        } catch (err) {
          new Notice(`操作失败：${err instanceof Error ? err.message : String(err)}`)
          b.disabled = false
        }
      },
      onRestore: async (v, b) => {
        b.disabled = true
        b.textContent = '恢复中…'
        try {
          await this.plugin.getClient().restoreVersion(id, v.version)
          new Notice(`已恢复到 v${v.version}，正在同步…`)
          await this.plugin.sync(false, 'restore')
          this.refresh(true)
        } catch (err) {
          new Notice(`恢复失败：${err instanceof Error ? err.message : String(err)}`)
          b.disabled = false
          b.textContent = '恢复'
        }
      },
    })
    box.append(timelineEl)
    if (timeline.total > versions.length) {
      const more = btn(`查看全部 ${timeline.total} 个版本`, 'inkwell-btn inkwell-btn-soft inkwell-btn-sm inkwell-ver-more')
      more.onclick = () => this.plugin.openVersionHistory()
      box.append(more)
    }
  }
}
