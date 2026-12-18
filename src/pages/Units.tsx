import Box from '../components/box'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

const groups: Record<string, Record<string, number>> = {
  length: { m: 1, cm: 0.01, mm: 0.001, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 },
  mass: { kg: 1, g: 0.001, mg: 0.000001, t: 1000, lb: 0.45359237, oz: 0.028349523125 },
  temperature: { '°C': 1, '°F': 5 / 9, K: 1 },
  area: { 'm²': 1, 'cm²': 0.0001, 'km²': 1e6, ha: 1e4, 'ft²': 0.09290304 },
  volume: { L: 1, mL: 0.001, 'm³': 1000, 'gal US': 3.785411784 },
  speed: { 'km/h': 1, 'm/s': 3.6, mph: 1.609344, kn: 1.852 },
  time: { h: 3600, min: 60, s: 1, ms: 0.001, d: 86400 },
  pressure: { bar: 1e5, Pa: 1, kPa: 1000, atm: 101325, psi: 6894.757293 },
  data: {
    MB: 1e6,
    GB: 1e9,
    TB: 1e12,
    kB: 1000,
    B: 1,
    bit: 0.125,
    KiB: 1024,
    MiB: 2 ** 20,
    GiB: 2 ** 30,
  },
}
const offsets: Record<string, number> = { '°F': 32, K: 273.15 }

export default function Units() {
  const { t, i18n } = useTranslation()
  const [category, setCategory] = useState('length')
  const [value, setValue] = useState('1')
  const [[from, to], setPair] = useState(['m', 'cm'])
  const units = groups[category]
  const number = Number(value.replace(',', '.'))
  const result =
    from === to
      ? number
      : (number - (offsets[from] ?? 0)) * (units[from] / units[to]) + (offsets[to] ?? 0)
  const options = Object.keys(units).map((unit) => <option key={unit}>{unit}</option>)
  return (
    <section className="tool">
      <h1>{t('tools.converter')}</h1>
      <Box kind="options" title={t('tools.units')}>
        <label>
          {t('tools.category')}
          <select
            value={category}
            onChange={({ target }) => {
              setCategory(target.value)
              const [first, second] = Object.keys(groups[target.value])
              setPair([first, second])
            }}
          >
            {Object.keys(groups).map((key) => (
              <option key={key} value={key}>
                {t('tools.' + key)}
              </option>
            ))}
          </select>
        </label>
        <div className="grid items-end gap-4 sm:grid-cols-[1fr_auto_1fr]">
          <label>
            {t('tools.from')}
            <select value={from} onChange={(e) => setPair([e.target.value, to])}>
              {options}
            </select>
          </label>
          <button onClick={() => setPair([to, from])}>⇄ {t('tools.swap')}</button>
          <label>
            {t('tools.to')}
            <select value={to} onChange={(e) => setPair([from, e.target.value])}>
              {options}
            </select>
          </label>
        </div>
      </Box>
      <div className="grid gap-5 sm:grid-cols-2">
        <Box>
          <label>
            {t('tools.value')} ({from})
            <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
        </Box>
        <Box kind="result">
          <label>
            {t('tools.result')}
            <output className="break-all text-2xl text-lime-300">
              {!value.trim()
                ? '—'
                : Number.isFinite(result)
                  ? result.toLocaleString(i18n.language, { maximumSignificantDigits: 12 }) +
                    ' ' +
                    to
                  : t('tools.invalid')}
            </output>
          </label>
        </Box>
      </div>
    </section>
  )
}
