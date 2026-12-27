import { Modal, Notice } from 'obsidian'
import type { TaskDetail, TaskItem, TaskList, TaskTag } from '../../shared/task-types'
import { TASK_PRIORITY_LABEL } from '../../shared/task-types'
import {
  RRULE_PRESET,
  addDaysLocal,
  combineLocalDateTime,
  effectiveDueDate,
  rrulePresetId,
  taskTimeInput,
  todayLocal,
} from './task-utils'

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

function fieldRow(label: string, control: HTMLElement): HTMLElement {
  const row = el('div', 'inkwell-field')
  const lab = el('label', 'inkwell-field-label', label)
  row.append(lab, control)
  return row
}

function styleInput(input: HTMLElement, extra = '') {
  input.classList.add(input.tagName === 'SELECT' ? 'inkwell-select' : 'inkwell-input')
}

export interface TaskEditorOptions {
  task?: TaskItem | null
  subtasks?: TaskItem[]
  lists: TaskList[]
  tags: TaskTag[]
  defaultListId?: string | null
  onSaved?: (task: TaskDetail) => void
  onChanged?: () => void
  onOpenNote?: (noteId: string) => void
}

export class TaskEditorModal extends Modal {
  plugin: any
  opts: TaskEditorOptions
  task: TaskItem | null
  els: Record<string, any> = {}
  subtasks: TaskItem[] = []
  selectedTagIds = new Set<string>()
  noteId: string | null = null
  noteTitle: string | null = null
  private busy = false
  private deleteArmed = false
  private savedTask: TaskDetail | null = null

  constructor(plugin: any, opts: TaskEditorOptions) {
    super(plugin.app)
    this.plugin = plugin
    this.opts = opts
    this.task = opts.task || null
    this.subtasks = [...(opts.subtasks || [])]
    for (const t of this.task?.tags || []) this.selectedTagIds.add(t.id)
    this.noteId = this.task?.noteId || null
    this.noteTitle = this.task?.noteTitle || null
  }

  onOpen() {
    this.build()
  }

  onClose() {
    this.contentEl.empty()
  }

