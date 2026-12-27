import { Modal, Notice } from 'obsidian'
import type { VersionInfo } from './api'
import { diffLines } from './core'
import { buildVersionTimeline, fmtVersionTime, versionAuthorLabel } from './version-timeline'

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

function makeHead(title: string, subtitle = ''): { head: HTMLElement; sub: HTMLElement; text: HTMLElement } {
  const head = el('div', 'inkwell-modal-head')
  const mark = el('div', 'inkwell-brand-mark is-sm')
  mark.append(el('span', 'inkwell-brand-drop'))
  const textWrap = el('div', 'inkwell-modal-head-text')
  const h2 = el('h2', 'inkwell-modal-title', title)
  const sub = el('div', 'inkwell-modal-sub', subtitle)
  textWrap.append(h2, sub)
  head.append(mark, textWrap)
  return { head, sub, text: h2 }
}

export class VersionHistoryModal extends Modal {
  plugin: any
  noteId: string
  noteTitle: string

  constructor(plugin: any, noteId: string, noteTitle: string) {
    super(plugin.app)
    this.plugin = plugin
    this.noteId = noteId
    this.noteTitle = noteTitle
  }

  async onOpen() {
    await this.render()
  }

  async render() {
    const root = this.contentEl
    root.empty()
    root.addClass('inkwell-modal-root')
    root.addClass('inkwell-version-modal')

    const { head, sub } = makeHead('Inkwell 版本历史', `《${this.noteTitle}》 · 读取中…`)
    root.append(head)

    const body = el('div', 'inkwell-version-body')
    const loading = el('div', 'inkwell-empty inkwell-empty-loading', '读取版本历史…')
    body.append(loading)
    root.append(body)

    const footer = el('div', 'inkwell-modal-footer')
    const hint = el('span', 'inkwell-modal-status', '时间线从新到旧 · 每个节点展示与上一版的改动')
    const refresh = btn('刷新', 'inkwell-btn inkwell-btn-soft')
    const closeBtn = btn('关闭', 'inkwell-btn')
    closeBtn.onclick = () => this.close()
    footer.append(hint, refresh, closeBtn)
    root.append(footer)
    refresh.onclick = () => void this.render()

    try {
      const client = this.plugin.getClient()
      const timeline = await client.getVersionTimeline(this.noteId, 30)
      const versions: VersionInfo[] = timeline.versions || []
      sub.textContent = `《${this.noteTitle}》 · 共 ${timeline.total} 个版本 · 最新 v${timeline.currentVersion}`
      hint.textContent = '置顶版本永久保留，其余按时间机器策略自动精简；点击预览行或「与当前对比」查看完整差异'
      body.empty()
      if (!versions.length) {
        body.append(el('div', 'inkwell-empty', '暂无历史版本'))
        return
      }
      body.append(
        buildVersionTimeline(versions, timeline.diffs || [], {
          compact: false,
          maxPreview: 6,
          currentVersion: timeline.currentVersion,
          onDiff: (v) => {
            new VersionDiffModal(this.plugin, this.noteId, this.noteTitle, v.version, 'current').open()
          },
          onPin: async (v, b) => {
            b.disabled = true
            try {
              await client.pinVersion(this.noteId, v.version, !v.pinned)
              await this.render()
            } catch (e) {
              new Notice(`操作失败：${e instanceof Error ? e.message : String(e)}`)
              b.disabled = false
            }
          },
          onRestore: async (v, b) => {
            b.disabled = true
            b.textContent = '恢复中…'
            try {
              await client.restoreVersion(this.noteId, v.version)
              new Notice(`已恢复到 v${v.version}，正在同步…`)
              this.close()
              await this.plugin.sync(false, 'restore')
            } catch (e) {
              new Notice(`恢复失败：${e instanceof Error ? e.message : String(e)}`)
              b.disabled = false
              b.textContent = '恢复此版本'
            }
          },
        }),
      )
    } catch (e) {
      body.empty()
      const err = el('div', 'inkwell-error', `读取版本历史失败：${e instanceof Error ? e.message : String(e)}`)
      body.append(err)
    }
  }

  onClose() {
    this.contentEl.empty()
  }
}

export class NamedVersionModal extends Modal {
  plugin: any
  noteId: string
  noteTitle: string
  message = ''
  pinned = false

