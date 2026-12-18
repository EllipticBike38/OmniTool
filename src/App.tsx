import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Star, Search, Clock3 } from 'lucide-react'
import Navbar from './components/navbar'
import { names, categories, local } from './catalog'
import './omni.css'

const pages: Record<string, React.ComponentType> = {
  qr: lazy(() => import('./pages/QRpage')),
  jwt: lazy(() => import('./pages/Jwt')),
  units: lazy(() => import('./pages/Units')),
  base64: lazy(() => import('./pages/Bases')),
}
const Workshop = lazy(() => import('./Workshop'))

function stored(key: string): string[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]')
    if (Array.isArray(data)) return data.filter((id) => Object.hasOwn(names, id))
  } catch {
    /* Storage may be disabled */
  }
  return []
}

export default function App() {
  const { i18n, t } = useTranslation()
  const en = !!i18n.resolvedLanguage?.startsWith('en')
  const l = local(en)
  const [stars, setStars] = useState(() => stored('stars'))
  const recent = stored('recent')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const focusOnHome = useRef(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const current = pathname.slice(1)
  useEffect(() => {
    document.documentElement.lang = en ? 'en' : 'it'
    document.title = Object.hasOwn(names, current) ? l(names[current]) + ' · OmniTool' : 'OmniTool'
  }, [current, en, l])
  useEffect(() => {
    window.scrollTo(0, 0)
    if (!current && focusOnHome.current) {
      search.current?.focus()
      search.current?.select()
      focusOnHome.current = false
    }
    if (Object.hasOwn(names, current)) {
      const next = [current, ...stored('recent').filter((x) => x !== current)].slice(0, 4)
      try {
        localStorage.setItem('recent', JSON.stringify(next))
      } catch {
        /* Storage disabled */
      }
    }
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (search.current) {
          search.current.focus()
          search.current.select()
        } else {
          focusOnHome.current = true
          navigate('/')
        }
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [current, navigate])
  useEffect(() => {
    try {
      localStorage.setItem('stars', JSON.stringify(stars))
    } catch {
      /* In-memory only */
    }
  }, [stars])
  const groups = Object.entries(categories)
  const matches = (id: string) =>
    (names[id] + ' ' + id).toLowerCase().includes(query.trim().toLowerCase())
  const sections: [string, string[]][] =
    filter === 'stars' || filter === 'recent'
      ? [
          [
            filter === 'stars' ? 'Preferiti|Favorites' : 'Recenti|Recent',
            filter === 'stars' ? stars : recent,
          ],
        ]
      : groups
          .filter(([key]) => !filter || filter === key)
          .map(([key, tools]) => [key, Object.keys(tools)])
  const visible = sections
    .map(([key, ids]) => ({ key, ids: ids.filter(matches) }))
    .filter((s) => s.ids.length)
  function star(id: string) {
    return (
      <button
        className="star"
        aria-label={l('Preferiti|Favorites') + ' · ' + l(names[id])}
        aria-pressed={stars.includes(id)}
        onClick={() =>
          setStars(stars.includes(id) ? stars.filter((x) => x !== id) : [...stars, id])
        }
      >
        <Star size={18} fill={stars.includes(id) ? 'currentColor' : 'none'} />
      </button>
    )
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col items-center px-5 pb-10">
      <Navbar />
      <Suspense fallback={<p className="p-12">•••</p>}>
        <Routes>
          <Route
            path="/"
            element={
              <div className="w-full">
                <header className="hero">
                  <h1>
                    {l('Che cosa ti serve|What do you need')}
                    <em>?</em>
                  </h1>
                  <div className="finder">
                    <Search />
                    <input
                      ref={search}
                      type="search"
                      value={query}
                      placeholder={
                        l('Cerca tra |Search ') +
                        Object.keys(names).length +
                        l(' strumenti…| tools…')
                      }
                      onChange={(e) => {
                        setQuery(e.target.value)
                        setFilter('')
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && visible.length) navigate('/' + visible[0].ids[0])
                      }}
                    />
                    <kbd className="hidden sm:block">Ctrl K</kbd>
                  </div>
                </header>
                <div className="chips">
                  {['', 'stars', 'recent', ...Object.keys(categories)].map((key) => (
                    <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
                      {key === 'stars' ? (
                        <>
                          <Star size={15} />
                          {l('Preferiti|Favorites')}
                        </>
                      ) : key === 'recent' ? (
                        <>
                          <Clock3 size={15} />
                          {l('Recenti|Recent')}
                        </>
                      ) : (
                        l(key || 'Tutti|All')
                      )}
                    </button>
                  ))}
                </div>
                {!visible.length && (
                  <p className="py-12 text-center">
                    {l('Nessuno strumento qui.|No tools here yet.')}
                  </p>
                )}
                {visible.map(({ key, ids }) => (
                  <section key={key} className="shelf">
                    <h2>
                      {l(key)} <small>{ids.length}</small>
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {ids.map((id) => {
                        const i = groups.findIndex(([, tools]) => Object.hasOwn(tools, id))
                        return (
                          <article className={'tile group' + i} key={id}>
                            <Link to={'/' + id}>
                              <b>{symbols[id] || id.slice(0, 2).toUpperCase()}</b>
                              {l(names[id])}
                            </Link>
                            {star(id)}
                          </article>
                        )
                      })}
                    </div>
                  </section>
                ))}
              </div>
            }
          />
          {Object.keys(names).map((id) => {
            const Page = pages[id]
            return (
              <Route
                key={id}
                path={'/' + id}
                element={
                  <>
                    <div className="mt-5 flex w-full max-w-4xl items-center justify-between">
                      <Link to="/">← {l('Tutti gli strumenti|All tools')}</Link>
                      {star(id)}
                    </div>
                    {Page ? <Page /> : <Workshop key={id} id={id} en={en} />}
                  </>
                }
              />
            )
          })}
          <Route
            path="*"
            element={
              <Link to="/">
                {t('app.notFound')} · {t('app.home')}
              </Link>
            }
          />
        </Routes>
      </Suspense>
      <footer className="mt-12 flex gap-5 text-xs opacity-75">
        <a href={import.meta.env.BASE_URL + 'uiverse.txt'} className="hover:underline">Uiverse · MIT</a>
        <a href={import.meta.env.BASE_URL + 'third-party.txt'} className="hover:underline">
          {l('Licenze delle librerie|Library licenses')}
        </a>
      </footer>
    </main>
  )
}
const symbols: Record<string, string> = {
  json: '{}',
  regex: '.*',
  uuid: '#',
  timestamp: '01',
  url: '://',
  diff: '±',
  cron: '* *',
  formats: '⇄',
  sql: 'DB',
  markdown: 'M↓',
  base64: '64',
  password: '••',
  hash: '#',
  checksum: '✓',
  aes: '✱',
  palette: '◒',
  contrast: '◐',
  barcode: '||||',
  count: 'Aa',
  casing: 'aA',
  calc: '∑',
  vat: '%',
  random: '⚄',
  radix: '10',
  ratio: '4:3',
  image: '▧',
  compress: '↘',
  color: '◉',
  qr: '▦',
  reader: '⌗',
}
