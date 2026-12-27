/** Shared task types & pure constants (frontend + worker). */

export type TaskStatus = 'todo' | 'doing' | 'done' | 'cancelled'
export type TaskPriority = 0 | 1 | 2 | 3
export type RepeatMode = 'none' | 'rrule' | 'review'
export type TaskSource = 'manual' | 'note' | 'recurring'
export type ReviewResult = 'remember' | 'forgot'

export interface TaskTag {
  id: string
  name: string
  color: string
  count?: number
}

export interface TaskList {
  id: string
  name: string
  color: string
  position: number
  isDefault: boolean
  groupId?: string | null
  count?: number
  createdAt: number
  updatedAt: number
}

export interface TaskGroup {
  id: string
  name: string
  color: string
  position: number
  createdAt: number
  updatedAt: number
}

export interface TaskReview {
  id: string
  stage: number
  intervalDays: number
  result: ReviewResult
  reviewedAt: number
}

export interface TaskItem {
  id: string
  listId: string | null
  listName: string | null
  noteId: string | null
  noteTitle: string | null
  parentId: string | null
  source: TaskSource
  title: string
  notes: string
  status: TaskStatus
  /** convenience mirror of status === 'done' */
  checked: boolean
  priority: TaskPriority
  /** YYYY-MM-DD (all-day due date; always present when dueAt is set) */
  dueDate: string | null
  /** epoch ms UTC (optional specific time for the due date) */
  dueAt: number | null
  startDate: string | null
  remindAt: number | null
  repeatMode: RepeatMode
  rrule: string | null
  repeatFrom: 'completion' | 'due'
  seriesId: string | null
  reviewStage: number
  /** review interval (days) that the current stage will advance to on "remember" */
  reviewIntervalDays: number | null
  sortOrder: number
  completedAt: number | null
  createdAt: number
  updatedAt: number
  tags: TaskTag[]
  subtaskTotal: number
  subtaskDone: number
}

export interface TaskDetail extends TaskItem {
  subtasks: TaskItem[]
  reviews: TaskReview[]
}

export interface DavCredentialInfo {
  id: string
  label: string
  createdAt: number
  lastUsedAt: number | null
  revokedAt: number | null
}

export const DEFAULT_REVIEW_INTERVALS = [1, 2, 4, 7, 15, 30, 60, 90, 180, 365]

/** Auto tag attached to every Ebbinghaus (review) task; also the phone/CalDAV trigger tag (#艾宾浩斯). */
export const EBBINGHAUS_TAG = '艾宾浩斯'

/**
 * Detect and strip the `#艾宾浩斯` / `＃艾宾浩斯` trigger token from a task title.
 * Used by CalDAV intake and task creation: title token ⇒ Ebbinghaus review task.
 */
export function extractReviewTag(raw: string): { title: string; found: boolean } {
  let found = false
  const title = String(raw || '')
    .replace(/[#＃]\s*艾宾浩斯/g, () => {
      found = true
      return ' '
    })
    .replace(/\s+/g, ' ')
    .trim()
  return { title, found }
}

export function normalizeReviewIntervals(v: unknown): number[] {
  if (!Array.isArray(v)) return DEFAULT_REVIEW_INTERVALS
  const nums = v
    .map((x) => Number(x))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 3650)
    .map((n) => Math.round(n))
  const uniq = [...new Set(nums)].sort((a, b) => a - b)
  return uniq.length ? uniq : DEFAULT_REVIEW_INTERVALS
}

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: '待办',
  doing: '进行中',
  done: '已完成',
  cancelled: '已取消',
}

export const TASK_PRIORITY_LABEL: Record<number, string> = {
  0: '无',
  1: '低',
  2: '中',
  3: '高',
}

/** 校验任务状态；非法值回退 fallback（默认 todo）。 */
export function normalizeTaskStatus(v: unknown, fallback: TaskStatus = 'todo'): TaskStatus {
  return v === 'todo' || v === 'doing' || v === 'done' || v === 'cancelled' ? v : fallback
}

/** 校验重复模式；非法值回退 fallback（默认 none）。 */
export function normalizeRepeatMode(v: unknown, fallback: RepeatMode = 'none'): RepeatMode {
  return v === 'none' || v === 'rrule' || v === 'review' ? v : fallback
}
