import { useEffect, useState } from 'react'

const THEME_KEY = 'nl_theme'

function getInitialTheme() {
  if (document.documentElement.classList.contains('dark')) {
    return 'dark'
  }
  return 'light'
}

export function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(function () {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  function toggleTheme() {
    setTheme(function (current) {
      if (current === 'dark') {
        return 'light'
      }
      return 'dark'
    })
  }

  return {
    theme: theme,
    toggleTheme: toggleTheme,
  }
}