  constructor(plugin: any, noteId: string, noteTitle: string) {
    super(plugin.app)
    this.plugin = plugin
    this.noteId = noteId
    this.noteTitle = noteTitle
  }

  onOpen() {
    const root = this.contentEl
    root.empty()
    root.addClass('inkwell-modal-root')
    root.addClass('inkwell-named-modal')

    const { head, sub } = makeHead('保存命名版本', `为《${this.noteTitle}》创建一个带说明的快照，之后可在版本历史中恢复。`)
    root.append(head)

    const section = el('div', 'inkwell-form-section')
    section.append(el('div', 'inkwell-form-section-title', '版本信息'))

    const msgField = el('div', 'inkwell-field')
    msgField.append(el('label', 'inkwell-field-label', '版本说明'))
    const msgInput = el('input', 'inkwell-input')
    msgInput.type = 'text'
    msgInput.placeholder = '例如：投稿前终稿 / 实验记录节点'
    msgInput.oninput = () => {
      this.message = msgInput.value
    }
    msgField.append(msgInput)
    msgField.append(el('div', 'inkwell-field-hint', '不填写时默认使用「命名版本」'))
    section.append(msgField)

    const pinRow = el('div', 'inkwell-switch-row')
    const pinText = el('div', 'inkwell-switch-text')
    pinText.append(el('div', 'inkwell-switch-title', '置顶此版本'))
    pinText.append(el('div', 'inkwell-switch-desc', '置顶版本永久保留，不参与自动精简（每个版本仍可手动取消置顶）'))
    const switchLabel = el('label', 'inkwell-switch')
    const checkbox = el('input', 'inkwell-switch-input')
    checkbox.type = 'checkbox'
    checkbox.onchange = () => {
      this.pinned = !!checkbox.checked
    }
    switchLabel.append(checkbox, el('span', 'inkwell-switch-track'), el('span', 'inkwell-switch-knob'))
    pinRow.append(pinText, switchLabel)
    section.append(pinRow)
    root.append(section)

    const footer = el('div', 'inkwell-modal-footer')
    const status = el('span', 'inkwell-modal-status', '')
    const cancel = btn('取消', 'inkwell-btn')
    cancel.onclick = () => this.close()
    const save = btn('保存版本', 'inkwell-btn inkwell-btn-primary')
    save.onclick = async () => {
      if (save.disabled) return
      save.disabled = true
      save.textContent = '保存中…'
      status.textContent = ''
      try {
        await this.plugin.getClient().createVersion(this.noteId, {
          message: this.message.trim() || '命名版本',
          pinned: this.pinned,
        })
        new Notice('已保存命名版本')
        this.close()
        await this.plugin.sync(false, 'restore')
      } catch (e) {
        const msg = `保存失败：${e instanceof Error ? e.message : String(e)}`
        status.textContent = msg
        new Notice(msg)
        save.disabled = false
        save.textContent = '保存版本'
      }
    }
    footer.append(status, cancel, save)
    root.append(footer)
  }

  onClose() {
    this.contentEl.empty()
  }
}

export class VersionDiffModal extends Modal {
  plugin: any
  noteId: string
  noteTitle: string
  fromVersion: number | 'current'
  toVersion: number | 'current'
  private seq = 0

  constructor(plugin: any, noteId: string, noteTitle: string, fromVersion: number | 'current', toVersion: number | 'current' = 'current') {
    super(plugin.app)
    this.plugin = plugin
    this.noteId = noteId
    this.noteTitle = noteTitle
    this.fromVersion = fromVersion
    this.toVersion = toVersion
  }

  async onOpen() {
    await this.render()
  }

  private async loadVersion(client: any, val: string): Promise<string> {
    if (val === 'current') {
      const n = await client.getNote(this.noteId)
      return n.body || ''
    }
    const v = await client.getVersion(this.noteId, Number(val))
    return v.body || ''
  }

