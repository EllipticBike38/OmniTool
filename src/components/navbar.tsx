import { useTranslation } from 'react-i18next'
import i18n from '../i18n'
import style from '../style.ts'

export default function Navbar() {
  const { t } = useTranslation()
  const activeLanguage = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'it'

  return (
    <nav
      className="flex w-full max-w-6xl items-center justify-between gap-4 border-b px-6 py-4"
      style={{
        borderColor: style.colors.secondary,
        color: style.colors.text,
      }}
    >
      <div className="text-lg font-semibold">QRGen</div>
      <label className="flex items-center gap-2 text-sm" htmlFor="language-select">
        <span>{t('language.label')}</span>
        <select
          className="rounded border px-2 py-1"
          id="language-select"
          onChange={(event) => void i18n.changeLanguage(event.target.value)}
          style={{
            backgroundColor: style.colors.background,
            borderColor: style.colors.secondary,
            color: style.colors.text,
          }}
          value={activeLanguage}
        >
          <option value="it">{t('language.italian')}</option>
          <option value="en">{t('language.english')}</option>
        </select>
      </label>
    </nav>
  )
}
