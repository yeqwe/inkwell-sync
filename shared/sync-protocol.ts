/**
 * Shared sync protocol contract between Worker (/api/v1) and the Obsidian plugin.
 *
 * The server advertises what it supports; the plugin adapts its behaviour to those
 * capabilities. Client and server can therefore evolve independently as long as
 * the protocol range overlaps: additive server features never force a plugin update.
 */

/** Current plugin release. Must match obsidian-plugin/manifest.json (validated at build time). */
export const PLUGIN_VERSION = '0.3.0'

/** Sync protocol implemented by this plugin build. */
export const SYNC_PROTOCOL_VERSION = 2

/** Oldest sync protocol the server still understands (legacy change-feed clients). */
export const SYNC_MIN_PROTOCOL_VERSION = 1

export interface SyncCapabilities {
  protocol: number
  minProtocol: number
  features: {
    changeFeed: boolean
    tombstones: boolean
    mediaKeyset: boolean
    versionTimeline: boolean
    namedVersionEvents: boolean
    folderRenameEvents: boolean
  }
  limits: {
    syncPage: number
    syncBodyPage: number
    mediaPage: number
    idlePollMaxSec: number
  }
  plugin: {
    minimumVersion: string
    latestVersion: string
  }
}

export const SYNC_CAPABILITIES: SyncCapabilities = {
  protocol: SYNC_PROTOCOL_VERSION,
  minProtocol: SYNC_MIN_PROTOCOL_VERSION,
  features: {
    changeFeed: true,
    tombstones: true,
    mediaKeyset: true,
    versionTimeline: true,
    namedVersionEvents: true,
    folderRenameEvents: true,
  },
  limits: {
    syncPage: 100,
    syncBodyPage: 10,
    mediaPage: 200,
    idlePollMaxSec: 300,
  },
  plugin: {
    minimumVersion: '0.1.0',
    latestVersion: PLUGIN_VERSION,
  },
}

export type SyncCompatibilityState = 'ok' | 'update-optional' | 'update-required'

export interface SyncCompatibility {
  state: SyncCompatibilityState
  message: string
  updateNeeded: boolean
}

export function parseSemver(v: string): [number, number, number] | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(String(v || '').trim())
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
}

export function compareVersions(a: string, b: string): number {
  const pa = parseSemver(a)
  const pb = parseSemver(b)
  if (!pa || !pb) return 0
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i]
  }
  return 0
}

/**
 * Decide whether the running plugin may keep syncing against a server advertising `caps`.
 * Additive features are ignored here: they are read through `features` as needed.
 */
export function evaluateSyncCompatibility(
  clientVersion: string,
  clientProtocol: number,
  caps: SyncCapabilities | null | undefined,
): SyncCompatibility {
  if (!caps) {
    return { state: 'ok', message: `插件 v${clientVersion} · 服务端未提供能力描述，按兼容模式同步`, updateNeeded: false }
  }
  if (typeof caps.minProtocol === 'number' && caps.minProtocol > clientProtocol) {
    return {
      state: 'update-required',
      message: `服务端要求同步协议 v${caps.minProtocol}+，当前插件最高支持 v${clientProtocol}，请更新 Inkwell Sync`,
      updateNeeded: true,
    }
  }
  const minVersion = String(caps.plugin?.minimumVersion || '').trim()
  if (minVersion && parseSemver(clientVersion) && parseSemver(minVersion) && compareVersions(clientVersion, minVersion) < 0) {
    return {
      state: 'update-required',
      message: `当前插件 v${clientVersion} 低于服务端最低要求 v${minVersion}，请更新 Inkwell Sync`,
      updateNeeded: true,
    }
  }
  const latest = String(caps.plugin?.latestVersion || '').trim()
  if (latest && parseSemver(clientVersion) && parseSemver(latest) && compareVersions(latest, clientVersion) > 0) {
    return {
      state: 'update-optional',
      message: `发现可选更新 v${latest}（当前 v${clientVersion}）：兼容模式可继续同步，无需立即更新`,
      updateNeeded: false,
    }
  }
  return {
    state: 'ok',
    message: `插件 v${clientVersion} 与服务端协议 v${caps.protocol ?? clientProtocol} 兼容`,
    updateNeeded: false,
  }
}
