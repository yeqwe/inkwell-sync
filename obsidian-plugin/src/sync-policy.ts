/**
 * Adaptive sync scheduling policy for the Obsidian plugin (pure functions, no Obsidian APIs).
 *
 * Goals:
 *  - stay responsive while the vault is active (base interval, saves push after debounce)
 *  - stop wasting polls while idle: after 2 quiet rounds double the interval, after 5 cap at 5 min
 *  - pause auto polls while the app is hidden or offline; callers resume immediately on return
 *  - back off after repeated failures instead of hammering the API
 */
import { SYNC_PROTOCOL_VERSION, PLUGIN_VERSION } from '../../shared/sync-protocol'

export const ADAPTIVE_IDLE_MAX_SEC = 300

export interface PollInput {
  /** User configured base interval (seconds). */
  baseIntervalSec: number
  /** Consecutive successful automatic polls that found no changes. */
  idleStreak: number
  /** Consecutive failed sync attempts (network / server errors). */
  failures: number
  /** When false the scheduler always waits `baseIntervalSec`. */
  adaptive: boolean
  hidden: boolean
  offline: boolean
  /** Local edits or deletions are waiting to be pushed. */
  hasPendingWork: boolean
}

/**
 * Delay until the next automatic poll. Returns null when auto polling must pause
 * (hidden app or offline); events will call the scheduler again when that changes.
 */
export function adaptivePollDelayMs(input: PollInput): number | null {
  if (input.hidden || input.offline) return null
  const rawBase = Number(input.baseIntervalSec)
  const baseSec = Math.min(3600, Math.max(15, Number.isFinite(rawBase) ? Math.round(rawBase) : 60))
  const baseMs = baseSec * 1000
  if (!input.adaptive) return baseMs
  const capMs = Math.max(baseMs, ADAPTIVE_IDLE_MAX_SEC * 1000)
  if (input.failures > 0) {
    const exp = Math.min(4, Math.floor(input.failures))
    return Math.min(capMs, baseMs * Math.pow(2, exp))
  }
  if (input.hasPendingWork) return baseMs
  if (input.idleStreak >= 5) return capMs
  if (input.idleStreak >= 2) return Math.min(capMs, baseMs * 2)
  return baseMs
}

export { SYNC_PROTOCOL_VERSION, PLUGIN_VERSION }
