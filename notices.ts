import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

import { join, relative, sep } from 'node:path'
import type { Plugin } from 'vite'
const read = (path: string) =>
  readFileSync(path, 'utf8')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .trim()
const { dependencies } = JSON.parse(read('package.json'))
const fallback: Record<string, string> = {
  '@nodable/entities': 'val-parsers',

  jsbarcode: 'JsBarcode',
}

function license(dir: string, name: string): string {
  const files = readdirSync(dir, { withFileTypes: true })
    .filter(
      (f) => f.isFile() && /^(licen[sc]e|copying|notice|third.party.notices)([.-]|$)/i.test(f.name),
    )
    .map((f) => read(dir + '/' + f.name))
  if (files.length) return files.join('\n\n')
  if (name === 'seedrandom')
    return read(dir + '/README.md')
      .split('LICENSE (MIT)')
      .at(-1)!
  const path = 'licenses/' + (fallback[name] || name) + '.txt'
  if (existsSync(path)) return read(path)
  throw new Error('Missing license for ' + name)
}

// Workbox is built separately after Vite writes the app. Check this list
// against the generated runtime so changes cannot silently drop a notice.
const workbox = ['core', 'precaching', 'routing', 'strategies']

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function generate(dirs: Set<string>, output: string) {
  const entries = new Map<string, string>()
  const rows: string[] = []
  for (const dir of [...dirs].sort()) {
    const pkg = JSON.parse(read(join(dir, 'package.json')))
    const key = pkg.name + '@' + pkg.version
    if (entries.has(key)) continue
    const repo = pkg.repository?.url || pkg.repository || pkg.homepage
    const text = license(dir, pkg.name)
    entries.set(key, [key + ' · ' + pkg.license, repo, '', text].join('\n'))
    if (dependencies[pkg.name] && dir === 'node_modules/' + pkg.name) {
      rows.push(
        `<details><summary><b>${escapeHtml(pkg.name)}</b> <small>v${escapeHtml(pkg.version)}</small> <span>${escapeHtml(pkg.license)}</span></summary><pre>${escapeHtml(text)}</pre></details>`,
      )
    }
  }
  const names = [...entries.keys()].sort()
  const notices =
    [
      'OmniTool — Third-party notices (' + names.length + ')',
      names.join('\n'),
      ...names.map((name) => entries.get(name)),
    ].join('\n\n' + '='.repeat(72) + '\n\n') + '\n'
  const html = `<!doctype html>
<html lang="it">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OmniTool · Licenze / Licenses</title>
<style>
body{background:#121416;color:#f1f3eb;font:16px/1.6 system-ui;margin:3rem auto;max-width:48rem;padding:0 1rem}
a,span{color:#baff70}details{background:#202327;border-radius:12px;margin:.6rem 0}
summary{padding:1rem;cursor:pointer}summary:hover,details[open] summary{color:#baff70}
small{color:#c1c6cd;margin-right:1rem}span{font-size:.875rem}
pre{white-space:pre-wrap;overflow-wrap:anywhere;padding:0 1rem 1rem;font-size:.85rem}
</style>
<a href="./">← OmniTool</a>
<h1>Licenze · Licenses</h1>
<p>${rows.length} librerie dirette distribuite · Direct libraries shipped</p>
<p><a href="third-party.txt">Avvisi completi / All notices (${names.length})</a> · <a href="uiverse.txt">Uiverse MIT</a></p>
${rows.join('\n')}
</html>\n`
  for (const folder of new Set(['public', output])) {
    for (const [file, body] of [
      ['third-party.txt', notices],
      ['licenses.html', html],
    ]) {
      const path = join(folder, file)
      if (!existsSync(path) || readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== body)
        writeFileSync(path, body)
    }
  }
  console.log(rows.length + ' direct libraries, ' + names.length + ' total notices')
}

export function noticePlugins() {
  const dirs = new Set<string>()
  let output = 'dist'
  function collect(worker = false): Plugin {
    return {
      name: 'omnitool-notices',
      apply: 'build',
      configResolved(config) {
        if (!worker) output = config.build.outDir
      },
      buildStart() {
        if (!worker) dirs.clear()
      },
      generateBundle(_, bundle) {
        for (const chunk of Object.values(bundle)) {
          if (chunk.type === 'asset') {
            if (chunk.fileName.endsWith('.css') && String(chunk.source).includes('tailwindcss v'))
              dirs.add('node_modules/tailwindcss')
            continue
          }
          for (const [id, module] of Object.entries(chunk.modules)) {
            if (!module.renderedLength || !id.includes('node_modules') || id.startsWith('\0'))
              continue
            const path = relative(process.cwd(), id.split('?')[0]).split(sep).join('/')
            const match = path.match(/^(.+\/)?node_modules\/(?:@[^/]+\/)?[^/]+/)
            if (match) dirs.add(match[0])
          }
        }
      },
      writeBundle() {
        if (worker) return
        for (const part of workbox) dirs.add('node_modules/workbox-' + part)
        generate(dirs, output)
      },
      closeBundle: {
        order: 'post',
        sequential: true,
        handler(error) {
          if (worker || error) return
          const parts = new Set<string>()
          for (const file of readdirSync(output).filter((f) => /^workbox-.*\.js$/.test(f))) {
            for (const match of read(join(output, file)).matchAll(/workbox:([\w-]+):/g))
              parts.add(match[1])
          }
          if ([...parts].sort().join() !== workbox.join())
            throw Error('Check Workbox notices: ' + [...parts].join())
        },
      },
    }
  }
  return { app: collect(), worker: () => [collect(true)] }
}
