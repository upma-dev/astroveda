import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const KEY = 'as_user_theme'
const ThemeContext = createContext({ theme: 'light', dark: false, toggle: () => {} })

const initial = () => {
  const saved = localStorage.getItem(KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Light / dark choice for the user app. Remembered on the device; defaults to the phone's setting. */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initial)
  const toggle = useCallback(() => setTheme((t) => { const n = t === 'dark' ? 'light' : 'dark'; localStorage.setItem(KEY, n); return n }), [])
  const value = useMemo(() => ({ theme, dark: theme === 'dark', toggle }), [theme, toggle])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
