import { useRef, useState, type FormEvent } from 'react'
import QRCode, {
  type QRCodeErrorCorrectionLevel,
  type QRCodeMaskPattern,
  type QRCodeRenderersOptions,
  type QRCodeSegment,
} from 'qrcode'
import toSJIS from 'qrcode/helper/to-sjis'
import { useTranslation } from 'react-i18next'
import Box from '../components/box.tsx'
import style from '../style.ts'

type EncodingMode =
  | 'auto'
  | 'numeric'
  | 'alphanumeric'
  | 'byte'
  | 'kanji'
  | 'binary'
type OutputFormat = 'png' | 'jpeg' | 'webp' | 'svg' | 'utf8' | 'terminal'
type SizeMode = 'width' | 'scale'

interface GeneratedCode {
  format: OutputFormat
  downloadHref: string
  filename: string
  previewUrl?: string
  textPreview?: string
  version: number
  maskPattern: number | undefined
  moduleSize: number
  segmentModes: string[]
}

interface FormError {
  key: string
  values?: Record<string, string | number>
}

const fieldStyle = {
  backgroundColor: style.colors.background,
  borderColor: style.colors.secondary,
  color: style.colors.text,
}

const labelStyle = { color: style.colors.secondary }

export default function QRPage() {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const [encoding, setEncoding] = useState<EncodingMode>('auto')
  const [errorCorrectionLevel, setErrorCorrectionLevel] =
    useState<QRCodeErrorCorrectionLevel>('M')
  const [version, setVersion] = useState('')
  const [maskPattern, setMaskPattern] = useState('auto')
  const [margin, setMargin] = useState('4')
  const [sizeMode, setSizeMode] = useState<SizeMode>('width')
  const [size, setSize] = useState('256')
  const [darkColor, setDarkColor] = useState('#121a13')
  const [lightColor, setLightColor] = useState('#f0fdf4')
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('png')
  const [quality, setQuality] = useState('0.92')
  const [smallTerminal, setSmallTerminal] = useState(false)
  const [generated, setGenerated] = useState<GeneratedCode | null>(null)
  const [error, setError] = useState<FormError | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setGenerated(null)

    const value = text.trim()
    if (!value) {
      setError({ key: 'qr.errorEmpty' })
      return
    }

    const marginValue = Number(margin)
    if (!Number.isInteger(marginValue) || marginValue < 0 || marginValue > 20) {
      setError({ key: 'qr.errorMargin' })
      return
    }

    const sizeValue = Number(size)
    const maxSize = sizeMode === 'width' ? 2048 : 20
    if (!Number.isFinite(sizeValue) || sizeValue < 1 || sizeValue > maxSize) {
      setError({
        key: sizeMode === 'width' ? 'qr.errorWidth' : 'qr.errorScale',
        values: { max: maxSize },
      })
      return
    }

    const versionValue = version === '' ? undefined : Number(version)
    if (
      versionValue !== undefined &&
      (!Number.isInteger(versionValue) || versionValue < 1 || versionValue > 40)
    ) {
      setError({ key: 'qr.errorVersion' })
      return
    }

    let maskValue: QRCodeMaskPattern | undefined
    if (maskPattern !== 'auto') {
      const parsedMask = Number(maskPattern)
      if (!Number.isInteger(parsedMask) || parsedMask < 0 || parsedMask > 7) {
        setError({ key: 'qr.errorMask' })
        return
      }
      maskValue = parsedMask as QRCodeMaskPattern
    }

    const qualityValue = Number(quality)
    if (
      (outputFormat === 'jpeg' || outputFormat === 'webp') &&
      (!Number.isFinite(qualityValue) || qualityValue < 0 || qualityValue > 1)
    ) {
      setError({ key: 'qr.errorQuality' })
      return
    }

    let qrInput: string | QRCodeSegment[] = value
    if (encoding === 'binary') {
      const bytes = value.replace(/\s+/g, '')
      if (!/^(?:[\da-f]{2})+$/i.test(bytes)) {
        setError({ key: 'qr.errorBinary' })
        return
      }
      const bytePairs = bytes.match(/.{2}/g) ?? []
      qrInput = [
        {
          data: Uint8Array.from(bytePairs, (pair) => Number.parseInt(pair, 16)),
          mode: 'byte',
        },
      ]
    } else if (encoding === 'numeric') {
      qrInput = [{ data: value, mode: 'numeric' }]
    } else if (encoding === 'alphanumeric') {
      qrInput = [{ data: value, mode: 'alphanumeric' }]
    } else if (encoding === 'byte') {
      qrInput = [{ data: new TextEncoder().encode(value), mode: 'byte' }]
    } else if (encoding === 'kanji') {
      qrInput = [{ data: value, mode: 'kanji' }]
    }

    const renderOptions: QRCodeRenderersOptions = {
      errorCorrectionLevel,
      ...(versionValue === undefined ? {} : { version: versionValue }),
      ...(maskValue === undefined ? {} : { maskPattern: maskValue }),
      ...(encoding === 'kanji' ? { toSJISFunc: toSJIS } : {}),
      margin: marginValue,
      ...(sizeMode === 'width' ? { width: sizeValue } : { scale: sizeValue }),
      color: { dark: darkColor, light: lightColor },
    }

    setIsGenerating(true)
    try {
      const symbol = QRCode.create(qrInput, renderOptions)
      const canvas = canvasRef.current
      if (!canvas) {
        throw new Error(t('qr.errorCanvas'))
      }
      await QRCode.toCanvas(canvas, qrInput, renderOptions)

      const metadata = {
        version: symbol.version,
        maskPattern: symbol.maskPattern,
        moduleSize: symbol.modules.size,
        segmentModes: symbol.segments.map((segment) => segment.mode.id),
      }
      const extension = outputFormat === 'jpeg'
        ? 'jpg'
        : outputFormat === 'utf8' || outputFormat === 'terminal'
          ? 'txt'
          : outputFormat

      if (
        outputFormat === 'png' ||
        outputFormat === 'jpeg' ||
        outputFormat === 'webp'
      ) {
        const mimeType =
          outputFormat === 'png'
            ? 'image/png'
            : outputFormat === 'jpeg'
              ? 'image/jpeg'
              : 'image/webp'
        const dataUrl = await QRCode.toDataURL(qrInput, {
          ...renderOptions,
          type: mimeType,
          ...(outputFormat === 'png'
            ? {}
            : { rendererOpts: { quality: qualityValue } }),
        })
        setGenerated({
          ...metadata,
          format: outputFormat,
          downloadHref: dataUrl,
          filename: `qr-code.${extension}`,
        })
      } else {
        const renderedText = await QRCode.toString(qrInput, {
          ...renderOptions,
          type: outputFormat,
          ...(outputFormat === 'terminal' ? { small: smallTerminal } : {}),
        })
        const isSvg = outputFormat === 'svg'
        const dataUrl = isSvg
          ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderedText)}`
          : `data:text/plain;charset=utf-8,${encodeURIComponent(renderedText)}`
        setGenerated({
          ...metadata,
          format: outputFormat,
          downloadHref: dataUrl,
          filename: `qr-code.${extension}`,
          ...(isSvg
            ? { previewUrl: dataUrl }
            : { textPreview: renderedText }),
        })
      }
    } catch (generationError) {
      setError({
        key: 'qr.errorGenerate',
        values: {
          reason:
            generationError instanceof Error
              ? generationError.message
              : t('qr.errorUnknown'),
        },
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const hasRasterPreview =
    generated?.format === 'png' ||
    generated?.format === 'jpeg' ||
    generated?.format === 'webp'

  return (
    <div
      className="qr-page flex w-full flex-col items-center justify-center gap-4 py-10"
      style={{
        backgroundColor: style.colors.background,
        color: style.colors.text,
      }}
    >
      <h1 className="text-4xl font-bold">QR Generator</h1>
      <p className="text-center">{t('qr.intro')}</p>
      
      <div className="grid w-full max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Box kind="options" title={t('tools.options')}>
            <form className="flex w-full flex-col gap-5" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-2" htmlFor="qr-content">
            <span style={labelStyle}>{t('qr.contentLabel')}</span>
            <textarea
              className="rounded border px-3 py-2"
              id="qr-content"
              onChange={(event) => setText(event.target.value)}
              placeholder={
                encoding === 'binary'
                  ? t('qr.binaryPlaceholder')
                  : t('qr.contentPlaceholder')
              }
              rows={3}
              style={fieldStyle}
              value={text}
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2" htmlFor="qr-encoding">
              <span style={labelStyle}>{t('qr.encoding')}</span>
              <select
                className="rounded border px-3 py-2"
                id="qr-encoding"
                onChange={(event) =>
                  setEncoding(event.target.value as EncodingMode)
                }
                style={fieldStyle}
                value={encoding}
              >
                <option value="auto">{t('qr.encodingAuto')}</option>
                <option value="numeric">{t('qr.encodingNumeric')}</option>
                <option value="alphanumeric">{t('qr.encodingAlphanumeric')}</option>
                <option value="byte">{t('qr.encodingByte')}</option>
                <option value="kanji">{t('qr.encodingKanji')}</option>
                <option value="binary">{t('qr.encodingBinary')}</option>
              </select>
            </label>

            <label className="flex flex-col gap-2" htmlFor="qr-correction">
              <span style={labelStyle}>{t('qr.correction')}</span>
              <select
                className="rounded border px-3 py-2"
                id="qr-correction"
                onChange={(event) =>
                  setErrorCorrectionLevel(
                    event.target.value as QRCodeErrorCorrectionLevel,
                  )
                }
                style={fieldStyle}
                value={errorCorrectionLevel}
              >
                <option value="L">L — {t('qr.correctionLow')}</option>
                <option value="M">M — {t('qr.correctionMedium')}</option>
                <option value="Q">Q — {t('qr.correctionQuartile')}</option>
                <option value="H">H — {t('qr.correctionHigh')}</option>
              </select>
            </label>

            <label className="flex flex-col gap-2" htmlFor="qr-version">
              <span style={labelStyle}>{t('qr.version')}</span>
              <input
                className="rounded border px-3 py-2"
                id="qr-version"
                max={40}
                min={1}
                onChange={(event) => setVersion(event.target.value)}
                style={fieldStyle}
                type="number"
                value={version}
              />
            </label>

            <label className="flex flex-col gap-2" htmlFor="qr-mask">
              <span style={labelStyle}>{t('qr.mask')}</span>
              <select
                className="rounded border px-3 py-2"
                id="qr-mask"
                onChange={(event) => setMaskPattern(event.target.value)}
                style={fieldStyle}
                value={maskPattern}
              >
                <option value="auto">{t('qr.automatic')}</option>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((mask) => (
                  <option key={mask} value={mask}>
                    {mask}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-2" htmlFor="qr-margin">
              <span style={labelStyle}>{t('qr.margin')}</span>
              <input
                className="rounded border px-3 py-2"
                id="qr-margin"
                max={20}
                min={0}
                onChange={(event) => setMargin(event.target.value)}
                style={fieldStyle}
                type="number"
                value={margin}
              />
            </label>

            <label className="flex flex-col gap-2" htmlFor="qr-size-mode">
              <span style={labelStyle}>{t('qr.sizing')}</span>
              <select
                className="rounded border px-3 py-2"
                id="qr-size-mode"
                onChange={(event) =>
                  setSizeMode(event.target.value as SizeMode)
                }
                style={fieldStyle}
                value={sizeMode}
              >
                <option value="width">{t('qr.widthMode')}</option>
                <option value="scale">{t('qr.scaleMode')}</option>
              </select>
            </label>

            <label className="flex flex-col gap-2" htmlFor="qr-size">
              <span style={labelStyle}>
                {sizeMode === 'width' ? t('qr.width') : t('qr.scale')}
              </span>
              <input
                className="rounded border px-3 py-2"
                id="qr-size"
                max={sizeMode === 'width' ? 2048 : 20}
                min={1}
                onChange={(event) => setSize(event.target.value)}
                style={fieldStyle}
                type="number"
                value={size}
              />
            </label>

            <label className="flex items-center justify-between gap-3">
              <span style={labelStyle}>{t('qr.darkColor')}</span>
              <input
                aria-label={t('qr.darkColorAria')}
                onChange={(event) => setDarkColor(event.target.value)}
                type="color"
                value={darkColor}
              />
            </label>

            <label className="flex items-center justify-between gap-3">
              <span style={labelStyle}>{t('qr.lightColor')}</span>
              <input
                aria-label={t('qr.lightColorAria')}
                onChange={(event) => setLightColor(event.target.value)}
                type="color"
                value={lightColor}
              />
            </label>

            <label className="flex flex-col gap-2" htmlFor="qr-format">
              <span style={labelStyle}>{t('qr.outputFormat')}</span>
              <select
                className="rounded border px-3 py-2"
                id="qr-format"
                onChange={(event) =>
                  setOutputFormat(event.target.value as OutputFormat)
                }
                style={fieldStyle}
                value={outputFormat}
              >
                <option value="png">{t('qr.formatPng')}</option>
                <option value="jpeg">{t('qr.formatJpeg')}</option>
                <option value="webp">{t('qr.formatWebp')}</option>
                <option value="svg">{t('qr.formatSvg')}</option>
                <option value="utf8">{t('qr.formatUtf8')}</option>
                <option value="terminal">{t('qr.formatTerminal')}</option>
              </select>
            </label>

            {(outputFormat === 'jpeg' || outputFormat === 'webp') && (
              <label className="flex flex-col gap-2" htmlFor="qr-quality">
                <span style={labelStyle}>
                  {t('qr.quality', { quality: Number(quality).toFixed(2) })}
                </span>
                <input
                  id="qr-quality"
                  max={1}
                  min={0}
                  onChange={(event) => setQuality(event.target.value)}
                  step={0.01}
                  type="range"
                  value={quality}
                />
              </label>
            )}

            {outputFormat === 'terminal' && (
              <label className="flex items-center gap-3">
                <input
                  checked={smallTerminal}
                  onChange={(event) => setSmallTerminal(event.target.checked)}
                  type="checkbox"
                />
                <span style={labelStyle}>{t('qr.terminalSmall')}</span>
              </label>
            )}
          </div>

          <button
            className="rounded px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isGenerating}
            style={{
              backgroundColor: 'var(--accent)',
              color: '#121416',
            }}
            type="submit"
          >
            {isGenerating ? t('qr.generating') : t('qr.generate')}
          </button>
            </form>
          </Box>

          {encoding === 'binary' && (
            <p className="max-w-xl text-center text-sm" style={labelStyle}>
              {t('qr.binaryInfo')}
            </p>
          )}
          {encoding === 'kanji' && (
            <p className="max-w-xl text-center text-sm" style={labelStyle}>
              {t('qr.kanjiInfo')}
            </p>
          )}
          {error && (
            <p role="alert" style={{ color: style.colors.details }}>
              {error.values ? t(error.key, error.values) : t(error.key)}
            </p>
          )}
        </div>

        <div className="flex flex-col items-center gap-4">
          <canvas
            aria-label={t('qr.previewAlt')}
            className={hasRasterPreview ? 'max-w-full rounded' : 'hidden'}
            ref={canvasRef}
            role="img"
          />

          {generated ? (
            <Box kind="result" title={t('tools.preview')}>
              <div className="flex w-full flex-col items-center gap-4">
                {generated.previewUrl && (
                  <img
                    alt={t('qr.svgPreviewAlt')}
                    className="max-w-full"
                    src={generated.previewUrl}
                  />
                )}
                {generated.textPreview && (
                  <pre
                    className="max-w-full overflow-auto whitespace-pre-wrap rounded border p-4 text-sm"
                    style={{ borderColor: style.colors.secondary }}
                  >
                    {generated.textPreview}
                  </pre>
                )}
                <p className="text-center text-sm" style={labelStyle}>
                  {t('qr.metadata', {
                    version: generated.version,
                    size: generated.moduleSize,
                    mask: generated.maskPattern ?? t('qr.automatic').toLowerCase(),
                    segments: generated.segmentModes.join(', '),
                  })}
                </p>
                <a
                  className="font-semibold hover:underline"
                  download={generated.filename}
                  href={generated.downloadHref}
                  style={{ color: style.colors.primary }}
                >
                  {t('qr.download', { filename: generated.filename })}
                </a>
              </div>
            </Box>
          ) : (
            <Box kind="result" title={t('tools.preview')}>
              <p className="text-center text-sm" style={labelStyle}>
                {t('qr.previewHint')}
              </p>
            </Box>
          )}
        </div>
      </div>
      <details className="mt-4 text-center text-xs" style={labelStyle}>
        <summary className="cursor-pointer">
          {t('qr.licenseTitle')}
        </summary>
        <p className="mt-2 max-w-2xl">
          {t('qr.licenseDescription')}
        </p>
        <a
          className="mt-1 inline-block hover:underline"
          href="https://github.com/soldair/node-qrcode/blob/master/license"
          rel="noreferrer"
          target="_blank"
          style={{ color: style.colors.primary }}
        >
          {t('qr.licenseLink')}
        </a>
      </details>
    </div>
  )
}
