import { Link, Route, Routes } from 'react-router-dom'
import Navbar from './components/navbar'
import style from './style.ts'
import QRPage from './pages/QRpage.tsx'
import { useTranslation } from 'react-i18next'

const pageColors = {
  backgroundColor: style.colors.background,
  color: style.colors.text,
}

function App() {
  const { t } = useTranslation()

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center gap-4 px-6"
      style={pageColors}
    >
      <Navbar />
      <Routes>
        <Route
          path="/"
          element={<QRPage />}
        />
        <Route
          path="*"
          element={
            <div
              className="flex min-h-screen flex-col items-center justify-center gap-4 px-6"
              style={pageColors}
            >
              <h1 className="text-4xl font-bold">{t('app.notFound')}</h1>
              <Link
                className="hover:underline"
                style={{ color: style.colors.primary }}
                to="/"
              >
                {t('app.home')}
              </Link>
            </div>
          }
        />
      </Routes>
    </main>
  )
}

export default App