  async render() {
    const root = this.contentEl
    root.empty()
    root.addClass('inkwell-modal-root')
    root.addClass('inkwell-diff-modal')

    const { head, sub } = makeHead('版本对比', `《${this.noteTitle}》 · 红色为删除行，绿色为新增行`)
    root.append(head)

    let versions: VersionInfo[] = []
    const client = this.plugin.getClient()
    try {
      versions = await client.listVersions(this.noteId)
      sub.textContent = `《${this.noteTitle}》 · 左侧选基准版本、右侧选对比版本；红色为删除行、绿色为新增行。共 ${versions.length} 个历史版本${versions[0] ? `（当前 v${versions[0].version}）` : ''}。`
    } catch (e) {
      root.append(el('div', 'inkwell-error', `读取版本列表失败：${e instanceof Error ? e.message : String(e)}`))
      return
    }

    const toolbar = el('div', 'inkwell-diff-toolbar')
    const mkSelect = (value: string, label: string) => {
      const wrap = el('label', 'inkwell-diff-picker')
      wrap.append(el('span', 'inkwell-diff-picker-label', label))
      const sel = document.createElement('select')
      sel.className = 'inkwell-select'
      const cur = document.createElement('option')
      cur.value = 'current'
      cur.textContent = `当前最新${versions[0] ? ` (v${versions[0].version})` : ''}`
      sel.appendChild(cur)
      for (const v of versions) {
        const o = document.createElement('option')
        o.value = String(v.version)
        const msg = v.message ? ` · ${v.message.slice(0, 24)}` : ''
        o.textContent = `v${v.version} · ${fmtVersionTime(v.createdAt)} · ${versionAuthorLabel(v.author)}${v.pinned ? ' · 置顶' : ''}${msg}`
        sel.appendChild(o)
      }
      sel.value = value
      wrap.append(sel)
      return { wrap, sel }
    }
    const from = mkSelect(String(this.fromVersion), '基准版本')
    const arrow = el('span', 'inkwell-diff-arrow', '→')
    const to = mkSelect(String(this.toVersion), '对比版本')
    const btnCompare = btn('重新对比', 'inkwell-btn inkwell-btn-soft')
    toolbar.append(from.wrap, arrow, to.wrap, btnCompare)
    root.append(toolbar)

    const summary = el('div', 'inkwell-diff-summary', '选择版本后会自动计算差异')
    root.append(summary)
    const diffBox = el('div', 'inkwell-diff-box')
    root.append(diffBox)

    const runDiff = async () => {
      const seq = ++this.seq
      const fromVal = from.sel.value
      const toVal = to.sel.value
      diffBox.empty()
      summary.textContent = '对比中…'
      if (fromVal === toVal) {
        summary.textContent = '两个选择相同，没有差异。'
        return
      }
      try {
        const [a, b] = await Promise.all([this.loadVersion(client, fromVal), this.loadVersion(client, toVal)])
        if (seq !== this.seq) return
        const d = diffLines(a, b)
        const label = (v: string) => (v === 'current' ? '当前最新' : `v${v}`)
        summary.textContent = ''
        summary.append(el('span', 'inkwell-diff-route', `${label(fromVal)} → ${label(toVal)}`))
        summary.append(el('span', 'inkwell-diff-stat is-add', `+${d.added}`))
        summary.append(el('span', 'inkwell-diff-stat is-del', `−${d.removed}`))
        summary.append(
          el(
            'span',
            'inkwell-diff-note',
            d.added || d.removed ? `新增 ${d.added} 行，删除 ${d.removed} 行` : '内容相同（可能仅 frontmatter / 格式变化）',
          ),
        )
        const MAX_ROWS = 4000
        for (const row of d.rows.slice(0, MAX_ROWS)) {
          const line = el('div', 'inkwell-diff-line ' + (row.kind === 'add' ? 'is-add' : row.kind === 'del' ? 'is-del' : 'is-same'))
          line.append(el('span', 'inkwell-diff-sign', row.kind === 'add' ? '+' : row.kind === 'del' ? '−' : ' '))
          line.append(el('span', 'inkwell-diff-text', row.text))
          diffBox.appendChild(line)
        }
        if (d.rows.length > MAX_ROWS) {
          diffBox.appendChild(el('div', 'inkwell-diff-more', `…… 仅显示前 ${MAX_ROWS} 行，共 ${d.rows.length} 行`))
        }
        if (!d.rows.length) {
          diffBox.appendChild(el('div', 'inkwell-diff-empty', '无内容差异'))
        }
      } catch (e) {
        if (seq !== this.seq) return
        summary.textContent = `读取版本失败：${e instanceof Error ? e.message : String(e)}`
      }
    }
    from.sel.onchange = () => void runDiff()
    to.sel.onchange = () => void runDiff()
    btnCompare.onclick = () => void runDiff()
    await runDiff()
  }

  onClose() {
    this.contentEl.empty()
  }
}
