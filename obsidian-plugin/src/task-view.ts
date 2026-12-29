import { ItemView, Notice } from 'obsidian'
import type { TaskItem, TaskList, TaskTag } from '../../shared/task-types'
import { TASK_PRIORITY_LABEL } from '../../shared/task-types'
import {
  TASK_VIEWS,
  effectiveDueDate,
  filterAndGroupTasks,
  formatDueBadge,
  isOverdueTask,
  notesPreview,
  taskViewCounts,
  todayLocal,
  type TaskView,
} from './task-utils'
import { TaskEditorModal } from './task-modal'

export const VIEW_TYPE_INKWELL_TASKS = 'inkwell-tasks-view'

type TaskMode = TaskView | 'trash'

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

function fmtTime(ts: number): string {
  if (!ts) return '—'
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export class InkwellTasksView extends ItemView {
  plugin: any
  tasks: TaskItem[] = []
  lists: TaskList[] = []
  groups: { id: string; name: string }[] = []
  tags: TaskTag[] = []
  trash: TaskItem[] = []
  view: TaskMode = 'all'
  listFilter: string | null = null
  tagFilter: string | null = null
  query = ''
  loadedAt = 0
  loading = false
  error = ''
  els: Record<string, any> = {}
  rows = new Map<string, any>()
  lastModal: TaskEditorModal | null = null
  private timer: any = null
  private busyIds = new Set<string>()
  private renderSeq = 0

  constructor(leaf: any, plugin: any) {
    super(leaf)
    this.plugin = plugin
  }

  getViewType(): string {
    return VIEW_TYPE_INKWELL_TASKS
  }

  getDisplayText(): string {
    return 'Inkwell 任务'
  }

  getIcon(): string {
    return 'list-todo'
  }

  async onOpen() {
    this.build()
    await this.refresh(true)
    this.timer = window.setInterval(() => {
      if (this.loading) return
      // Skip polling while Obsidian is hidden/backgrounded; refresh() runs on open and manual refresh.
      if (typeof document !== 'undefined' && (document as any).visibilityState === 'hidden') return
      void this.refresh(true)
    }, 30000)
  }

  async onClose() {
    if (this.timer !== null) {
      window.clearInterval(this.timer)
      this.timer = null
    }
    this.contentEl.empty()
  }

  private build() {
    const root = this.contentEl
    root.empty()
    root.addClass('inkwell-tasks-view')
    this.els = {}

    const header = el('div', 'inkwell-card inkwell-hero')
    const headRow = el('div', 'inkwell-brand-row')
    const mark = el('div', 'inkwell-brand-mark is-sm')
    mark.append(el('span', 'inkwell-brand-drop'))
    const brandText = el('div', 'inkwell-brand-text')
    brandText.append(el('div', 'inkwell-eyebrow', 'INKWELL TASKS'))
    const title = el('div', 'inkwell-title', 'Inkwell 任务')
    brandText.append(title)
    const headActions = el('div', 'inkwell-section-actions')
    const btnRefresh = btn('刷新', 'inkwell-btn inkwell-btn-ghost inkwell-btn-xs')
    btnRefresh.title = '刷新任务'
    btnRefresh.onclick = () => void this.refresh(true)
    const btnNew = btn('＋ 新建', 'inkwell-btn inkwell-btn-primary inkwell-btn-xs')
    btnNew.onclick = () => this.openEditor(null)
    headActions.append(btnRefresh, btnNew)
    headRow.append(mark, brandText, headActions)
    header.append(headRow)
    root.append(header)

    const summary = el('div', 'inkwell-task-summary')
    header.append(summary)

    const chipsBox = el('div', 'inkwell-chips')
    root.append(chipsBox)

    const filtersRow = el('div', 'inkwell-filters')
    const listSelect = el('select', 'inkwell-control')
    listSelect.setAttribute('aria-label', '按清单筛选')
    listSelect.onchange = () => {
      this.listFilter = listSelect.value || null
      this.render()
    }
    const tagSelect = el('select', 'inkwell-control')
    tagSelect.setAttribute('aria-label', '按标签筛选')
    tagSelect.onchange = () => {
      this.tagFilter = tagSelect.value || null
      this.render()
    }
    const searchInput = el('input', 'inkwell-control is-search')
    searchInput.type = 'search'
    searchInput.placeholder = '搜索任务…'
    searchInput.oninput = () => {
      this.query = searchInput.value || ''
      this.render()
    }
    filtersRow.append(listSelect, tagSelect, searchInput)
    root.append(filtersRow)

    const errorBox = el('div', 'inkwell-error')
    errorBox.style.cssText = 'display:none;'
    root.append(errorBox)

    const bodyBox = el('div', 'inkwell-task-body')
    root.append(bodyBox)

    const footer = el('div', 'inkwell-panel-footer')
    footer.textContent = '数据来自 Inkwell 云端任务（不写入本地 Vault）；打开本面板时每 30 秒自动刷新。'
    root.append(footer)

    this.els = { title, summary, chipsBox, filtersRow, listSelect, tagSelect, searchInput, errorBox, bodyBox, footer, btnRefresh, btnNew }
  }

  async refresh(silent = false) {
    if (this.loading) return
    this.loading = true
    const seq = ++this.renderSeq
    if (!silent && this.els.summary) this.els.summary.textContent = '加载任务中…'
    try {
      const client = this.plugin.getClient()
      const [boot, trash] = await Promise.all([
        client.getTasksBootstrap(),
        this.view === 'trash' ? client.listTaskTrash().catch(() => []) : Promise.resolve([]),
      ])
      if (seq !== this.renderSeq) return
      this.tasks = boot.tasks || []
      this.lists = boot.lists || []
      this.tags = boot.tags || []
      this.groups = boot.groups || []
      this.trash = trash || []
      this.loadedAt = Date.now()
      this.error = ''
    } catch (e: any) {
      if (seq !== this.renderSeq) return
      this.error = this.formatError(e)
    } finally {
      if (seq === this.renderSeq) {
        this.loading = false
        this.render()
      }
    }
  }

  private formatError(e: any): string {
    if (e?.code === 'INSUFFICIENT_SCOPE' || e?.status === 403) {
      return '当前访问令牌缺少任务权限（tasks:read / tasks:write）。\n请到 Inkwell → 设置 → Obsidian 同步，重新生成专用令牌，并把新的 ink_pat_ 令牌填到本插件设置中。'
    }
    return e?.message || String(e)
  }

  async setView(v: TaskMode) {
    this.view = v
    if (v === 'trash') await this.refresh(true)
    else this.render()
  }

  render() {
    if (!this.els.bodyBox) return
    const e = this.els
    const today = todayLocal()
    const topTasks = this.tasks.filter((t) => !t.parentId)
    const doneCount = topTasks.filter((t) => t.status === 'done').length
    const activeTop = topTasks.filter((t) => t.status !== 'done' && t.status !== 'cancelled')
    const todayCount = activeTop.filter((t) => {
      const d = effectiveDueDate(t)
      return d === today || isOverdueTask(t, today)
    }).length
    const overdueCount = activeTop.filter((t) => isOverdueTask(t, today)).length
    if (this.view === 'trash') {
      e.summary.textContent = `回收站 ${this.trash.length} 个任务${this.loadedAt ? ` · 更新 ${fmtTime(this.loadedAt)}` : ''}`
    } else {
      e.summary.textContent = `待办 ${activeTop.length} · 今日/逾期 ${todayCount} · 逾期 ${overdueCount} · 已完成 ${doneCount}${this.loadedAt ? ` · 更新 ${fmtTime(this.loadedAt)}` : ''}`
    }

    // error banner
    if (this.error) {
      e.errorBox.textContent = this.error
      e.errorBox.style.display = 'block'
    } else {
      e.errorBox.style.display = 'none'
      e.errorBox.textContent = ''
    }

    this.renderChips()
    this.renderFilters()
    e.filtersRow.style.display = this.view === 'trash' ? 'none' : 'flex'

    e.bodyBox.empty()
    this.rows.clear()

    if (this.view === 'trash') {
      this.renderTrash()
      return
    }
    const grouped = filterAndGroupTasks(this.tasks, {
      view: this.view,
      listFilter: this.listFilter,
      tagFilter: this.tagFilter,
      query: this.query,
      today,
    })
    if (!grouped.total) {
      e.bodyBox.append(el('div', 'inkwell-empty', this.emptyText()))
      return
    }
    for (const g of grouped.groups) {
      const gh = el('div', 'inkwell-group-head' + (g.key === 'overdue' ? ' is-overdue' : ''), `${g.title} (${g.items.length})`)
      e.bodyBox.append(gh)
      for (const task of g.items) e.bodyBox.append(this.buildRow(task, today))
    }
  }

  private emptyText(): string {
    if (this.query.trim() || this.listFilter || this.tagFilter) return '没有匹配当前筛选条件的任务'
    switch (this.view) {
      case 'today':
        return '今天没有待办任务'
      case 'tomorrow':
        return '明天没有任务'
      case 'week':
        return '本周暂无任务'
      case 'upcoming':
        return '没有即将到来的任务'
      case 'overdue':
        return '没有逾期任务'
      case 'completed':
        return '暂无已完成任务'
      default:
        return '暂无任务，点击右上角「新建」创建'
    }
  }

  private renderChips() {
    const box = this.els.chipsBox
    if (!box) return
    box.empty()
    const counts = this.view === 'trash' ? null : taskViewCounts(this.tasks, { listFilter: this.listFilter, tagFilter: this.tagFilter, query: this.query })
    const modes: { id: TaskMode; label: string; count: number }[] = [
      ...TASK_VIEWS.map((v) => ({ id: v.id as TaskMode, label: v.label, count: counts ? counts[v.id] : 0 })),
      { id: 'trash', label: '回收站', count: this.trash.length },
    ]
    this.els.chips = {}
    for (const m of modes) {
      const active = this.view === m.id
      const chip = btn(`${m.label} ${m.count}`, 'inkwell-chip' + (active ? ' is-active' : ''))
      chip.onclick = () => void this.setView(m.id)
      box.append(chip)
      this.els.chips[m.id] = chip
    }
  }

  private renderFilters() {
    const e = this.els
    const listSel = e.listSelect
    const tagSel = e.tagSelect
    if (listSel) {
      listSel.empty()
      const all = el('option', '', '全部清单')
      all.value = ''
      listSel.append(all)
      for (const l of this.lists) {
        const o = el('option', '', l.name)
        o.value = l.id
        listSel.append(o)
      }
      listSel.value = this.listFilter || ''
    }
    if (tagSel) {
      tagSel.empty()
      const all = el('option', '', '全部标签')
      all.value = ''
      tagSel.append(all)
      for (const t of this.tags) {
        const o = el('option', '', `#${t.name}`)
        o.value = t.id
        tagSel.append(o)
      }
      tagSel.value = this.tagFilter || ''
    }
    if (e.searchInput && e.searchInput.value !== this.query) e.searchInput.value = this.query
  }

  private buildRow(task: TaskItem, today: string): HTMLElement {
    const refs: any = { task }
    const done = task.status === 'done'
    const row = el('div', 'inkwell-task-row' + (done ? ' is-done' : '') + (isOverdueTask(task, today) ? ' is-overdue' : '') + (task.priority === 3 ? ' is-priority-3' : task.priority === 2 ? ' is-priority-2' : ''))

    if (task.repeatMode === 'review' && !done) {
      const reviewBox = el('div', 'inkwell-review-box')
      const remember = btn('记得', 'inkwell-review-btn is-remember')
      remember.title = '记得：推进到下一档复习'
      remember.onclick = () => void this.reviewTask(task.id, 'remember')
      const forgot = btn('忘了', 'inkwell-review-btn is-forgot')
      forgot.title = '忘了：重置到第 1 档（明天再复习）'
      forgot.onclick = () => void this.reviewTask(task.id, 'forgot')
      reviewBox.append(remember, forgot)
      row.append(reviewBox)
      refs.remember = remember
      refs.forgot = forgot
    } else {
      const check = btn(done ? '✓' : '□', 'inkwell-check' + (done ? ' is-done' : ''))
      check.setAttribute('aria-label', done ? '标记为未完成' : '标记为已完成')
      check.title = done ? '标记为未完成' : '标记为已完成'
      check.onclick = () => void this.toggleComplete(task)
      row.append(check)
      refs.check = check
    }

    const main = el('div', 'inkwell-task-main')
    const titleEl = el('div', 'inkwell-task-title', task.title)
    titleEl.style.cssText = done ? 'text-decoration:line-through;' : ''
    titleEl.title = '点击编辑任务'
    titleEl.onclick = () => this.openEditor(task)
    main.append(titleEl)
    refs.title = titleEl

    const preview = notesPreview(task.notes, 140)
    if (preview) main.append(el('div', 'inkwell-task-notes', preview))

    const meta = el('div', 'inkwell-task-meta')
    const badge = formatDueBadge(task, today)
    if (badge) {
      const due = el('span', 'inkwell-due' + (badge.overdue ? ' is-overdue' : badge.isToday ? ' is-today' : ''), badge.text)
      due.title = '截止日期'
      meta.append(due)
      refs.due = due
    }
    if (task.priority > 0) {
      const pc = task.priority === 3 ? ' is-high' : task.priority === 2 ? ' is-mid' : ''
      meta.append(el('span', 'inkwell-prio' + pc, `优先级 ${TASK_PRIORITY_LABEL[task.priority] || task.priority}`))
    }
    if (task.repeatMode === 'rrule') {
      const rep = el('span', 'inkwell-mode-chip', '循环')
      rep.title = task.rrule || ''
      meta.append(rep)
    }
    if (task.repeatMode === 'review') {
      const rev = el('span', 'inkwell-mode-chip is-review', `复习 · 第 ${task.reviewStage + 1} 档`)
      if (task.reviewIntervalDays) rev.title = `本轮间隔 ${task.reviewIntervalDays} 天`
      meta.append(rev)
    }
    if (task.subtaskTotal > 0) {
      meta.append(el('span', 'inkwell-subtask-count', `子任务 ${task.subtaskDone}/${task.subtaskTotal}`))
    }
    for (const tag of task.tags) {
      const color = /^#[0-9a-fA-F]{3,8}$/.test(tag.color || '') ? tag.color : '#6366f1'
      const t = el('span', 'inkwell-task-tag', tag.name)
      t.style.cssText = `background:${color}22;color:${color};`
      meta.append(t)
    }
    if (task.listName) {
      meta.append(el('span', 'inkwell-task-list', task.listName))
    }
    if (task.noteId) {
      const link = btn('笔记', 'inkwell-btn inkwell-btn-soft inkwell-btn-xs')
      link.title = `打开关联笔记：${task.noteTitle || task.noteId}`
      link.onclick = () => this.openLinkedNote(task)
      meta.append(link)
      refs.noteLink = link
    }
    main.append(meta)
    refs.meta = meta
    row.append(main)

    const actions = el('div', 'inkwell-row-actions')
    const edit = btn('编辑', 'inkwell-btn inkwell-btn-ghost inkwell-btn-xs')
    edit.onclick = () => this.openEditor(task)
    actions.append(edit)
    row.append(actions)
    refs.edit = edit
    refs.row = row
    this.rows.set(task.id, refs)
    return row
  }

  private renderTrash() {
    if (!this.trash.length) {
      this.els.bodyBox.append(el('div', 'inkwell-empty', '回收站为空'))
      return
    }
    for (const task of this.trash) {
      const row = el('div', 'inkwell-trash-row')
      const main = el('div', 'inkwell-task-main')
      const t = el('div', 'inkwell-trash-title', task.title)
      const meta = el('div', 'inkwell-trash-meta', [task.listName || '', task.priority > 0 ? `优先级 ${TASK_PRIORITY_LABEL[task.priority]}` : ''].filter(Boolean).join(' · '))
      main.append(t, meta)
      const restore = btn('恢复', 'inkwell-btn inkwell-btn-soft inkwell-btn-xs')
      restore.onclick = () => void this.restoreTask(task.id)
      const purge = btn('永久删除', 'inkwell-btn inkwell-btn-danger inkwell-btn-xs')
      purge.onclick = () => {
        if (!(purge as any).__armed) {
          ;(purge as any).__armed = true
          purge.textContent = '确认永久删除'
          return
        }
        void this.purgeTask(task.id)
      }
      row.append(main, restore, purge)
      this.els.bodyBox.append(row)
      this.rows.set(task.id, { task, restore, purge, row, trash: true })
    }
  }

  async toggleComplete(task: TaskItem) {
    if (this.busyIds.has(task.id)) return
    this.busyIds.add(task.id)
    try {
      const wantDone = task.status !== 'done'
      const res = await this.plugin.getClient().completeTask(task.id, wantDone, todayLocal())
      if (wantDone) new Notice(res.next ? `已完成《${task.title}》，并生成下一次循环` : `已完成《${task.title}》`)
      else new Notice(`已取消完成《${task.title}》`)
      await this.refresh(true)
    } catch (e: any) {
      new Notice(this.formatError(e))
    } finally {
      this.busyIds.delete(task.id)
    }
  }

  async reviewTask(id: string, result: 'remember' | 'forgot') {
    if (this.busyIds.has(id)) return
    this.busyIds.add(id)
    try {
      const task = await this.plugin.getClient().reviewTask(id, result, todayLocal())
      new Notice(`已记录复习（${result === 'remember' ? '记得' : '忘了'}）· 第 ${task.reviewStage + 1} 档${task.dueDate ? ` · 下次 ${task.dueDate}` : ''}`)
      await this.refresh(true)
    } catch (e: any) {
      new Notice(this.formatError(e))
    } finally {
      this.busyIds.delete(id)
    }
  }

  async restoreTask(id: string) {
    try {
      await this.plugin.getClient().restoreTask(id)
      new Notice('任务已恢复')
      await this.refresh(true)
    } catch (e: any) {
      new Notice(this.formatError(e))
    }
  }

  async purgeTask(id: string) {
    try {
      await this.plugin.getClient().deleteTask(id, true)
      new Notice('任务已永久删除')
      await this.refresh(true)
    } catch (e: any) {
      new Notice(this.formatError(e))
    }
  }

  openEditor(task: TaskItem | null): TaskEditorModal {
    const subtasks = task ? this.tasks.filter((t) => t.parentId === task.id) : []
    const modal = new TaskEditorModal(this.plugin, {
      task,
      subtasks,
      lists: this.lists,
      tags: this.tags,
      defaultListId: this.listFilter || this.lists.find((l) => l.isDefault)?.id || this.lists[0]?.id || null,
      onSaved: () => {
        void this.refresh(true)
      },
      onChanged: () => {
        void this.refresh(true)
      },
      onOpenNote: (noteId) => this.openLinkedNote({ noteId } as TaskItem),
    })
    this.lastModal = modal
    modal.open()
    return modal
  }

  openLinkedNote(task: Pick<TaskItem, 'noteId'>) {
    const noteId = task.noteId
    if (!noteId) return
    const mapping = this.plugin.data.state.notes?.[noteId]
    if (mapping?.path) {
      void this.plugin.openVaultPath(mapping.path)
    } else {
      new Notice('关联笔记尚未同步到本地 Obsidian')
    }
  }
}
