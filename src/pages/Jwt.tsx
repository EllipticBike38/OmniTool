import Box from '../components/box'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  compactVerify,
  decodeJwt,
  decodeProtectedHeader,
  importPKCS8,
  importSPKI,
  SignJWT,
} from 'jose'

const algorithms = ['HS256', 'HS384', 'HS512', 'RS256', 'RS384', 'RS512', 'ES256', 'ES384', 'ES512']

function parseToken(token: string) {
  try {
    const header = decodeProtectedHeader(token)
    const payload = decodeJwt(token)
    return { header, payload }
  } catch {
    return null
  }
}

function KeyForm({ alg, token, payload }: { alg: string; token?: string; payload?: string }) {
  const { t } = useTranslation()
  const [key, setKey] = useState('')
  const [result, setResult] = useState('')
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const hmac = alg.startsWith('HS')
  const signing = payload !== undefined
  const secret = new TextEncoder().encode(key)
  const minBytes = Number(alg.slice(2)) / 8

  async function run() {
    setBusy(true)
    setFailed(false)
    setResult('')
    try {
      if (signing) {
        const claims = JSON.parse(payload)
        if (!claims || typeof claims !== 'object' || Array.isArray(claims)) throw Error()
        const privateKey = hmac ? secret : await importPKCS8(key.trim(), alg)
        setResult(
          await new SignJWT(claims).setProtectedHeader({ alg, typ: 'JWT' }).sign(privateKey),
        )
      } else if (token) {
        const publicKey = hmac ? secret : await importSPKI(key.trim(), alg)
        await compactVerify(token, publicKey, { algorithms: [alg] })
        setResult('valid')
      }
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box kind="key" title={t(signing ? 'tools.sign' : 'tools.verify')}>
      <label>
        {hmac
          ? t('tools.secret') + (signing ? ' (≥ ' + minBytes + ' bytes)' : '')
          : signing
            ? 'PEM · PRIVATE KEY (PKCS#8)'
            : 'PEM · PUBLIC KEY (SPKI)'}
        <textarea
          rows={hmac ? 2 : 5}
          disabled={busy}
          autoComplete="off"
          spellCheck={false}
          value={key}
          onChange={(e) => {
            setKey(e.target.value)
            setResult('')
            setFailed(false)
          }}
        />
      </label>
      <button
        disabled={busy || !key || (signing && hmac && secret.length < minBytes)}
        onClick={run}
      >
        {t(signing ? 'tools.sign' : 'tools.verify')}
      </button>
      {failed ? (
        <p role="alert">{t(signing ? 'tools.badInput' : 'tools.failed')}</p>
      ) : signing ? (
        result && (
          <label>
            JWT
            <textarea rows={5} readOnly value={result} />
          </label>
        )
      ) : (
        <p role="status" className={result ? 'text-lime-300' : ''}>
          {t(result ? 'tools.valid' : 'tools.unchecked')}
        </p>
      )}
    </Box>
  )
}

export default function Jwt() {
  const { t } = useTranslation()
  const [mode, setMode] = useState('read')
  const [token, setToken] = useState('')
  const [payload, setPayload] = useState('{\n  "sub": "123"\n}')
  const [alg, setAlg] = useState('HS256')
  const decoded = parseToken(token.trim())
  const [now, setNow] = useState(() => Date.now() / 1000)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now() / 1000), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className="tool">
      <h1>JWT</h1>
      <p className="text-center">{t('tools.local')}</p>
      <Box kind="options">
        <select aria-label="JWT" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="read">{t('tools.read')}</option>
          <option value="create">{t('tools.create')}</option>
        </select>
      </Box>
      {mode === 'read' ? (
        <>
          <Box>
            <label>
              JWT
              <textarea
                rows={5}
                spellCheck={false}
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
            </label>
            {token.trim() && !decoded && <p role="alert">{t('tools.badToken')}</p>}
          </Box>
          {decoded && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Box kind="result">
                  <label>
                    Header
                    <textarea readOnly rows={7} value={JSON.stringify(decoded.header, null, 2)} />
                  </label>
                </Box>
                <Box kind="result">
                  <label>
                    Payload
                    <textarea readOnly rows={7} value={JSON.stringify(decoded.payload, null, 2)} />
                  </label>
                </Box>
              </div>
              {typeof decoded.payload.exp === 'number' && decoded.payload.exp <= now && (
                <p role="alert">{t('tools.expired')}</p>
              )}
              {typeof decoded.payload.nbf === 'number' && decoded.payload.nbf > now && (
                <p role="alert">{t('tools.early')}</p>
              )}
              {decoded.header.alg && algorithms.includes(decoded.header.alg) ? (
                <KeyForm key={token} token={token.trim()} alg={decoded.header.alg} />
              ) : (
                <p role="alert">{t('tools.unsupported')}</p>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <Box>
            <label>
              alg
              <select value={alg} onChange={(e) => setAlg(e.target.value)}>
                {algorithms.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label>
              Payload (JSON)
              <textarea
                rows={7}
                spellCheck={false}
                value={payload}
                onChange={(e) => setPayload(e.target.value)}
              />
            </label>
          </Box>
          <KeyForm key={alg + payload} alg={alg} payload={payload} />
        </>
      )}
    </section>
  )
}
