import { converter, formatHex, wcagContrast } from 'culori'

export function colors(id: string, a: string, b: string) {
  if (id === 'contrast') {
    const r = wcagContrast(a, b)
    return (
      r.toFixed(2) +
      ':1\nAA ' +
      (r >= 4.5 ? '✓' : '×') +
      ' · AAA ' +
      (r >= 7 ? '✓' : '×') +
      '\nAA (18pt+) ' +
      (r >= 3 ? '✓' : '×') +
      ' · AAA (18pt+) ' +
      (r >= 4.5 ? '✓' : '×')
    )
  }
  const rgb = converter('rgb')
  const parts = a
    .trim()
    .replace(/[%°]/g, '')
    .split(/[,\s]+/)
    .map(Number)
  const [x, y, z, k] = parts.map((n) => n / 100)
  if (b === 'CMYK' || b === 'HSV') {
    if (
      parts.length !== (b === 'HSV' ? 3 : 4) ||
      parts.some((n, i) => !(n >= 0 && n <= (i === 0 && b === 'HSV' ? 360 : 100)))
    )
      throw Error(b)
  }
  const value =
    b === 'CMYK'
      ? rgb({ mode: 'rgb', r: (1 - x) * (1 - k), g: (1 - y) * (1 - k), b: (1 - z) * (1 - k) })
      : b === 'HSV'
        ? rgb({ mode: 'hsv', h: x * 100, s: y, v: z })
        : rgb(a.trim())
  if (!value) throw Error('CSS / HEX / RGB / HSL')
  const hsl = converter('hsl')(value)
  if (id === 'palette') {
    const angles: Record<string, number[]> = {
      Complementary: [0, 180],
      Analogous: [-60, -30, 0, 30, 60],
      Triadic: [0, 120, 240],
      Split: [0, 150, 210],
    }
    if (b === 'Monochrome')
      return [0.12, 0.3, 0.5, 0.7, 0.88].map((l) => formatHex({ ...hsl, l })).join('\n')
    return angles[b].map((offset) => formatHex({ ...hsl, h: (hsl.h ?? 0) + offset })).join('\n')
  }
  const hsv = converter('hsv')(value)
  const channels = [value.r, value.g, value.b]
  const max = Math.max(...channels)
  const percent = (n: number) => Math.round(n * 100) + '%'
  return [
    formatHex(value),
    'RGB ' + channels.map((n) => Math.round(n * 255)).join(' '),
    'HSL ' + Math.round(hsl.h ?? 0) + '° ' + percent(hsl.s) + ' ' + percent(hsl.l),
    'HSV ' + Math.round(hsv.h ?? 0) + '° ' + percent(hsv.s) + ' ' + percent(hsv.v),
    'CMYK ' + [...channels.map((n) => (max ? 1 - n / max : 0)), 1 - max].map(percent).join(' '),
  ].join('\n')
}
