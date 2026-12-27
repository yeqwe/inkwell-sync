import type { TaskItem } from '../../shared/task-types'

export type TaskView = 'today' | 'tomorrow' | 'week' | 'upcoming' | 'overdue' | 'all' | 'completed'

export const TASK_VIEWS: { id: TaskView; label: string }[] = [
  { id: 'today', label: '今天' },
  { id: 'tomorrow', label: '明天' },
  { id: 'week', label: '本周' },
  { id: 'upcoming', label: '即将' },
  { id: 'overdue', label: '逾期' },
  { id: 'all', label: '全部' },
  { id: 'completed', label: '已完成' },
]

export const RRULE_PRESET: { id: string; label: string; rule: string }[] = [
  { id: 'daily', label: '每天', rule: 'FREQ=DAILY' },
  { id: 'weekly', label: '每周', rule: 'FREQ=WEEKLY' },
  { id: 'monthly', label: '每月', rule: 'FREQ=MONTHLY' },
  { id: 'yearly', label: '每年', rule: 'FREQ=YEARLY' },
]

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** local date of an epoch-ms timestamp: YYYY-MM-DD */
export function localYmd(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export function todayLocal(now = Date.now()): string {
  return localYmd(now)
}

export function addDaysLocal(ymd: string, n: number): string {
  const [y, m, d] = ymd.split('-').map(Number)
  return localYmd(new Date(y, m - 1, d + n).getTime())
}

export function effectiveDueDate(t: Pick<TaskItem, 'dueDate' | 'dueAt'>): string | null {
  return t.dueAt ? localYmd(t.dueAt) : t.dueDate || null
}

export function isOverdueTask(t: Pick<TaskItem, 'status' | 'dueDate' | 'dueAt'>, today = todayLocal(), now = Date.now()): boolean {
  if (t.status === 'done' || t.status === 'cancelled') return false
  if (t.dueAt) return t.dueAt < now
  return !!t.dueDate && t.dueDate < today
}

export function formatDueBadge(
  t: Pick<TaskItem, 'status' | 'dueDate' | 'dueAt'>,
  today = todayLocal(),
  now = Date.now(),
): { text: string; overdue: boolean; isToday: boolean } | null {
  const d = effectiveDueDate(t)
  if (!d) return null
  const overdue = isOverdueTask(t, today, now)
  let label: string
  if (d === today) label = '今天'
  else if (d === addDaysLocal(today, 1)) label = '明天'
  else if (d === addDaysLocal(today, -1)) label = '昨天'
  else if (d.slice(0, 4) === String(new Date(now).getFullYear())) label = d.slice(5)
  else label = d
  if (t.dueAt) {
    const dt = new Date(t.dueAt)
    label += ` ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`
  }
  return { text: label, overdue, isToday: d === today }
}

/** Combine local YYYY-MM-DD + HH:mm into epoch ms; null when invalid. */
export function combineLocalDateTime(ymd: string, hhmm: string): number | null {
  if (!ymd) return null
  const [y, m, d] = ymd.split('-').map(Number)
  let hh = 0
  let mm = 0
  if (hhmm) {
    const parts = hhmm.split(':').map(Number)
    hh = parts[0]
    mm = parts[1]
  }
  if (![y, m, d, hh, mm].every((n) => Number.isFinite(n))) return null
  const t = new Date(y, m - 1, d, hh, mm, 0, 0).getTime()
  return Number.isFinite(t) ? t : null
}

export function taskTimeInput(ms: number | null | undefined): string {
  if (!ms) return ''
  const d = new Date(ms)
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export interface TaskGroup {
  key: string
  title: string
  items: TaskItem[]
}

export interface TaskGroupResult {
  groups: TaskGroup[]
  total: number
}

function matchesFilters(t: TaskItem, opts: { listFilter?: string | null; tagFilter?: string | null; query?: string }): boolean {
  if (opts.listFilter && t.listId !== opts.listFilter) return false
  if (opts.tagFilter && !t.tags.some((tg) => tg.id === opts.tagFilter)) return false
  const q = (opts.query || '').trim().toLowerCase()
  if (q) {
    const hay = `${t.title} ${t.notes || ''} ${t.tags.map((x) => x.name).join(' ')} ${t.listName || ''}`.toLowerCase()
    if (!hay.includes(q)) return false
  }
  return true
}

function sortSmart(arr: TaskItem[]): TaskItem[] {
  const dueOf = (t: TaskItem) => effectiveDueDate(t)
  return arr.slice().sort((a, b) => {
    const da = dueOf(a) || '9999-99-99'
    const db = dueOf(b) || '9999-99-99'
    if (da !== db) return da < db ? -1 : 1
    const ta = a.dueAt ?? Number.MAX_SAFE_INTEGER
    const tb = b.dueAt ?? Number.MAX_SAFE_INTEGER
    if (ta !== tb) return ta - tb
    if (b.priority !== a.priority) return b.priority - a.priority
    return a.createdAt - b.createdAt || a.sortOrder - b.sortOrder
  })
}

/** Pure grouping used by the Obsidian task panel (mirrors the web smart views). */
export function filterAndGroupTasks(
  tasks: TaskItem[],
  opts: { view: TaskView; listFilter?: string | null; tagFilter?: string | null; query?: string; today?: string },
): TaskGroupResult {
  const today = opts.today || todayLocal()
  const tomorrow = addDaysLocal(today, 1)
  const weekEnd = addDaysLocal(today, 7)
  const top = tasks.filter((t) => !t.parentId && matchesFilters(t, opts))
  const active = top.filter((t) => t.status !== 'done' && t.status !== 'cancelled')
  const doneList = top
    .filter((t) => t.status === 'done')
    .sort((a, b) => (b.completedAt || b.updatedAt) - (a.completedAt || a.updatedAt))
  const dueOf = (t: TaskItem) => effectiveDueDate(t)
  const pastDue = (t: TaskItem) => {
    const d = dueOf(t)
    return !!d && d < today
  }

  let pool: TaskItem[]
  if (opts.view === 'completed') pool = doneList
  else if (opts.view === 'today') pool = active.filter((t) => pastDue(t) || dueOf(t) === today)
  else if (opts.view === 'tomorrow') pool = active.filter((t) => dueOf(t) === tomorrow)
  else if (opts.view === 'week') pool = active.filter((t) => !!dueOf(t) && (dueOf(t) as string) >= today && (dueOf(t) as string) <= weekEnd)
  else if (opts.view === 'overdue') pool = active.filter((t) => pastDue(t))
  else if (opts.view === 'upcoming') pool = active.filter((t) => !!dueOf(t) && (dueOf(t) as string) > today)
  else pool = active

  if (opts.view === 'completed') {
    return { groups: pool.length ? [{ key: 'completed', title: '已完成', items: pool }] : [], total: pool.length }
  }

  const gOverdue = pool.filter((t) => pastDue(t))
  const gToday = pool.filter((t) => !pastDue(t) && dueOf(t) === today)
  const gTomorrow = pool.filter((t) => !pastDue(t) && dueOf(t) === tomorrow)
  const gWeek = pool.filter((t) => !pastDue(t) && !!dueOf(t) && (dueOf(t) as string) > tomorrow && (dueOf(t) as string) <= weekEnd)
  const gLater = pool.filter((t) => !pastDue(t) && !!dueOf(t) && (dueOf(t) as string) > weekEnd)
  const gNoDate = pool.filter((t) => !dueOf(t) && !pastDue(t))

  const groups = [
    { key: 'overdue', title: '已逾期', items: sortSmart(gOverdue) },
    { key: 'today', title: '今天', items: sortSmart(gToday) },
    { key: 'tomorrow', title: '明天', items: sortSmart(gTomorrow) },
    { key: 'week', title: '未来 7 天', items: sortSmart(gWeek) },
    { key: 'later', title: '以后', items: sortSmart(gLater) },
    { key: 'nodate', title: '无日期', items: sortSmart(gNoDate) },
  ].filter((g) => g.items.length)
  return { groups, total: pool.length }
}

/** Counts for each smart view (used for filter chip badges). */
export function taskViewCounts(tasks: TaskItem[], opts: { listFilter?: string | null; tagFilter?: string | null; query?: string; today?: string } = {}): Record<TaskView, number> {
  const out = {} as Record<TaskView, number>
  for (const v of TASK_VIEWS) out[v.id] = filterAndGroupTasks(tasks, { ...opts, view: v.id }).total
  return out
}

/** Pick the preset id matching the task's rrule (or 'custom'). */
export function rrulePresetId(rule: string | null | undefined): string {
  const r = String(rule || '').trim().toUpperCase()
  const found = RRULE_PRESET.find((p) => p.rule === r)
  return found ? found.id : r ? 'custom' : 'daily'
}

/** Hide/shorten long notes for one-line previews. */
export function notesPreview(notes: string | undefined | null, max = 120): string {
  const s = String(notes || '').replace(/\s+/g, ' ').trim()
  return s.length > max ? `${s.slice(0, max)}…` : s
}
