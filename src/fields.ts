export type Field = [label: string, initial?: string, control?: string]
const text: Field = ['Testo|Text', '', 'area']
const amount: Field = ['Quantità|Quantity', '1', 'number']
const hash: Field = ['Algoritmo|Algorithm', 'SHA-256', 'SHA-256,SHA-384,SHA-512,SHA-1']
const formats = 'JSON,YAML,XML,CSV'
const color: Field = ['Colore|Color', '#baff70', 'color']
const date = '2026-01-01'
const image: Field = ['Immagine|Image', '', 'image']
const imgFormat: Field = ['Formato|Format', 'image/webp', 'image/webp,image/jpeg,image/png']
const mode = 'Modalità|Mode'
const length = 'Lunghezza|Length'
export const fields: Record<string, Field[]> = {
  json: [
    ['JSON', '{"hello":"OmniTool"}', 'area'],
    [mode, 'Pretty', 'Pretty,Minify,Tree'],
  ],
  regex: [
    ['Regex', '\\w+'],
    ['Flags', 'gu'],
    ['Testo|Text', 'Ciao OmniTool', 'area'],
  ],
  uuid: [amount],
  timestamp: [['Unix / ISO 8601'], [mode, 'Auto', 'Auto,s,ms']],
  url: [
    ['URL / Testo|URL / Text', '', 'area'],
    [mode, 'Encode', 'Encode,Decode,Parse'],
  ],
  diff: [
    ['A', '', 'filetext'],
    ['B', '', 'filetext'],
  ],
  cron: [
    ['Cron', '0 9 * * 1-5'],
    ['Minuti|Minutes'],
    ['Ore|Hours'],
    ['Giorno|Day'],
    ['Mese|Month'],
    ['Settimana (0–6)|Weekday (0–6)'],
  ],
  formats: [
    ['Da|From', 'JSON', formats],
    ['A|To', 'YAML', formats],
    ['Input', '[{"id":1,"name":"OmniTool"}]', 'area'],
  ],
  sql: [
    ['SQL', 'select * from users where id=1', 'area'],
    ['Dialetto|Dialect', 'sql', 'sql,mysql,postgresql,sqlite,tsql'],
  ],
  markdown: [['Markdown', '# OmniTool\n\n**Markdown**', 'area']],
  password: [
    [mode, 'Password', 'Password,Passphrase'],
    [length + ' · password', '20', 'number'],
    ['Parole|Words', '6', 'number'],
    ['Set', 'aA1!', 'aA1!,aA1,aA,123'],
  ],
  hash: [text, hash],
  checksum: [['File', '', 'file'], hash, ['Hash atteso|Expected hash']],
  aes: [[mode, 'Encrypt', 'Encrypt,Decrypt'], ['Password', '', 'password'], text],
  certificate: [['PEM X.509', '', 'area']],
  color: [
    ['CSS / HSV / CMYK', ' #baff70'],
    [mode, 'CSS', 'CSS,HSV,CMYK'],
  ],
  palette: [color, [mode, 'Complementary', 'Complementary,Analogous,Triadic,Split,Monochrome']],
  contrast: [color, ['Sfondo|Background', '#121416', 'color']],
  image: [image, imgFormat],
  compress: [
    image,
    imgFormat,
    ['Max px', '1200', 'number'],
    ['Qualità % (JPEG / WebP)|Quality % (JPEG / WebP)', '80', 'number'],
  ],
  favicon: [image, ['px', '32', '16,32,48,64,180,192,512']],
  reader: [image],
  barcode: [
    ['Codice|Code', '123456789012'],
    ['Formato|Format', 'CODE128', 'CODE128,EAN13,EAN8,CODE39,UPC,ITF14'],
  ],
  count: [text],
  casing: [text],
  lorem: [['Paragrafi|Paragraphs', '3', 'number']],
  lines: [text, [mode, 'Unique', 'Unique,A-Z,Z-A,Unique A-Z']],
  escape: [text, [mode, 'JSON Escape', 'JSON Escape,JSON Unescape,HTML Escape,HTML Unescape']],
  slug: [text],
  radix: [
    ['Da|From', 'DEC', 'BIN,OCT,DEC,HEX'],
    ['Input', '42'],
  ],
  calc: [['Espressione|Expression', 'sqrt(81) + sin(pi/2)']],
  vat: [
    ['Importo|Amount', '100', 'number'],
    ['%', '22', 'number'],
  ],
  dates: [
    ['Da|From', date, 'date'],
    ['A|To', '2026-12-31', 'date'],
  ],
  zones: [
    ['Data e ora locale|Local date and time', '', 'datetime-local'],
    ['Destinazione|Destination', 'America/New_York', 'zone'],
  ],
  subnet: [['IPv4 / CIDR', '192.168.1.1/24']],
  ratio: [
    ['Larghezza px|Width px', '1920', 'number'],
    ['Altezza px|Height px', '1080', 'number'],
    ['Diagonale (in)|Diagonal (in)', '24', 'number'],
  ],
  random: [['Min', '1', 'number'], ['Max', '100', 'number'], amount],
}
