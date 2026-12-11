import { ScriptOnce } from '@tanstack/react-router'
import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { IconButton } from './ui/button'

type Theme = 'light' | 'dark'
const STORAGE_KEY = 'theme'

// Inlined into the SSR HTML and run before first paint, so there's no flash of the wrong theme.
// A saved choice wins; otherwise the device setting decides.
const themeScript = `(function(){try{var t=localStorage.getItem('${STORAGE_KEY}');var d=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d)}catch(e){}})()`

export function ThemeScript() {
  return <ScriptOnce>{themeScript}</ScriptOnce>
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null)

  useEffect(() => {
    setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
  }, [])

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.classList.toggle('dark', next === 'dark')
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {}
  }

  return (
    <IconButton label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}>
      {/* Both icons render on the server; CSS shows the right one before hydration. */}
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </IconButton>
  )
}
