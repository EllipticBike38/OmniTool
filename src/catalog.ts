export const categories = {
  'Sviluppo|Development': {
    json: 'JSON Formatter',
    regex: 'Regex Tester',
    uuid: 'UUID Generator',
    timestamp: 'Unix ↔ ISO 8601',
    url: 'URL Encoder & Parser',
    diff: 'Diff Checker',
    cron: 'Cron Parser',
    formats: 'JSON ↔ YAML ↔ XML ↔ CSV',
    sql: 'SQL Formatter',
    markdown: 'Markdown Preview',
    base64: 'Base64 & UTF-8',
  },
  'Sicurezza|Security': {
    jwt: 'JWT',
    password: 'Password & Passphrase',
    hash: 'Hash Generator',
    checksum: 'File Checksum',
    aes: 'AES-GCM',
    certificate: 'X.509 Certificate',
  },
  'Grafica|Graphics': {
    color: 'HEX · RGB · HSL · HSV · CMYK',
    palette: 'Palette Generator',
    contrast: 'WCAG Contrast',
    image: 'Converti immagini|Image converter',
    compress: 'Comprimi e ridimensiona|Compress & resize',
    favicon: 'Favicon Generator',
    qr: 'QR Generator',
    reader: 'QR Reader',
    barcode: 'Barcode Generator',
  },
  'Testo|Text': {
    count: 'Conta parole|Word counter',
    casing: 'Case Converter',
    lorem: 'Lorem Ipsum',
    lines: 'Ordina e deduplica|Sort & deduplicate',
    escape: 'Escape / Unescape',
    slug: 'Slug Generator',
  },
  'Calcolo|Calculators': {
    units: 'Unità di misura|Unit converter',
    radix: 'BIN · OCT · DEC · HEX',
    calc: 'Calcolatrice scientifica|Scientific calculator',
    vat: 'Percentuali e IVA|Percentages & VAT',
    dates: 'Differenza tra date|Date difference',
    zones: 'Fusi orari|Time zones',
    subnet: 'IPv4 / CIDR',
    ratio: 'Aspect ratio & DPI',
    random: 'Numeri casuali|Random numbers',
  },
}
export const names: Record<string, string> = Object.assign({}, ...Object.values(categories))
export function local(en: boolean) {
  return (s: string) => s.split('|')[Number(en)] ?? s.split('|')[0]
}
