import { useEffect, useState } from 'react'

const STORAGE_KEY = 'smarthome-theme'

function initialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // navigation privée : on retombe sur la préférence système
  }
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(initialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme

    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#121725' : '#f5f7fc')

    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // rien à faire : le choix ne survivra pas au rechargement
    }
  }, [theme])

  const goingTo = theme === 'dark' ? 'light' : 'dark'

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme(goingTo)}
      aria-label={goingTo === 'light' ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={goingTo === 'light' ? 'Mode clair' : 'Mode sombre'}
    >
      {theme === 'dark' ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M12 2.6V5M12 19v2.4M4.3 4.3 6 6M18 18l1.7 1.7M2.6 12H5M19 12h2.4M4.3 19.7 6 18M18 6l1.7-1.7"
            stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2Z"
            stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  )
}