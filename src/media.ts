export async function media(id: string, v: string[], file: File | undefined, en: boolean) {
  const canvas = document.createElement('canvas')
  if (id === 'barcode') {
    const { default: barcode } = await import('jsbarcode')
    barcode(canvas, v[0], { format: v[1] })
    return canvas.toDataURL()
  }
  if (!file) throw Error(en ? 'Choose an image' : 'Seleziona un’immagine')
  const image = await createImageBitmap(file)
  const [w, h] = [image.width, image.height]
  const icon = id === 'favicon'
  const max = icon ? +v[1] : id === 'compress' ? +v[2] : Math.max(w, h)
  if (max <= 0 || (id === 'compress' && (+v[3] < 1 || +v[3] > 100))) throw Error('px / %')
  const scale = Math.min(icon ? Infinity : 1, max / Math.max(w, h))
  canvas.width = icon ? max : Math.max(1, Math.round(w * scale))
  canvas.height = icon ? max : Math.max(1, Math.round(h * scale))
  const ctx = canvas.getContext('2d')!
  if (v[1] === 'image/jpeg' || id === 'reader') {
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.drawImage(
    image,
    (canvas.width - w * scale) / 2,
    (canvas.height - h * scale) / 2,
    w * scale,
    h * scale,
  )
  image.close()
  if (id === 'reader') {
    const { default: read } = await import('jsqr')
    const qr = read(ctx.getImageData(0, 0, w, h).data, w, h)
    if (!qr) throw Error(en ? 'QR not found' : 'QR non trovato')
    return qr.data
  }
  return canvas.toDataURL(icon ? 'image/png' : v[1], v[3] ? +v[3] / 100 : undefined)
}
