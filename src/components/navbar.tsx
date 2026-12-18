import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Sun, Moon } from 'lucide-react'

export default function Navbar() {
  const { i18n, t } = useTranslation()
  const [light, setLight] = useState(false)
  return (
    <nav className="flex w-full items-center gap-3 border-b border-current/20 py-5">
      <Link to="/" className="mr-auto flex items-center gap-2 text-xl font-black tracking-tight">
        <img width="34" height="34" src={import.meta.env.BASE_URL + 'omni.svg'} alt="" />
        OmniTool
      </Link>
      <button
        aria-label={light ? 'Dark' : 'Light'}
        onClick={() => {
          document.documentElement.classList.toggle('light', !light)
          setLight(!light)
        }}
      >
        {light ? <Moon size={20} /> : <Sun size={20} />}
      </button>
      <select
        aria-label={t('language.label')}
        className="rounded-lg border border-current/30 p-1"
        value={i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'it'}
        onChange={(e) => void i18n.changeLanguage(e.target.value)}
      >
        <option value="it">IT</option>
        <option value="en">EN</option>
      </select>
    </nav>
  )
}
