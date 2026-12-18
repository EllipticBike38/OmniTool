import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const read = (path) =>
  readFileSync(path, 'utf8')
    .replace(/^\uFEFF/, '')
    .trim()
const { packages } = JSON.parse(read('package-lock.json'))
const fallback = {
  '@nodable/entities': 'val-parsers',
  '@napi-rs/wasm-runtime': 'napi-rs',
  '@tybys/wasm-util': 'wasm-util',
  jsbarcode: 'JsBarcode',
}

function license(dir, name) {
  const files = readdirSync(dir, { withFileTypes: true })
    .filter(
      (f) => f.isFile() && /^(licen[sc]e|copying|notice|third.party.notices)([.-]|$)/i.test(f.name),
    )
    .map((f) => read(dir + '/' + f.name))
  if (files.length) return files.join('\n\n')
  if (name === 'seedrandom')
    return read(dir + '/README.md')
      .split('LICENSE (MIT)')
      .at(-1)
  if (name.startsWith('@oxlint/binding-')) return read('node_modules/oxlint/LICENSE')
  if (name.startsWith('@rolldown/binding-')) return read('node_modules/rolldown/LICENSE')
  if (name.startsWith('@tailwindcss/oxide-')) return read('node_modules/tailwindcss/LICENSE')
  const path = 'licenses/' + (fallback[name] || name) + '.txt'
  if (existsSync(path)) return read(path)
  throw new Error('Missing license for ' + name)
}

const entries = new Map()
for (const path of Object.keys(packages)) {
  if (!path || !existsSync(path + '/package.json')) continue
  const pkg = JSON.parse(read(path + '/package.json'))
  const key = pkg.name + '@' + pkg.version
  const repo = pkg.repository?.url || pkg.repository || pkg.homepage
  entries.set(key, [key + ' · ' + pkg.license, repo, '', license(path, pkg.name)].join('\n'))
}
const names = [...entries.keys()].sort()
writeFileSync(
  'public/third-party.txt',
  [
    'OmniTool — Third-party notices (' + names.length + ')',
    names.join('\n'),
    ...names.map((name) => entries.get(name)),
  ].join('\n\n' + '='.repeat(72) + '\n\n') + '\n',
)
console.log(names.length + ' dependency notices')
