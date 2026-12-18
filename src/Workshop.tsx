import Box from './components/box'
import CopyButton from './components/CopyButton'
import { Trash2, ScanEye } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { local, names } from './catalog'
import { fields } from './fields'
import { media } from './media'
import { Camera } from './Camera'

function Tree({ value }: { value: unknown }) {
  if (!value || typeof value !== 'object') return <code>{JSON.stringify(value)}</code>
  return (
    <details open>
      <summary>
        {Array.isArray(value) ? '[]' : '{}'} · {Object.keys(value).length}
      </summary>
      {Object.entries(value).map(([k, v]) => (
        <div key={k} className="pl-4">
          <b>{k}</b> <Tree value={v} />
        </div>
      ))}
    </details>
  )
}

export default function Workshop({ id, en }: { id: string; en: boolean }) {
  const l = local(en)
  const schema = fields[id]
  const [values, set] = useState(() => schema.map(([, init]) => init ?? ''))
  const [file, setFile] = useState<File>()
  const [result, show] = useState('')
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const [refresh, run] = useState(0)
  const worker = useRef<Worker | null>(null)
  const manual = [
    'password',
    'random',
    'uuid',
    'aes',
    'checksum',
    'hash',
    'image',
    'compress',
    'reader',
    'favicon',
    'certificate',
    'barcode',
    'calc',
    'lorem',
  ].includes(id)
  useEffect(() => () => worker.current?.terminate(), [])
  useEffect(() => {
    let active = true
    if (manual && !refresh) return
    let timeout: number
    const launch = window.setTimeout(
      async () => {
        wait(true)
        function finish(value: string, err = false) {
          if (!active) return
          clearTimeout(timeout)
          timeout = 0
          wait(false)
          if (err) fail(value || local(en)('Controlla i dati inseriti.|Check your input.'))
          else show(value)
        }
        try {
          if (['image', 'compress', 'reader', 'favicon', 'barcode'].includes(id)) {
            finish(await media(id, values, file, en))
          } else if (id === 'markdown') {
            const [{ marked }, { default: purify }] = await Promise.all([
              import('marked'),
              import('dompurify'),
            ])
            finish(
              purify.sanitize(marked.parse(values[0], { async: false }), {
                ALLOWED_TAGS: [
                  'p',
                  'h1',
                  'h2',
                  'h3',
                  'h4',
                  'h5',
                  'h6',
                  'pre',
                  'code',
                  'em',
                  'strong',
                  'del',
                  'ul',
                  'ol',
                  'li',
                  'br',
                  'hr',
                  'blockquote',
                  'a',
                  'table',
                  'thead',
                  'tbody',
                  'th',
                  'tr',
                  'td',
                ],
                ALLOWED_ATTR: ['href', 'title'],
              }),
            )
          } else {
            const w = (worker.current ??= new Worker(new URL('./compute.ts', import.meta.url), {
              type: 'module',
            }))
            w.onmessage = (e) => finish(e.data.text, e.data.error)
            w.onerror = () => finish('', true)
            w.postMessage({ id, values, file, en })
            timeout = window.setTimeout(() => {
              w.terminate()
              worker.current = null
              finish('Timeout', true)
            }, 15000)
          }
        } catch (e) {
          finish(e instanceof Error ? e.message : '', true)
        }
      },
      manual ? 0 : 220,
    )
    return () => {
      active = false
      clearTimeout(launch)
      clearTimeout(timeout)
      if (timeout && worker.current) {
        worker.current.terminate()
        worker.current = null
      }
    }
  }, [id, values, file, en, refresh, manual])
  function reset() {
    show('')
    fail('')
    wait(false)
    run(0)
  }
  function update(i: number, v: string) {
    reset()
    set((prev) => prev.map((x, j) => (i === j ? v : x)))
  }
  const picture =
    result.startsWith('data:image/') && ['image', 'compress', 'barcode', 'favicon'].includes(id)
  const palette = id === 'palette' && result
  const areaIndex = schema.findIndex(([, , kind]) => kind === 'area')
  const controls = schema.map(([label, , kind = 'text'], i) => {
    if (id === 'password' && (values[0] === 'Password' ? i === 2 : i === 1 || i === 3)) return null
    const options =
      kind === 'zone' ? ['UTC', ...Intl.supportedValuesOf('timeZone')] : kind.split(',')
    const props = {
      value: values[i],
      onChange: (e: { target: { value: string } }) => update(i, e.target.value),
    }
    const floating = ['text', 'number', 'password'].includes(kind)
    const area = ['area', 'filetext'].includes(kind)
    return (
      <div
        key={i}
        className={
          schema.length === 1 ||
          area ||
          kind === 'file' ||
          kind === 'image' ||
          (areaIndex >= 0 && schema.length === 2) ||
          (i === 0 && id === 'cron')
            ? 'sm:col-span-2 min-w-0'
            : 'min-w-0'
        }
      >
        {kind === 'filetext' && (
          <input
            aria-label={'File ' + label}
            type="file"
            onChange={async (e) => update(i, (await e.target.files?.[0]?.text()) ?? '')}
          />
        )}
        <label className={floating ? 'floating' : undefined}>
          {kind === 'area' ? <span className="sr-only">{l(label)}</span> : !floating && l(label)}
          {area ? (
            <textarea rows={id === 'diff' ? 7 : 11} spellCheck={false} {...props} />
          ) : kind === 'image' || kind === 'file' ? (
            <input
              type="file"
              accept={kind === 'image' ? 'image/*' : undefined}
              onChange={(e) => {
                reset()
                setFile(e.target.files?.[0])
              }}
            />
          ) : options.length > 1 ? (
            <select {...props}>
              {options.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          ) : (
            <>
              <input type={kind} placeholder=" " autoComplete="off" step="any" {...props} />
              <span>{l(label)}</span>
            </>
          )}
        </label>
      </div>
    )
  })
  return (
    <form
      className="tool"
      onSubmit={(e) => {
        e.preventDefault()
        show('')
        fail('')
        run((n) => n + 1)
      }}
    >
      <h1>{l(names[id])}</h1>
      <div className={'work-grid layout-' + id}>
        {areaIndex >= 0 && schema.length > 1 && id !== 'diff' && (
          <Box kind="options" title={l('Opzioni|Options')} className="wide editor-options">
            <div className="grid gap-4 sm:grid-cols-2">
              {controls.filter((_, i) => i !== areaIndex)}
            </div>
          </Box>
        )}
        {id === 'diff' ? (
          controls.map((control, i) => (
            <Box key={i} title={i ? l('Versione B|Version B') : l('Versione A|Version A')}>
              {control}
            </Box>
          ))
        ) : (
          <Box
            kind={areaIndex < 0 ? 'options' : 'input'}
            title={areaIndex >= 0 ? l(schema[areaIndex][0]) : l('Impostazioni|Settings')}
            action={
              areaIndex >= 0 && values[areaIndex] ? (
                <button
                  type="button"
                  className="clear"
                  aria-label={l('Svuota|Clear')}
                  onClick={() => update(areaIndex, '')}
                >
                  <Trash2 size={16} />
                  <span>{l('Svuota|Clear')}</span>
                </button>
              ) : null
            }
          >
            {id === 'color' && (
              <input
                aria-label="Color"
                type="color"
                onChange={(e) => {
                  update(0, e.target.value)
                  update(1, 'CSS')
                }}
              />
            )}
            {id === 'cron' && (
              <small>
                {l(
                  'Compila i campi sotto Cron per generare una nuova espressione.|Fill the fields below Cron to generate a new expression.',
                )}
              </small>
            )}
            {id === 'timestamp' && (
              <button
                type="button"
                onClick={() => {
                  update(0, String(Date.now()))
                  update(1, 'ms')
                }}
              >
                {l('Adesso|Now')}
              </button>
            )}
            {id === 'color' && values[1] !== 'CSS' && (
              <small>{values[1] === 'HSV' ? 'H° S% V%' : 'C% M% Y% K%'}</small>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              {areaIndex >= 0 ? controls[areaIndex] : controls}
            </div>
            {manual && <button disabled={busy}>{busy ? '…' : l('Esegui|Run')}</button>}
            {id === 'reader' && (
              <Camera
                en={en}
                onRead={(value) => {
                  reset()
                  show(value)
                }}
              />
            )}
          </Box>
        )}
        <Box
          kind="result"
          className={id === 'diff' ? 'wide' : ''}
          title={id === 'markdown' || picture ? l('Anteprima|Preview') : l('Risultato|Result')}
          action={
            result && !picture && id !== 'markdown' ? (
              <CopyButton text={id === 'password' ? result.split('\n')[0] : result} />
            ) : null
          }
        >
          {!result && !error && (
            <div className="empty-output">
              <ScanEye size={32} />
              {busy
                ? '…'
                : manual
                  ? l('Premi Esegui per vedere il risultato.|Press Run to see the result.')
                  : l('Inizia a scrivere per vedere il risultato.|Start typing to see the result.')}
            </div>
          )}
          {error && (
            <p className="break-words" role="alert">
              {error}
            </p>
          )}
          {picture ? (
            <div className="grid justify-items-center gap-3">
              <img className="max-h-80" src={result} alt={l(names[id])} />
              <a className="underline" href={result} download={id + '.' + result.split(/[;/]/)[1]}>
                {l('Scarica|Download')} · {Math.ceil((result.split(',')[1].length * 0.75) / 1024)}{' '}
                KB
              </a>
            </div>
          ) : id === 'markdown' ? (
            <div className="preview" dangerouslySetInnerHTML={{ __html: result }} />
          ) : (
            result && (
              <>
                {palette && (
                  <div className="flex">
                    {result.split('\n').map((c, i) => (
                      <div key={i} className="h-20 flex-1" style={{ background: c }} />
                    ))}
                  </div>
                )}
                {id === 'contrast' && (
                  <p
                    className="p-4 text-center text-lg"
                    style={{ color: values[0], background: values[1] }}
                  >
                    OmniTool · Aa
                  </p>
                )}
                {id === 'json' && values[1] === 'Tree' ? (
                  <div className="preview">
                    <Tree value={JSON.parse(result)} />
                  </div>
                ) : (
                  <label>
                    <span className="sr-only">{l('Risultato|Result')}</span>
                    <textarea
                      readOnly
                      value={result}
                      rows={Math.min(
                        16,
                        Math.max(areaIndex >= 0 ? 11 : 4, result.split('\n').length + 1),
                      )}
                    />
                  </label>
                )}
              </>
            )
          )}
        </Box>
      </div>
    </form>
  )
}