  private build() {
    const root = this.contentEl
    root.empty()
    root.addClass('inkwell-modal-root')
    const task = this.task
    const editing = !!task

    const head = el('div', 'inkwell-modal-head')
    const mark = el('div', 'inkwell-brand-mark is-sm')
    mark.append(el('span', 'inkwell-brand-drop'))
    const headText = el('div', 'inkwell-modal-head-text')
    const h = el('h2', 'inkwell-modal-title', editing ? '编辑 Inkwell 任务' : '新建 Inkwell 任务')
    const sub = el('div', 'inkwell-modal-sub', editing ? '修改会立即同步到 Inkwell 云端与其它设备' : '任务会保存到 Inkwell 云端，并在网页与 Obsidian 中同步')
    headText.append(h, sub)
    head.append(mark, headText)
    root.append(head)

    const err = el('div', 'inkwell-error')
    err.style.cssText = 'display:none;'
    this.els.error = err
    root.append(err)

    // title
    const titleInput = el('input')
    titleInput.type = 'text'
    titleInput.placeholder = '任务标题'
    titleInput.value = task?.title || ''
    styleInput(titleInput)
    this.els.titleInput = titleInput
    root.append(fieldRow('标题 *', titleInput))

    // notes
    const notesInput = el('textarea')
    notesInput.rows = 3
    notesInput.placeholder = '备注（可选）'
    notesInput.value = task?.notes || ''
    styleInput(notesInput, 'resize:vertical;font-family:inherit;')
    this.els.notesInput = notesInput
    root.append(fieldRow('备注', notesInput))

    // due date + time
    const dueRow = el('div', 'inkwell-date-row')
    const dateInput = el('input')
    dateInput.type = 'date'
    dateInput.value = task ? effectiveDueDate(task) || '' : ''
    styleInput(dateInput)
    const timeInput = el('input')
    timeInput.type = 'time'
    timeInput.value = task ? taskTimeInput(task.dueAt) : ''
    styleInput(timeInput)
    timeInput.classList?.add?.('is-time')
    const quickToday = btn('今天', 'inkwell-btn inkwell-btn-soft inkwell-btn-xs inkwell-quick-btn')
    const quickTomorrow = btn('明天', 'inkwell-btn inkwell-btn-soft inkwell-btn-xs inkwell-quick-btn')
    const quickClear = btn('清除', 'inkwell-btn inkwell-btn-ghost inkwell-btn-xs inkwell-quick-btn')
    const today = todayLocal()
    quickToday.onclick = () => {
      dateInput.value = today
    }
    quickTomorrow.onclick = () => {
      dateInput.value = addDaysLocal(today, 1)
    }
    quickClear.onclick = () => {
      dateInput.value = ''
      timeInput.value = ''
    }
    dueRow.append(dateInput, timeInput, quickToday, quickTomorrow, quickClear)
    this.els.dateInput = dateInput
    this.els.timeInput = timeInput
    root.append(fieldRow('截止日期 / 时间', dueRow))

    // start date
    const startInput = el('input')
    startInput.type = 'date'
    startInput.style.cssText = 'max-width:190px;'
    startInput.value = task?.startDate || ''
    styleInput(startInput)
    this.els.startInput = startInput
    root.append(fieldRow('开始日期（可选）', startInput))

    // priority + list
    const twoCol = el('div')
    twoCol.style.cssText = 'display:flex;gap:12px;flex-wrap:wrap;'
    const priorityWrap = el('div')
    priorityWrap.style.cssText = 'flex:1 1 140px;'
    const prioSelect = el('select')
    for (const p of [0, 1, 2, 3]) {
      const o = el('option', '', TASK_PRIORITY_LABEL[p])
      o.value = String(p)
      prioSelect.append(o)
    }
    prioSelect.value = String(task?.priority ?? 0)
    styleInput(prioSelect)
    priorityWrap.append(fieldRow('优先级', prioSelect))

    const listWrap = el('div')
    listWrap.style.cssText = 'flex:1 1 200px;'
    const listSelect = el('select')
    const lists = this.opts.lists || []
    if (!lists.length) {
      const o = el('option', '', '收集箱')
      o.value = this.opts.defaultListId || ''
      listSelect.append(o)
    }
    for (const l of lists) {
      const o = el('option', '', l.name)
      o.value = l.id
      listSelect.append(o)
    }
    const defaultList = this.optsDefaultList(this.opts)
    listSelect.value = task?.listId || defaultList || lists[0]?.id || ''
    styleInput(listSelect)
    listWrap.append(fieldRow('清单', listSelect))
    twoCol.append(priorityWrap, listWrap)
    root.append(twoCol)
    this.els.prioSelect = prioSelect
    this.els.listSelect = listSelect

    // tags
    const tagsBox = el('div', 'inkwell-tag-box')
    this.els.tagsBox = tagsBox
    const tags = this.opts.tags || []
    if (!tags.length) {
      const hint = el('div', 'inkwell-field-hint', '暂无任务标签（可在下方输入新标签）')
      tagsBox.append(hint)
    }
    this.els.tagButtons = new Map<string, HTMLButtonElement>()
    for (const tag of tags) {
      const tb = btn(tag.name, 'inkwell-tag-pill')
      tb.onclick = () => this.toggleTag(tag.id)
      tagsBox.append(tb)
      this.els.tagButtons.set(tag.id, tb)
    }
    this.paintTagButtons()
    const tagsWrap = el('div')
    tagsWrap.append(tagsBox)
    const newTags = el('input')
    newTags.type = 'text'
    newTags.placeholder = '新增标签，多个用逗号分隔'
    styleInput(newTags)
    this.els.newTagsInput = newTags
    tagsWrap.append(newTags)
    root.append(fieldRow('任务标签', tagsWrap))

    // repeat / review
    const repeatBox = el('div', 'inkwell-form-section')
    repeatBox.append(el('div', 'inkwell-form-section-title', '重复与复习'))
    const modeSelect = el('select')
    for (const [val, label] of [
      ['none', '不循环'],
      ['rrule', '循环（RRULE）'],
      ['review', '艾宾浩斯复习'],
    ] as const) {
      const o = el('option', '', label)
      o.value = val
      modeSelect.append(o)
    }
    modeSelect.value = task?.repeatMode || 'none'
    styleInput(modeSelect, 'max-width:220px;')
    this.els.modeSelect = modeSelect
    repeatBox.append(fieldRow('重复 / 复习', modeSelect))

    const ruleWrap = el('div', 'inkwell-rule-wrap')
    const ruleRow = el('div', 'inkwell-rule-row')
    const presetSelect = el('select')
    for (const p of RRULE_PRESET) {
      const o = el('option', '', p.label)
      o.value = p.id
      presetSelect.append(o)
    }
    const customOpt = el('option', '', '自定义')
    customOpt.value = 'custom'
    presetSelect.append(customOpt)
    const ruleInput = el('input', 'inkwell-input inkwell-rule-input')
    ruleInput.type = 'text'
    ruleInput.placeholder = '例如 FREQ=WEEKLY;BYDAY=MO'
    ruleInput.value = task?.rrule || RRULE_PRESET[0].rule
    presetSelect.value = rrulePresetId(task?.rrule)
    presetSelect.onchange = () => {
      const p = RRULE_PRESET.find((x) => x.id === presetSelect.value)
      if (p) ruleInput.value = p.rule
    }
    ruleRow.append(presetSelect, ruleInput)
    ruleWrap.append(ruleRow)

    const fromRow = el('div', 'inkwell-rule-row is-subtle')
    const fromLabel = el('span', '', '下一次从')
    const repeatFrom = el('select')
    for (const [val, label] of [
      ['completion', '完成当天起算'],
      ['due', '按到期日起算'],
    ] as const) {
      const o = el('option', '', label)
      o.value = val
      repeatFrom.append(o)
    }
    repeatFrom.value = task?.repeatFrom || 'completion'
    fromRow.append(fromLabel, repeatFrom)
    ruleWrap.append(fromRow)
    this.els.presetSelect = presetSelect
    this.els.ruleInput = ruleInput
    this.els.repeatFrom = repeatFrom
    this.els.ruleWrap = ruleWrap

    presetSelect.className = 'inkwell-select inkwell-rule-preset'
    repeatFrom.className = 'inkwell-select inkwell-rule-from'

    const reviewHint = el('div', 'inkwell-field-hint inkwell-review-hint', '艾宾浩斯复习会自动附加「艾宾浩斯」标签；勾选时点「记得 / 忘了」推进档位，未选截止日期时默认今天。')
    this.els.reviewHint = reviewHint
    repeatBox.append(ruleWrap, reviewHint)
    root.append(repeatBox)

    const syncRepeat = () => {
      const mode = modeSelect.value
      ruleWrap.style.display = mode === 'rrule' ? 'block' : 'none'
      reviewHint.style.display = mode === 'review' ? 'block' : 'none'
    }
    modeSelect.onchange = syncRepeat
    syncRepeat()

    // linked note
    const linkRow = el('div', 'inkwell-link-row')
    const linkText = el('span', 'inkwell-link-text', '未关联笔记')
    const btnLinkCurrent = btn('关联当前笔记', 'inkwell-btn inkwell-btn-soft inkwell-btn-xs')
    const btnOpenLink = btn('打开', 'inkwell-btn inkwell-btn-xs')
    const btnClearLink = btn('清除关联', 'inkwell-btn inkwell-btn-ghost inkwell-btn-xs')
    btnLinkCurrent.onclick = () => {
      const id = this.plugin.getActiveNoteId?.()
      if (!id) {
        new Notice('当前打开的笔记尚未同步到 Inkwell，无法关联')
        return
      }
      this.noteId = id
      this.noteTitle = this.plugin.data.state.notes?.[id]?.title || id
      this.renderLinkInfo()
    }
    btnOpenLink.onclick = () => {
      if (this.noteId) this.opts.onOpenNote?.(this.noteId)
    }
    btnClearLink.onclick = () => {
      this.noteId = null
      this.noteTitle = null
      this.renderLinkInfo()
    }
    linkRow.append(linkText, btnLinkCurrent, btnOpenLink, btnClearLink)
    this.els.linkText = linkText
    this.els.btnOpenLink = btnOpenLink
    this.els.btnClearLink = btnClearLink
    this.renderLinkInfo()
    root.append(fieldRow('关联笔记', linkRow))

    // subtasks (editing only)
    if (editing) {
      const subBox = el('div', 'inkwell-form-section inkwell-subtask-box')
      const subHead = el('div', 'inkwell-form-section-title inkwell-subtask-head', `子任务（${this.subtasks.length}）`)
      this.els.subHead = subHead
      const subList = el('div', 'inkwell-subtask-list')
      this.els.subList = subList
      const addRow = el('div', 'inkwell-subtask-add')
      const subInput = el('input', 'inkwell-input')
      subInput.type = 'text'
      subInput.placeholder = '添加子任务'
      const subAdd = btn('添加', 'inkwell-btn inkwell-btn-soft inkwell-btn-sm')
      subAdd.onclick = () => void this.addSubtask()
      addRow.append(subInput, subAdd)
      this.els.subInput = subInput
      this.els.subAdd = subAdd
      subBox.append(subHead, subList, addRow)
      root.append(subBox)
      this.renderSubtasks()
    }

    // footer
    const footer = el('div', 'inkwell-modal-footer')
    const status = el('span', 'inkwell-modal-status', '')
    this.els.status = status
    const btnDelete = btn('删除', 'inkwell-btn inkwell-btn-danger')
    btnDelete.onclick = () => void this.handleDeleteClick()
    this.els.btnDelete = btnDelete
    const btnCancel = btn('取消', 'inkwell-btn')
    btnCancel.onclick = () => this.close()
    const btnSave = btn('保存', 'inkwell-btn inkwell-btn-primary mod-cta')
    btnSave.onclick = () => void this.save()
    this.els.btnSave = btnSave
    if (editing) footer.append(btnDelete)
    footer.append(status, btnCancel, btnSave)
    root.append(footer)
  }

