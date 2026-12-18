import { base64, hex } from '@scure/base'
import { local } from './catalog'

export function integer(s: string, min: number, max: number) {
  if (!s || !Number.isInteger(+s) || +s < min || +s > max) throw Error(min + ' … ' + max)
  return +s
}
export function randomInt(size: number) {
  const limit = 2 ** 32 - (2 ** 32 % size)
  let n
  do n = crypto.getRandomValues(new Uint32Array(1))[0]
  while (n >= limit)
  return n % size
}
const utf = new TextEncoder()
export async function secure(id: string, v: string[], en: boolean, file?: File) {
  const [a, b, c, d] = v
  const l = local(en)
  if (id === 'password') {
    const letters = 'abcdefghijklmnopqrstuvwxyz'
    const alphabet =
      d === '123'
        ? '0123456789'
        : letters +
          letters.toUpperCase() +
          (d.includes('1') ? '0123456789' : '') +
          (d.includes('!') ? '!@#$%^&*-_+=?' : '')
    const phrase = a === 'Passphrase'
    const pool = phrase ? (await import('@scure/bip39/wordlists/english.js')).wordlist : alphabet
    const n = phrase ? integer(c, 2, 64) : integer(b, 4, 512)
    const bits = Math.floor(n * Math.log2(pool.length))
    const result = Array.from({ length: n }, () => pool[randomInt(pool.length)]).join(
      phrase ? '-' : '',
    )
    return result + '\n\n' + l('Entropia|Entropy') + ' ≈ ' + bits + ' bit'
  }
  if (id === 'certificate') {
    await import('reflect-metadata')
    const { X509Certificate } = await import('@peculiar/x509')
    const cert = new X509Certificate(a.trim())
    return JSON.stringify(
      {
        subject: cert.subject,
        issuer: cert.issuer,
        serial: cert.serialNumber,
        notBefore: cert.notBefore,
        notAfter: cert.notAfter,
        algorithm: cert.signatureAlgorithm,
        sha256: hex.encode(new Uint8Array(await cert.getThumbprint('SHA-256'))),
      },
      null,
      2,
    )
  }
  if (id === 'hash' || id === 'checksum') {
    if (id === 'checksum' && !file) throw Error(l('Seleziona un file|Choose a file'))
    const bytes = file ? await file.arrayBuffer() : utf.encode(a)
    const digest = hex.encode(new Uint8Array(await crypto.subtle.digest(b, bytes)))
    return (
      digest +
      (c?.trim()
        ? '\n' +
          (digest === c.trim().toLowerCase()
            ? l('Corrisponde|Match')
            : l('Non corrisponde|Mismatch'))
        : '')
    )
  }
  if (!b || !c) throw Error(l('Inserisci password e testo|Enter password and text'))
  const encrypt = a === 'Encrypt'
  const bytes = encrypt ? new Uint8Array() : Uint8Array.from(base64.decode(c.trim()))
  const salt = encrypt ? crypto.getRandomValues(new Uint8Array(16)) : bytes.slice(0, 16)
  const iv = encrypt ? crypto.getRandomValues(new Uint8Array(12)) : bytes.slice(16, 28)
  const material = await crypto.subtle.importKey('raw', utf.encode(b), 'PBKDF2', false, [
    'deriveKey',
  ])
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
  if (!encrypt)
    return new TextDecoder().decode(
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, bytes.slice(28)),
    )
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, utf.encode(c))
  const output = new Uint8Array(data.byteLength + 28)
  output.set(salt)
  output.set(iv, 16)
  output.set(new Uint8Array(data), 28)
  return base64.encode(output)
}
