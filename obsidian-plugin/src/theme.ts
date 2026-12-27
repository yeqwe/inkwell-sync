import { CSS_BASE } from './style-base'
import { CSS_PANELS } from './style-tasks'
import { CSS_MODALS } from './style-modals'

/** Shared stylesheet injected once into the Obsidian document head. */
export const PLUGIN_CSS = [CSS_BASE, CSS_PANELS, CSS_MODALS].join('\n')
