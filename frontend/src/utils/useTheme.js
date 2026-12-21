import { useCallback, useEffect, useState } from "react"
import {
  THEME_EVENT,
  THEME_EVENT_LEGACY,
  THEME_MODES,
  THEME_STORAGE_KEY,
  applyTheme,
  getStoredTheme,
  getSystemTheme,
  resolveTheme,
  setThemePreference,
} from "./theme"

const readResolved = () => {
  if (typeof document === "undefined") return "light"
  const attr = document.documentElement.getAttribute("data-theme")
  if (attr === "dark" || attr === "light") return attr
  return resolveTheme()
}

export function useTheme() {
  const [mode, setModeState] = useState(() => (typeof window === "undefined" ? "system" : getStoredTheme()))
  const [theme, setThemeState] = useState(readResolved)

  useEffect(() => {
    const onTheme = (event) => {
      const detail = event.detail
      if (detail && typeof detail === "object") {
        if (THEME_MODES.includes(detail.preference)) setModeState(detail.preference)
        if (detail.theme === "dark" || detail.theme === "light") setThemeState(detail.theme)
        return
      }
      if (detail === "dark" || detail === "light") setThemeState(detail)
    }
    const onLegacy = (event) => {
      if (event.detail === "dark" || event.detail === "light") setThemeState(event.detail)
    }
    const onStorage = (event) => {
      if (event.key !== THEME_STORAGE_KEY) return
      if (THEME_MODES.includes(event.newValue)) applyTheme(event.newValue)
    }
    const media = window.matchMedia?.("(prefers-color-scheme: dark)")
    const onSystemChange = () => {
      if (getStoredTheme() !== "system") return
      setThemeState(getSystemTheme())
    }
    window.addEventListener(THEME_EVENT, onTheme)
    window.addEventListener(THEME_EVENT_LEGACY, onLegacy)
    window.addEventListener("storage", onStorage)
    media?.addEventListener?.("change", onSystemChange)
    return () => {
      window.removeEventListener(THEME_EVENT, onTheme)
      window.removeEventListener(THEME_EVENT_LEGACY, onLegacy)
      window.removeEventListener("storage", onStorage)
      media?.removeEventListener?.("change", onSystemChange)
    }
  }, [])

  const setMode = useCallback((next) => {
    const preference = THEME_MODES.includes(next) ? next : "system"
    setModeState(preference)
    setThemePreference(preference)
  }, [])

  const toggle = useCallback(() => {
    setMode(theme === "dark" ? "light" : "dark")
  }, [theme, setMode])

  const cycle = useCallback(() => {
    const index = THEME_MODES.indexOf(mode)
    setMode(THEME_MODES[(index + 1) % THEME_MODES.length])
  }, [mode, setMode])

  return {
    theme,
    mode,
    preference: mode,
    isDark: theme === "dark",
    modes: THEME_MODES,
    setMode,
    setTheme: setMode,
    setThemePreference: setMode,
    toggle,
    cycle,
  }
}