  private optsDefaultList(opts: TaskEditorOptions): string | null {
    return opts.defaultListId || opts.lists.find((l) => l.isDefault)?.id || opts.lists[0]?.id || null
  }

  private renderLinkInfo() {
    const txt = this.els.linkText
    if (!txt) return
    txt.textContent = this.noteId ? `关联：《${this.noteTitle || this.noteId}》` : '未关联笔记'
    if (this.els.btnOpenLink) this.els.btnOpenLink.style.display = this.noteId ? '' : 'none'
    if (this.els.btnClearLink) this.els.btnClearLink.style.display = this.noteId ? '' : 'none'
  }

  toggleTag(id: string) {
    if (this.selectedTagIds.has(id)) this.selectedTagIds.delete(id)
    else this.selectedTagIds.add(id)
    this.paintTagButtons()
  }

  private paintTagButtons() {
    const map = this.els.tagButtons as Map<string, HTMLButtonElement> | undefined
    if (!map) return
    const tags = this.opts.tags || []
    for (const [id, button] of map) {
      const tag = tags.find((x) => x.id === id)
      const active = this.selectedTagIds.has(id)
      const color = tag?.color || '#6366f1'
      button.className = 'inkwell-tag-pill' + (active ? ' is-active' : '')
      button.style.cssText = active
        ? `--tag-color:${color};background:color-mix(in srgb,${color} 20%,var(--background-primary));border-color:${color};color:var(--text-normal);font-weight:650;`
        : ''
    }
  }

