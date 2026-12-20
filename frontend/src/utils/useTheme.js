import { useEffect, useState } from "react"
import { resolveTheme, setTheme } from "./theme"

export function useTheme() {
  const [theme, setThemeState] = useState(() => {
    if (typeof document === "undefined") return "light"
    return document.documentElement.getAttribute("data-theme") || resolveTheme()
  })

  useEffect(() => {
    const handler = (event) => setThemeState(event.detail)
    window.addEventListener("cortex:theme", handler)
    return () => window.removeEventListener("cortex:theme", handler)
  }, [])

  return {
    theme,
    isDark: theme === "dark",
    setTheme,
    toggle: () => setTheme(theme === "dark" ? "light" : "dark"),
  }
}
