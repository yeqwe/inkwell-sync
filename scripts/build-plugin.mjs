#!/usr/bin/env node
/**
 * Build the Inkwell Sync Obsidian plugin into obsidian-plugin/main.js
 */
import { build } from 'esbuild'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PLUGIN_DIR = resolve(ROOT, 'obsidian-plugin')

mkdirSync(PLUGIN_DIR, { recursive: true })

const result = await build({
  entryPoints: [resolve(PLUGIN_DIR, 'src', 'main.ts')],
  outfile: resolve(PLUGIN_DIR, 'main.js'),
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: ['es2020'],
  external: ['obsidian', 'electron'],
  logLevel: 'info',
  minify: true,
  legalComments: 'none',
  metafile: true,
})

const bytes = readFileSync(resolve(PLUGIN_DIR, 'main.js'))
console.log(`[plugin] obsidian-plugin/main.js = ${(bytes.byteLength / 1024).toFixed(1)} KB`)

// Sanity check: bundle must not include Node builtins or unresolved 'obsidian'.
const out = readFileSync(resolve(PLUGIN_DIR, 'main.js'), 'utf8')
if (/require\(["'](fs|path|node:|child_process|electron)["']\)/.test(out)) {
  console.error('[plugin] unexpected Node builtin in bundle')
  process.exit(1)
}
const meta = result.metafile
if (meta) {
  const inputs = Object.keys(meta.inputs)
  console.log(`[plugin] bundled inputs: ${inputs.length} (entry + shared + deps)`)
}
