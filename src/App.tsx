function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-slate-100">
      <section className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl sm:p-12">
        <p className="text-sm font-semibold tracking-wide text-cyan-400">
          VITE + REACT
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          Pronto per iniziare
        </h1>
        <p className="mt-4 leading-7 text-slate-400">
          React, TypeScript e Tailwind CSS sono configurati. Modifica{' '}
          <code className="rounded bg-slate-800 px-2 py-1 text-sm text-cyan-300">
            src/App.tsx
          </code>{' '}
          per creare la tua app.
        </p>
      </section>
    </main>
  )
}

export default App