  private renderSubtasks() {
    const list = this.els.subList
    if (!list) return
    list.empty()
    if (this.els.subHead) this.els.subHead.textContent = `子任务（${this.subtasks.length}）`
    if (!this.subtasks.length) {
      list.append(el('div', 'inkwell-field-hint', '暂无子任务'))
      return
    }
    for (const sub of this.subtasks) {
      const row = el('div', 'inkwell-subtask-row')
      const done = sub.status === 'done'
      const check = btn(done ? '✓' : '', 'inkwell-check inkwell-check-sm' + (done ? ' is-done' : ''))
      check.onclick = () => void this.toggleSubtask(sub)
      const title = el('span', 'inkwell-subtask-title' + (done ? ' is-done' : ''), sub.title)
      const del = btn('删除', 'inkwell-btn inkwell-btn-ghost inkwell-btn-xs')
      del.onclick = () => void this.deleteSubtask(sub)
      row.append(check, title, del)
      list.append(row)
    }
  }

  async addSubtask() {
    if (!this.task) return
    const input = this.els.subInput
    const title = String(input?.value || '').trim()
    if (!title) return
    input.value = ''
    try {
      const created = await this.plugin.getClient().createTask({
        title,
        parentId: this.task.id,
        listId: this.els.listSelect?.value || null,
      })
      this.subtasks.push(created as unknown as TaskItem)
      this.renderSubtasks()
      this.opts.onChanged?.()
    } catch (e: any) {
      this.showError(e?.message || String(e))
    }
  }

