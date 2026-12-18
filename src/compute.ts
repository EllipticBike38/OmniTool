import { local } from './catalog'
import { secure, integer, randomInt } from './secure'
import { colors } from './colors'

const pretty = (x: unknown) => JSON.stringify(x, null, 2)
const bases = { BIN: 2, OCT: 8, DEC: 10, HEX: 16 }

export async function compute(id: string, v: string[], en: boolean, file?: File): Promise<string> {
  const l = local(en)
  const [a, b, c] = v
  const invalid = l('Controlla i valori inseriti.|Check the input values.')
  const [x, y, z] = v.map(Number)
  const list = a.split(/\r?\n/)
  const words =
    a
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  const caps = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1))
  switch (id) {
    case 'json':
      return b === 'Minify' ? JSON.stringify(JSON.parse(a)) : pretty(JSON.parse(a))
    case 'regex': {
      const re = new RegExp(a, b)
      const hits = []
      for (const match of c.matchAll(re.global ? re : new RegExp(a, b + 'g'))) {
        hits.push({ index: match.index, match: match[0], groups: match.slice(1) })
        if (!re.global || hits.length >= 1000) break
      }
      return pretty(hits)
    }
    case 'uuid':
      return Array.from({ length: integer(a, 1, 1000) }, () => crypto.randomUUID()).join('\n')
    case 'timestamp': {
      const d = !a
        ? new Date()
        : isNaN(x)
          ? new Date(a)
          : new Date(x * (b === 's' || (b === 'Auto' && Math.abs(x) < 1e11) ? 1000 : 1))
      return [
        d.toISOString(),
        d.toString(),
        d.getTime() + ' ms',
        Math.floor(d.getTime() / 1000) + ' s',
      ].join('\n')
    }
    case 'url': {
      if (b === 'Encode') return encodeURIComponent(a)
      if (b === 'Decode') return decodeURIComponent(a)
      const u = new URL(a)
      return pretty({
        protocol: u.protocol,
        host: u.host,
        path: u.pathname,
        params: Array.from(u.searchParams),
        hash: u.hash,
      })
    }
    case 'diff': {
      const { diffLines } = await import('diff')
      return diffLines(a, b)
        .map((chunk) =>
          chunk.value
            .replace(/\n$/, '')
            .split('\n')
            .map((line) => (chunk.added ? '+ ' : chunk.removed ? '- ' : '  ') + line)
            .join('\n'),
        )
        .join('\n')
    }
    case 'cron': {
      const { CronExpressionParser } = await import('cron-parser')
      const { default: cron } = await import('cronstrue/i18n')
      const expr = v.slice(1).some(Boolean)
        ? v
            .slice(1)
            .map((s) => s.trim() || '*')
            .join(' ')
        : a
      const schedule = CronExpressionParser.parse(expr)
      return [
        expr,
        cron.toString(expr, { locale: en ? 'en' : 'it', use24HourTimeFormat: true }),
        ...schedule.take(5).map((d) => d.toDate().toString()),
      ].join('\n')
    }
    case 'formats': {
      const yaml = await import('yaml')
      const { XMLBuilder, XMLParser, XMLValidator } = await import('fast-xml-parser')
      const { default: csv } = await import('papaparse')
      const opts = { ignoreAttributes: false, processEntities: false }
      let data
      if (a === 'XML') {
        if (XMLValidator.validate(c) !== true || /<!DOCTYPE/i.test(c)) throw Error('XML')
        data = new XMLParser(opts).parse(c)
      } else if (a === 'CSV') {
        const rows = csv.parse(c, { header: true, skipEmptyLines: true })
        if (rows.errors.some((e) => e.code !== 'UndetectableDelimiter'))
          throw Error(pretty(rows.errors))
        data = rows.data
      } else data = a === 'JSON' ? JSON.parse(c) : yaml.parse(c, { maxAliasCount: 50 })
      if (b === 'JSON') return pretty(data)
      if (b === 'YAML') return yaml.stringify(data)
      if (b === 'CSV')
        return csv.unparse(Array.isArray(data) ? data : [data], { escapeFormulae: true })
      const doc = new XMLBuilder({ format: true, ignoreAttributes: false }).build({
        root: Array.isArray(data) ? { item: data } : data,
      })
      if (XMLValidator.validate(doc) !== true) throw Error('XML')
      return doc
    }
    case 'sql':
      return (await import('sql-formatter')).format(a, {
        language: b as 'sql',
        keywordCase: 'upper',
      })
    case 'password':
    case 'hash':
    case 'checksum':
    case 'aes':
    case 'certificate':
      return secure(id, v, en, file)
    case 'contrast':
    case 'palette':
    case 'color':
      return colors(id, a, b)
    case 'count': {
      const n = a.match(/[\p{L}\p{N}]+/gu)?.length ?? 0
      return [
        l('Parole|Words') + ' ' + n,
        l('Caratteri|Characters') + ' ' + Array.from(a).length,
        l('Righe|Lines') + ' ' + (a ? list.length : 0),
        l('Lettura|Reading') + ' ~' + Math.ceil(n / 200) + ' min',
      ].join('\n')
    }
    case 'casing':
      return [
        (words[0] ?? '') + caps.slice(1).join(''),
        words.join('_'),
        words.join('-'),
        caps.join(''),
      ].join('\n')
    case 'lorem':
      return Array.from(
        { length: integer(a, 1, 100) },
        () =>
          'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
      ).join('\n\n')
    case 'lines': {
      const rows = b.startsWith('Unique') ? [...new Set(list)] : list
      if (b !== 'Unique') rows.sort((p, q) => p.localeCompare(q) * (b === 'Z-A' ? -1 : 1))
      return rows.join('\n')
    }
    case 'escape': {
      if (b === 'JSON Escape') return JSON.stringify(a).slice(1, -1)
      if (b === 'JSON Unescape') return JSON.parse('"' + a + '"')
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      }
      return b === 'HTML Escape'
        ? a.replace(/[&<>"']/g, (m) => entities[m])
        : a.replace(/&(?:amp|lt|gt|quot|#39);/g, (m) =>
            Object.keys(entities).find((k) => entities[k] === m)!,
          )
    }
    case 'slug':
      return words.join('-')
    case 'radix': {
      if (!/^-?[\da-f]+$/i.test(b)) throw Error(invalid)
      const prefix: Record<string, string> = { BIN: '0b', OCT: '0o', HEX: '0x', DEC: '' }
      const n =
        BigInt(prefix[a] + b.replace(/^-/, '').toLowerCase()) * (b.startsWith('-') ? -1n : 1n)
      return Object.entries(bases)
        .map(([name, base]) => name + ' ' + n.toString(base).toUpperCase())
        .join('\n')
    }
    case 'calc': {
      const math = await import('mathjs')
      if (!/^[a-z0-9+*/^().,%!\s-]+$/i.test(a)) throw Error(invalid)
      return math.format(math.evaluate(a), { precision: 14 })
    }
    case 'vat': {
      if (!a || !b || y <= -100) throw Error(invalid)
      const tax = (x * y) / 100
      return [
        b + '% = ' + tax.toFixed(2),
        l('Con IVA|With VAT') + ' ' + (x + tax).toFixed(2),
        l('Scorporo IVA|Excluding VAT') + ' ' + (x / (1 + y / 100)).toFixed(2),
        l('Scontato|Discounted') + ' ' + (x - tax).toFixed(2),
      ].join('\n')
    }
    case 'dates': {
      if (!a || !b) return ''
      const days = Math.abs(Date.parse(b) - Date.parse(a)) / 86400000
      return days + l(' giorni| days') + ' · ' + days * 24 + ' h · ' + days * 1440 + ' min'
    }
    case 'zones': {
      const d = a ? new Date(a) : new Date()
      return [Intl.DateTimeFormat().resolvedOptions().timeZone, b]
        .map(
          (timeZone) =>
            timeZone +
            '\n' +
            d.toLocaleString(en ? 'en-GB' : 'it', { timeZone, timeZoneName: 'short' }),
        )
        .join('\n')
    }
    case 'subnet': {
      if (!/^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(a)) throw Error(invalid)
      const [ip, bits] = a.split('/')
      const num = ip.split('.').reduce((n, s) => n * 256 + integer(s, 0, 255), 0)
      const size = 2 ** (32 - integer(bits, 0, 32))
      const start = Math.floor(num / size) * size
      const end = start + size - 1
      const addr = (n: number) => [24, 16, 8, 0].map((k) => (n >>> k) & 255).join('.')
      return [
        'Network ' + addr(start),
        'Mask ' + addr(2 ** 32 - size),
        'Broadcast ' + (size > 2 ? addr(end) : '—'),
        'Host ' + (size > 2 ? size - 2 : size),
        addr(start + Number(size > 2)) + ' – ' + addr(end - Number(size > 2)),
      ].join('\n')
    }
    case 'ratio': {
      integer(a, 1, 1e8)
      integer(b, 1, 1e8)
      if (!(z > 0)) throw Error(invalid)
      let m = x,
        n = y
      while (n) [m, n] = [n, m % n]
      return x / m + ':' + y / m + ' · ' + (Math.hypot(x, y) / z).toFixed(2) + ' PPI / DPI'
    }
    case 'random': {
      integer(a, -1e9, 1e9)
      integer(b, x, 1e9)
      return Array.from({ length: integer(c, 1, 10000) }, () => randomInt(y - x + 1) + x).join('\n')
    }
    default:
      throw Error(invalid)
  }
}

self.onmessage = async ({ data }) => {
  try {
    self.postMessage({ text: await compute(data.id, data.values, data.en, data.file) })
  } catch (e) {
    self.postMessage({ error: true, text: e instanceof Error ? e.message : '' })
  }
}
