import CopyButton from '../components/CopyButton'
import Box from '../components/box'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { base32, base58, base64, base64url, hex } from '@scure/base'

const codecs: Record<
  string,
  { encode(bytes: Uint8Array): string; decode(input: string): Uint8Array }
> = {
  text: {
    encode: (bytes) => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes),
    decode: (input) => new TextEncoder().encode(input),
  },
  Base64: base64,
  Base64URL: base64url,
  Base32: base32,
  Base58: base58,
  Base16: hex,
  Base2: {
    encode: (bytes) => Array.from(bytes, (b) => b.toString(2).padStart(8, '0')).join(' '),
    decode(input) {
      if (!/^(?:[01]{8})*$/.test(input)) throw Error()
      return Uint8Array.from(input.match(/.{8}/g) ?? [], (b) => parseInt(b, 2))
    },
  },
}

function convert(input: string, from: string, to: string) {
  try {
    let source = from === 'text' ? input : input.replace(/\s/g, '')
    if (from === 'Base32') source = source.toUpperCase()
    if (!source.includes('=') && (from.startsWith('Base64') || from === 'Base32')) {
      const size = from === 'Base32' ? 8 : 4
      source = source.padEnd(Math.ceil(source.length / size) * size, '=')
    }
    const result = codecs[to].encode(codecs[from].decode(source))
    return to === 'Base64URL' ? result.replace(/=+$/, '') : result
  } catch {
    return null
  }
}

export default function Bases() {
  const { t } = useTranslation()
  const [input, setInput] = useState('')
  const [[from, to], setPair] = useState(['text', 'Base64'])
  const result = convert(input, from, to)
  const options = Object.keys(codecs).map((key) => (
    <option key={key} value={key}>
      {key === 'text' ? t('tools.text') : key}
    </option>
  ))
  return (
    <section className="tool">
      <h1>{t('tools.bases')}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Box title={t('tools.from')}>
          <label>
            <span className="sr-only">{t('tools.from')}</span>
            <select value={from} onChange={(e) => setPair([e.target.value, to])}>
              {options}
            </select>
            <textarea
              rows={9}
              spellCheck={false}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </label>
        </Box>
        <Box kind="result" title={t('tools.to')} action={result && <CopyButton text={result} />}>
          <label>
            <span className="sr-only">{t('tools.to')}</span>
            <select value={to} onChange={(e) => setPair([from, e.target.value])}>
              {options}
            </select>
            <textarea rows={9} readOnly value={result ?? ''} />
          </label>
        </Box>
      </div>
      {result === null && <p role="alert">{t('tools.encodingError')}</p>}
      <button
        className="justify-self-center"
        onClick={() => {
          setPair([to, from])
          setInput(result ?? input)
        }}
      >
        ⇄ {t('tools.swap')}
      </button>
    </section>
  )
}