  async toggleSubtask(sub: TaskItem) {
    try {
      const res = await this.plugin.getClient().completeTask(sub.id, sub.status !== 'done', todayLocal())
      const idx = this.subtasks.findIndex((x) => x.id === sub.id)
      if (idx >= 0) this.subtasks[idx] = res.task as unknown as TaskItem
      this.renderSubtasks()
      this.opts.onChanged?.()
    } catch (e: any) {
      this.showError(e?.message || String(e))
    }
  }

  async deleteSubtask(sub: TaskItem) {
    try {
      await this.plugin.getClient().deleteTask(sub.id)
      this.subtasks = this.subtasks.filter((x) => x.id !== sub.id)
      this.renderSubtasks()
      this.opts.onChanged?.()
    } catch (e: any) {
      this.showError(e?.message || String(e))
    }
  }

  private showError(msg: string) {
    const err = this.els.error
    if (!err) {
      new Notice(msg)
      return
    }
    err.textContent = msg
    err.style.display = 'block'
  }

  private clearError() {
    const err = this.els.error
    if (err) err.style.display = 'none'
  }

  private buildPayload(): Record<string, any> | null {
    const e = this.els
    const title = String(e.titleInput?.value || '').trim()
    if (!title) {
      this.showError('请填写任务标题')
      return null
    }
    const date = String(e.dateInput?.value || '').trim()
    const time = String(e.timeInput?.value || '').trim()
    if (time && !date) {
      this.showError('填写时间时请先选择截止日期')
      return null
    }
    const dueAt = date && time ? combineLocalDateTime(date, time) : null
    const mode = String(e.modeSelect?.value || 'none')
    if (mode === 'rrule' && !String(e.ruleInput?.value || '').trim()) {
      this.showError('请填写循环规则（例如 FREQ=WEEKLY）')
      return null
    }
    const newTagNames = String(e.newTagsInput?.value || '')
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean)
    const tagIds = [...this.selectedTagIds]
    const payload: Record<string, any> = {
      title,
      notes: String(e.notesInput?.value || ''),
      priority: Number(e.prioSelect?.value || 0),
      listId: e.listSelect?.value || null,
      dueDate: date || null,
      dueAt,
      startDate: String(e.startInput?.value || '').trim() || null,
      repeatMode: mode,
      repeatFrom: String(e.repeatFrom?.value || 'completion'),
      noteId: this.noteId,
      tagIds,
      tagNames: newTagNames,
    }
    if (mode === 'rrule') payload.rrule = String(e.ruleInput?.value || '').trim()
    else payload.rrule = null
    return payload
  }

  async save() {
    if (this.busy) return null
    this.clearError()
    const payload = this.buildPayload()
    if (!payload) return null
    this.busy = true
    if (this.els.btnSave) this.els.btnSave.disabled = true
    if (this.els.status) this.els.status.textContent = '保存中…'
    try {
      const client = this.plugin.getClient()
      const result = this.task
        ? await client.updateTask(this.task.id, payload)
        : await client.createTask(payload)
      this.savedTask = result
      this.opts.onSaved?.(result)
      new Notice(this.task ? `已保存任务《${result.title}》` : `已创建任务《${result.title}》`)
      this.close()
      return result
    } catch (e: any) {
      const msg = e?.code === 'INSUFFICIENT_SCOPE' || e?.status === 403 ? '访问令牌缺少 tasks:write 权限：请在 Inkwell 设置 → Obsidian 同步 重新生成令牌并更新插件设置。' : e?.message || String(e)
      this.showError(msg)
      if (this.els.status) this.els.status.textContent = ''
      return null
    } finally {
      this.busy = false
      if (this.els.btnSave) this.els.btnSave.disabled = false
    }
  }

  async deleteTask() {
    if (!this.task || this.busy) return false
    this.busy = true
    try {
      await this.plugin.getClient().deleteTask(this.task.id)
      new Notice(`已删除任务《${this.task.title}》（已移入回收站）`)
      this.opts.onChanged?.()
      this.close()
      return true
    } catch (e: any) {
      this.showError(e?.message || String(e))
      return false
    } finally {
      this.busy = false
    }
  }

  private async handleDeleteClick() {
    if (!this.deleteArmed) {
      this.deleteArmed = true
      if (this.els.btnDelete) this.els.btnDelete.textContent = '再次点击确认删除'
      return
    }
    this.deleteArmed = false
    await this.deleteTask()
  }
}
