import { useEffect, useRef, useState } from 'react'
import { local } from './catalog'

export function Camera({ en, onRead }: { en: boolean; onRead: (s: string) => void }) {
  const [active, start] = useState(false)
  const [error, setError] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const callback = useRef(onRead)
  const l = local(en)
  useEffect(() => {
    callback.current = onRead
  }, [onRead])
  useEffect(() => {
    if (!active) return
    let cancelled = false
    let stream: MediaStream | undefined
    let timer: number
    function stop() {
      stream?.getTracks().forEach((track) => track.stop())
    }
    async function scan() {
      try {
        const { default: read } = await import('jsqr')
        if (cancelled) return
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
        })
        if (cancelled) return stop()
        const player = video.current!
        player.srcObject = stream
        await player.play()
        if (cancelled) return
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!
        const w = (canvas.width = player.videoWidth)
        const h = (canvas.height = player.videoHeight)
        timer = window.setInterval(() => {
          ctx.drawImage(player, 0, 0)
          const data = read(ctx.getImageData(0, 0, w, h).data, w, h)
          if (data) {
            callback.current(data.data)
            start(false)
          }
        }, 250)
      } catch {
        if (!cancelled) {
          setError(true)
          start(false)
        }
      }
    }
    void scan()
    return () => {
      cancelled = true
      clearInterval(timer)
      stop()
    }
  }, [active])
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(false)
          start(!active)
        }}
      >
        {active ? 'Stop' : l('Usa fotocamera|Use camera')}
      </button>
      {active && <video muted playsInline ref={video} className="max-h-80 w-full" />}
      {error && (
        <p role="alert">
          {l(
            'Fotocamera non disponibile. Controlla i permessi.|Camera unavailable. Check permissions.',
          )}
        </p>
      )}
    </>
  )
}
