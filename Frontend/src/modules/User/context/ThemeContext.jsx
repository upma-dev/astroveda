import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const KEY = 'as_user_theme'
const ThemeContext = createContext({ theme: 'light', dark: false, toggle: () => {} })

const initial = () => {
  return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'
}

/** Light / dark choice for the user app. Remembered on the device; light until the person chooses dark. */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initial)
  const toggle = useCallback(() => setTheme((t) => { const n = t === 'dark' ? 'light' : 'dark'; localStorage.setItem(KEY, n); return n }), [])
  const value = useMemo(() => ({ theme, dark: theme === 'dark', toggle }), [theme, toggle])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
