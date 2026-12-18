import { Check, Copy, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

export default function CopyButton({ text }: { text: string }) {
  const { t } = useTranslation()
  const [state, setState] = useState('copy')
  const Icon = state === 'copy' ? Copy : state === 'copied' ? Check : TriangleAlert
  return (
    <button
      className="clipboard"
      type="button"
      aria-label={t('tools.copy')}
      onBlur={() => setState('copy')}
      onMouseLeave={() => setState('copy')}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setState('copied')
        } catch {
          setState('copyError')
        }
      }}
    >
      <Icon size={17} />
      <span role="status">{t('tools.' + state)}</span>
    </button>
  )
}
